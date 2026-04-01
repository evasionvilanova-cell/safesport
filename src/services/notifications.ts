import messaging from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export async function setupNotifications(): Promise<void> {
  // Configurar cómo se muestran las notificaciones cuando la app está en primer plano
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  // Solicitar permiso de notificaciones
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;

  // Obtener FCM token para notificaciones push
  const fcmToken = await messaging().getToken();
  console.log('[FCM Token]', fcmToken);
  // TODO: guardar el token en Firestore users/{uid}/fcmToken
  // para que Cloud Functions pueda enviar push notifications

  // Manejar mensajes FCM en background
  messaging().setBackgroundMessageHandler(async (remoteMessage) => {
    console.log('[FCM Background]', remoteMessage);
  });
}
