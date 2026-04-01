import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { nanoid } from 'nanoid';
import sgMail from '@sendgrid/mail';
import twilio from 'twilio';

admin.initializeApp();
const db = admin.firestore();

// Configurar SendGrid
sgMail.setApiKey(process.env.SENDGRID_API_KEY ?? '');

// Configurar Twilio
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const TRACKING_BASE_URL =
  process.env.TRACKING_BASE_URL ?? 'https://safesport.app/track';

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER 1: Al crear una nueva sesión
// - Genera el trackingToken
// - Envía email y WhatsApp a los contactos seleccionados
// ─────────────────────────────────────────────────────────────────────────────
export const onSessionCreate = functions
  .region('europe-west1')
  .firestore.document('sessions/{sessionId}')
  .onCreate(async (snap, context) => {
    const sessionId = context.params.sessionId;
    const session = snap.data();

    // 1. Generar token único de tracking
    const trackingToken = nanoid(16);
    const trackingUrl = `${TRACKING_BASE_URL}/${trackingToken}`;

    await snap.ref.update({ trackingToken });

    // 2. Obtener datos del usuario
    const userDoc = await db.collection('users').doc(session.userId).get();
    const user = userDoc.data();
    if (!user) return;

    // 3. Obtener contactos con notifyOnStart = true
    const contactsSnap = await db
      .collection('users')
      .doc(session.userId)
      .collection('contacts')
      .where('notifyOnStart', '==', true)
      .get();

    if (contactsSnap.empty) return;

    const durationText = session.expiresAt
      ? formatExpiryDuration(session.startedAt.toDate(), session.expiresAt.toDate())
      : 'sin límite de tiempo';

    // 4. Enviar notificaciones a cada contacto
    const promises = contactsSnap.docs.map(async (contactDoc) => {
      const contact = contactDoc.data();
      const emailPromise = sendStartEmail(contact, user.name, trackingUrl, durationText);
      const whatsappPromise = contact.phone
        ? sendStartWhatsApp(contact.phone, user.name, trackingUrl)
        : Promise.resolve();
      return Promise.allSettled([emailPromise, whatsappPromise]);
    });

    await Promise.allSettled(promises);
    console.log(`[onSessionCreate] Notificaciones enviadas para sesión ${sessionId}`);
  });

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER 2: Al activar SOS (status cambia a 'sos')
// ─────────────────────────────────────────────────────────────────────────────
export const onSOSActivated = functions
  .region('europe-west1')
  .firestore.document('sessions/{sessionId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Solo actuar cuando el status cambia a 'sos'
    if (before.status === after.status || after.status !== 'sos') return;

    const sessionId = context.params.sessionId;
    const trackingUrl = `${TRACKING_BASE_URL}/${after.trackingToken}`;

    // Obtener usuario
    const userDoc = await db.collection('users').doc(after.userId).get();
    const user = userDoc.data();
    if (!user) return;

    // Obtener posición actual
    const position = after.currentPosition;
    const locationText = position
      ? `Lat: ${position.latitude.toFixed(6)}, Lon: ${position.longitude.toFixed(6)}`
      : 'Posición no disponible';

    // Obtener TODOS los contactos (SOS va a todos)
    const contactsSnap = await db
      .collection('users')
      .doc(after.userId)
      .collection('contacts')
      .where('notifyOnSOS', '==', true)
      .get();

    if (contactsSnap.empty) return;

    const sosTime = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const promises = contactsSnap.docs.map(async (contactDoc) => {
      const contact = contactDoc.data();
      const emailPromise = sendSOSEmail(
        contact, user.name, trackingUrl, locationText, sosTime
      );
      const whatsappPromise = contact.phone
        ? sendSOSWhatsApp(contact.phone, user.name, trackingUrl, locationText, sosTime)
        : Promise.resolve();
      return Promise.allSettled([emailPromise, whatsappPromise]);
    });

    await Promise.allSettled(promises);
    console.log(`[onSOSActivated] SOS enviado para sesión ${sessionId}`);
  });

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER 3: Expiración automática de sesiones (cada 5 minutos)
// ─────────────────────────────────────────────────────────────────────────────
export const expireOldSessions = functions
  .region('europe-west1')
  .pubsub.schedule('every 5 minutes')
  .onRun(async () => {
    const now = admin.firestore.Timestamp.now();

    const expiredSessions = await db
      .collection('sessions')
      .where('status', '==', 'active')
      .where('expiresAt', '<=', now)
      .get();

    const batch = db.batch();
    expiredSessions.docs.forEach((doc) => {
      batch.update(doc.ref, { status: 'ended', endedAt: now });
      // Limpiar la referencia en el usuario
      batch.update(db.collection('users').doc(doc.data().userId), {
        activeSessionId: null,
      });
    });

    await batch.commit();
    console.log(`[expireOldSessions] ${expiredSessions.size} sesiones expiradas`);
  });

