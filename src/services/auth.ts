import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { db, COLLECTIONS } from './firebase';

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

export type AuthUser = FirebaseAuthTypes.User;

// ── Registro con email y contraseña ──────────────────────────────────────────
export async function registerWithEmail(
  name: string,
  email: string,
  password: string
): Promise<AuthUser> {
  const { user } = await auth().createUserWithEmailAndPassword(email, password);
  await user.updateProfile({ displayName: name });

  // Crear documento de usuario en Firestore
  await db.collection(COLLECTIONS.USERS).doc(user.uid).set({
    name,
    email,
    createdAt: new Date(),
    activeSessionId: null,
  });

  return user;
}

// ── Login con email y contraseña ─────────────────────────────────────────────
export async function loginWithEmail(
  email: string,
  password: string
): Promise<AuthUser> {
  const { user } = await auth().signInWithEmailAndPassword(email, password);
  return user;
}

// ── Login con Google ──────────────────────────────────────────────────────────
export async function loginWithGoogle(): Promise<AuthUser> {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const { idToken } = await GoogleSignin.signIn();
  const credential = auth.GoogleAuthProvider.credential(idToken);
  const { user } = await auth().signInWithCredential(credential);

  // Crear documento si es la primera vez que entra con Google
  const userDoc = await db.collection(COLLECTIONS.USERS).doc(user.uid).get();
  if (!userDoc.exists) {
    await db.collection(COLLECTIONS.USERS).doc(user.uid).set({
      name: user.displayName ?? '',
      email: user.email ?? '',
      createdAt: new Date(),
      activeSessionId: null,
    });
  }

  return user;
}

// ── Recuperación de contraseña ────────────────────────────────────────────────
export async function resetPassword(email: string): Promise<void> {
  await auth().sendPasswordResetEmail(email);
}

// ── Cerrar sesión ─────────────────────────────────────────────────────────────
export async function logout(): Promise<void> {
  await auth().signOut();
}

// ── Listener de cambios de auth ───────────────────────────────────────────────
export function onAuthStateChanged(
  callback: (user: AuthUser | null) => void
): () => void {
  return auth().onAuthStateChanged(callback);
}
