import { db, COLLECTIONS } from './firebase';
import firestore from '@react-native-firebase/firestore';

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  notifyOnStart: boolean;
  notifyOnSOS: boolean;
}

type ContactInput = Omit<Contact, 'id'>;

// ── Obtener contactos del usuario ─────────────────────────────────────────────
export async function getContacts(userId: string): Promise<Contact[]> {
  const snapshot = await db
    .collection(COLLECTIONS.USERS)
    .doc(userId)
    .collection(COLLECTIONS.CONTACTS)
    .orderBy('name')
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as ContactInput),
  }));
}

// ── Suscribirse a cambios en los contactos (tiempo real) ──────────────────────
export function subscribeToContacts(
  userId: string,
  onUpdate: (contacts: Contact[]) => void
): () => void {
  return db
    .collection(COLLECTIONS.USERS)
    .doc(userId)
    .collection(COLLECTIONS.CONTACTS)
    .orderBy('name')
    .onSnapshot((snapshot) => {
      const contacts = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as ContactInput),
      }));
      onUpdate(contacts);
    });
}

// ── Añadir contacto ───────────────────────────────────────────────────────────
export async function addContact(
  userId: string,
  contact: ContactInput
): Promise<string> {
  const ref = await db
    .collection(COLLECTIONS.USERS)
    .doc(userId)
    .collection(COLLECTIONS.CONTACTS)
    .add({
      ...contact,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
  return ref.id;
}

// ── Actualizar contacto ───────────────────────────────────────────────────────
export async function updateContact(
  userId: string,
  contactId: string,
  updates: Partial<ContactInput>
): Promise<void> {
  await db
    .collection(COLLECTIONS.USERS)
    .doc(userId)
    .collection(COLLECTIONS.CONTACTS)
    .doc(contactId)
    .update(updates);
}

// ── Eliminar contacto ─────────────────────────────────────────────────────────
export async function deleteContact(
  userId: string,
  contactId: string
): Promise<void> {
  await db
    .collection(COLLECTIONS.USERS)
    .doc(userId)
    .collection(COLLECTIONS.CONTACTS)
    .doc(contactId)
    .delete();
}
