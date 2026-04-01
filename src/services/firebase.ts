import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import messaging from '@react-native-firebase/messaging';

// Re-exportamos las instancias para uso centralizado en toda la app
export const firebaseAuth = auth();
export const db = firestore();
export const fcm = messaging();

// Colecciones de Firestore (evita typos con constantes)
export const COLLECTIONS = {
  USERS: 'users',
  CONTACTS: 'contacts', // subcolección de users
  SESSIONS: 'sessions',
} as const;
