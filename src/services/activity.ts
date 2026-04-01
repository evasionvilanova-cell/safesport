import firestore from '@react-native-firebase/firestore';
import { db, COLLECTIONS } from './firebase';
import { startTracking, stopTracking } from './location';
import { setActiveSessionId, clearActiveSessionId } from '@/utils/sessionStorage';

export type ActivityDuration = 60 | 120 | 180 | null; // minutos, null = sin límite

export interface Session {
  id: string;
  userId: string;
  trackingToken: string;
  status: 'active' | 'ended' | 'sos';
  startedAt: firestore.Timestamp;
  expiresAt: firestore.Timestamp | null;
  currentPosition: firestore.GeoPoint | null;
  route: firestore.GeoPoint[];
}

// ── Iniciar actividad ─────────────────────────────────────────────────────────
// La Cloud Function 'onSessionCreate' se dispara al crear el documento
// y se encarga de: generar trackingToken, enviar email/WhatsApp
export async function startActivity(
  userId: string,
  durationMinutes: ActivityDuration
): Promise<string> {
  const expiresAt = durationMinutes
    ? firestore.Timestamp.fromDate(
        new Date(Date.now() + durationMinutes * 60 * 1000)
      )
    : null;

  const sessionRef = db.collection(COLLECTIONS.SESSIONS).doc();

  await sessionRef.set({
    userId,
    trackingToken: '', // la Cloud Function lo rellena en el trigger onCreate
    status: 'active',
    startedAt: firestore.FieldValue.serverTimestamp(),
    expiresAt,
    currentPosition: null,
    route: [],
  });

  const sessionId = sessionRef.id;

  // Guardar sessionId para el background task de ubicación
  await setActiveSessionId(sessionId);

  // Actualizar usuario con la sesión activa
  await db.collection(COLLECTIONS.USERS).doc(userId).update({
    activeSessionId: sessionId,
  });

  // Arrancar GPS
  await startTracking(sessionId);

  return sessionId;
}

// ── Finalizar actividad ───────────────────────────────────────────────────────
export async function endActivity(
  userId: string,
  sessionId: string
): Promise<void> {
  await stopTracking();
  await clearActiveSessionId();

  await db.collection(COLLECTIONS.SESSIONS).doc(sessionId).update({
    status: 'ended',
    endedAt: firestore.FieldValue.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.USERS).doc(userId).update({
    activeSessionId: null,
  });
}

// ── Activar SOS ───────────────────────────────────────────────────────────────
// La Cloud Function 'onSOSActivated' se dispara cuando status cambia a 'sos'
// y envía las alertas urgentes a todos los contactos de emergencia
export async function activateSOS(sessionId: string): Promise<void> {
  await db.collection(COLLECTIONS.SESSIONS).doc(sessionId).update({
    status: 'sos',
    sosActivatedAt: firestore.FieldValue.serverTimestamp(),
  });
}

// ── Suscribirse a una sesión en tiempo real ───────────────────────────────────
export function subscribeToSession(
  sessionId: string,
  onUpdate: (session: Session) => void
): () => void {
  return db
    .collection(COLLECTIONS.SESSIONS)
    .doc(sessionId)
    .onSnapshot((doc) => {
      if (doc.exists) {
        onUpdate({ id: doc.id, ...doc.data() } as Session);
      }
    });
}

// ── Obtener URL del enlace de tracking ────────────────────────────────────────
export function getTrackingUrl(trackingToken: string): string {
  const base = process.env.EXPO_PUBLIC_TRACKING_BASE_URL ?? 'https://safesport.app/track';
  return `${base}/${trackingToken}`;
}
