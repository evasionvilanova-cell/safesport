import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { db, COLLECTIONS } from './firebase';
import firestore from '@react-native-firebase/firestore';

const LOCATION_TASK = 'safesport-background-location';

// ── Solicitar permisos de ubicación ──────────────────────────────────────────
export async function requestLocationPermissions(): Promise<boolean> {
  const { status: fgStatus } =
    await Location.requestForegroundPermissionsAsync();
  if (fgStatus !== 'granted') return false;

  const { status: bgStatus } =
    await Location.requestBackgroundPermissionsAsync();
  return bgStatus === 'granted';
}

// ── Obtener posición actual (una sola vez) ────────────────────────────────────
export async function getCurrentPosition(): Promise<Location.LocationObject> {
  return Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
}

// ── Iniciar tracking continuo ─────────────────────────────────────────────────
export async function startTracking(sessionId: string): Promise<void> {
  // Tracking en primer plano (alta frecuencia cuando la app está abierta)
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: 3000,       // cada 3 segundos en foreground
    distanceInterval: 5,      // o cada 5 metros
    deferredUpdatesInterval: 10000,  // 10s en background (ahorro de batería)
    deferredUpdatesDistance: 20,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'SafeSport — Actividad en curso',
      notificationBody: 'Tu ruta se está compartiendo con tus contactos.',
      notificationColor: '#1D9E75',
    },
    pausesUpdatesAutomatically: false,
  });
}

// ── Detener tracking ──────────────────────────────────────────────────────────
export async function stopTracking(): Promise<void> {
  const isTracking = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
  if (isTracking) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}

// ── Tarea de background ───────────────────────────────────────────────────────
// Esta función se ejecuta en background (incluso con la app cerrada)
// y escribe la posición en Firestore en tiempo real.
TaskManager.defineTask(
  LOCATION_TASK,
  async ({
    data,
    error,
  }: {
    data: { locations: Location.LocationObject[] };
    error: TaskManager.TaskManagerError | null;
  }) => {
    if (error) {
      console.error('[Location Task]', error);
      return;
    }

    const location = data.locations[0];
    if (!location) return;

    const { latitude, longitude } = location.coords;
    const geoPoint = new firestore.GeoPoint(latitude, longitude);

    // Recuperar la sesión activa del usuario desde AsyncStorage o similar
    // En producción se puede pasar el sessionId mediante AppState / SecureStore
    const { getActiveSessionId } = await import('@/utils/sessionStorage');
    const sessionId = await getActiveSessionId();
    if (!sessionId) return;

    await db.collection(COLLECTIONS.SESSIONS).doc(sessionId).update({
      currentPosition: geoPoint,
      route: firestore.FieldValue.arrayUnion(geoPoint),
      lastUpdatedAt: firestore.FieldValue.serverTimestamp(),
    });
  }
);