// ─────────────────────────────────────────────────────────────────────────────
// Helpers — Email
// ─────────────────────────────────────────────────────────────────────────────
async function sendStartEmail(
  contact: any,
  athleteName: string,
  trackingUrl: string,
  durationText: string
): Promise<void> {
  await sgMail.send({
    to: contact.email,
    from: {
      email: process.env.SENDGRID_FROM_EMAIL ?? 'noreply@safesport.app',
      name: process.env.SENDGRID_FROM_NAME ?? 'SafeSport',
    },
    subject: `🏃 ${athleteName} ha iniciado una actividad — sigue su ruta`,
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #1D9E75;">SafeSport</h2>
        <p>Hola ${contact.name},</p>
        <p><strong>${athleteName}</strong> ha iniciado una actividad deportiva y ha compartido su ruta contigo.</p>
        <p>Puedes seguir su ubicación en tiempo real aquí:</p>
        <a href="${trackingUrl}" style="display:inline-block; background:#1D9E75; color:#fff; padding:14px 28px; border-radius:8px; text-decoration:none; font-weight:bold; margin:12px 0;">
          Ver ruta en tiempo real
        </a>
        <p style="color:#666; font-size:13px;">El enlace estará activo durante ${durationText}.</p>
        <p style="color:#666; font-size:13px;">Si ${athleteName} activa una alerta SOS, recibirás una notificación inmediata con su ubicación exacta.</p>
        <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">
        <p style="color:#999; font-size:12px;">SafeSport — Actividades al aire libre con más seguridad</p>
      </div>
    `,
  });
}

async function sendSOSEmail(
  contact: any,
  athleteName: string,
  trackingUrl: string,
  locationText: string,
  sosTime: string
): Promise<void> {
  await sgMail.send({
    to: contact.email,
    from: {
      email: process.env.SENDGRID_FROM_EMAIL ?? 'sos@safesport.app',
      name: 'SafeSport EMERGENCIA',
    },
    subject: `🚨 ALERTA SOS — ${athleteName} necesita ayuda`,
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border-top: 4px solid #E24B4A;">
        <h2 style="color: #E24B4A;">⚠️ EMERGENCIA ACTIVADA</h2>
        <p>Hola ${contact.name},</p>
        <p><strong>${athleteName}</strong> ha pulsado el botón SOS a las ${sosTime}.</p>
        <div style="background:#FFF5F5; border:1px solid #F7C1C1; border-radius:8px; padding:16px; margin:16px 0;">
          <strong>📍 Última ubicación conocida:</strong><br>
          <code>${locationText}</code>
        </div>
        <a href="${trackingUrl}" style="display:inline-block; background:#E24B4A; color:#fff; padding:14px 28px; border-radius:8px; text-decoration:none; font-weight:bold; margin:12px 0;">
          Ver ubicación en tiempo real
        </a>
        <p><strong>Por favor, contacta con ${athleteName} inmediatamente.</strong><br>
        Si no responde, llama al <strong>112</strong>.</p>
        <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">
        <p style="color:#999; font-size:12px;">SafeSport — Sistema de emergencia</p>
      </div>
    `,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers — WhatsApp (Twilio)
// ─────────────────────────────────────────────────────────────────────────────
async function sendStartWhatsApp(
  phone: string,
  athleteName: string,
  trackingUrl: string
): Promise<void> {
  const normalizedPhone = phone.startsWith('+') ? phone : `+${phone}`;
  await twilioClient.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM ?? 'whatsapp:+14155238886',
    to: `whatsapp:${normalizedPhone}`,
    body:
      `🏃 *${athleteName}* ha salido a hacer una actividad deportiva.\n\n` +
      `Sigue su ruta en tiempo real:\n` +
      `🔗 ${trackingUrl}\n\n` +
      `Si activa una alerta SOS, recibirás un mensaje inmediato.`,
  });
}

async function sendSOSWhatsApp(
  phone: string,
  athleteName: string,
  trackingUrl: string,
  locationText: string,
  sosTime: string
): Promise<void> {
  const normalizedPhone = phone.startsWith('+') ? phone : `+${phone}`;
  await twilioClient.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM ?? 'whatsapp:+14155238886',
    to: `whatsapp:${normalizedPhone}`,
    body:
      `🚨 *EMERGENCIA — ${athleteName} ha activado el SOS*\n\n` +
      `📍 Ubicación a las ${sosTime}h:\n` +
      `${locationText}\n\n` +
      `🔗 Seguimiento en directo:\n${trackingUrl}\n\n` +
      `Contacta con ${athleteName} inmediatamente o llama al *112* si no responde.`,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper — formato de duración
// ─────────────────────────────────────────────────────────────────────────────
function formatExpiryDuration(start: Date, end: Date): string {
  const diffMs = end.getTime() - start.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 60) return `${diffMin} minutos`;
  const hours = Math.floor(diffMin / 60);
  return `${hours} hora${hours > 1 ? 's' : ''}`;
}
