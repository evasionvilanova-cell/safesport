import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, Share, Platform,
} from 'react-native';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { useActivityStore } from '@/store/activityStore';
import { endActivity, subscribeToSession, getTrackingUrl, Session } from '@/services/activity';
import { AppStackParamList } from '@/navigation/AppNavigator';
import { formatDuration, formatDistance } from '@/utils/formatters';
import { COLORS } from '@/constants/colors';

type Nav = NativeStackNavigationProp<AppStackParamList>;
type Route = RouteProp<AppStackParamList, 'Activity'>;

export function ActivityScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { sessionId } = route.params;

  const { user } = useAuthStore();
  const { session, trackingUrl, elapsedSeconds, setSession, setTrackingUrl, stopTimer, resetActivity } = useActivityStore();

  const mapRef = useRef<MapView>(null);
  const [ending, setEnding] = useState(false);

  // Suscribirse a la sesión en tiempo real
  useEffect(() => {
    const unsubscribe = subscribeToSession(sessionId, (updatedSession: Session) => {
      setSession(updatedSession);

      // Cuando la Cloud Function rellene el trackingToken, construir la URL
      if (updatedSession.trackingToken && !trackingUrl) {
        setTrackingUrl(getTrackingUrl(updatedSession.trackingToken));
      }

      // Centrar el mapa en la posición actual
      if (updatedSession.currentPosition && mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: updatedSession.currentPosition.latitude,
          longitude: updatedSession.currentPosition.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }, 500);
      }
    });

    return unsubscribe;
  }, [sessionId]);

  async function handleEndActivity() {
    Alert.alert(
      'Finalizar actividad',
      '¿Quieres terminar el seguimiento? El enlace dejará de estar activo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Finalizar',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            try {
              setEnding(true);
              await endActivity(user.uid, sessionId);
              stopTimer();
              navigation.replace('ActivitySummary', { sessionId });
            } catch (e) {
              Alert.alert('Error', 'No se pudo finalizar la actividad.');
            } finally {
              setEnding(false);
            }
          },
        },
      ]
    );
  }

  async function handleShare() {
    if (!trackingUrl) return;
    await Share.share({
      message: `Estoy haciendo una actividad. Sigue mi ruta en tiempo real: ${trackingUrl}`,
      url: trackingUrl,
    });
  }

  const routeCoords = session?.route?.map((gp) => ({
    latitude: gp.latitude,
    longitude: gp.longitude,
  })) ?? [];

  const distanceKm = routeCoords.length > 1
    ? calculateRouteDistance(routeCoords)
    : 0;

  return (
    <View style={styles.container}>
      {/* Mapa a pantalla completa */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        showsUserLocation
        followsUserLocation
        showsCompass={false}
        initialRegion={{
          latitude: 41.2235,
          longitude: 1.7256,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {routeCoords.length > 1 && (
          <Polyline
            coordinates={routeCoords}
            strokeColor={COLORS.primary}
            strokeWidth={4}
          />
        )}
        {session?.currentPosition && (
          <Marker
            coordinate={{
              latitude: session.currentPosition.latitude,
              longitude: session.currentPosition.longitude,
            }}
            title="Mi posición"
          />
        )}
      </MapView>

      {/* HUD superior */}
      <SafeAreaView edges={['top']} style={styles.hudContainer}>
        <View style={styles.hud}>
          <HudStat icon="time-outline" value={formatDuration(elapsedSeconds)} label="Tiempo" />
          <HudStat icon="speedometer-outline" value={`${distanceKm.toFixed(2)} km`} label="Distancia" />
          <HudStat
            icon={session?.status === 'sos' ? 'alert-circle' : 'radio-button-on'}
            value={session?.status === 'sos' ? 'SOS' : 'En curso'}
            label="Estado"
            valueColor={session?.status === 'sos' ? COLORS.danger : COLORS.primary}
          />
        </View>
      </SafeAreaView>

      {/* Controles inferiores */}
      <SafeAreaView edges={['bottom']} style={styles.bottomContainer}>
        {/* Enlace de seguimiento */}
        {trackingUrl && (
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <Ionicons name="link-outline" size={18} color={COLORS.primary} />
            <Text style={styles.shareBtnText} numberOfLines={1}>
              Compartir enlace de seguimiento
            </Text>
            <Ionicons name="share-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        )}

        <View style={styles.controlRow}>
          {/* Finalizar */}
          <TouchableOpacity
            style={[styles.endBtn, ending && styles.btnDisabled]}
            onPress={handleEndActivity}
            disabled={ending}
          >
            <Ionicons name="stop-circle-outline" size={22} color={COLORS.text} />
            <Text style={styles.endBtnText}>Finalizar</Text>
          </TouchableOpacity>

          {/* SOS */}
          <TouchableOpacity
            style={styles.sosBtn}
            onPress={() => navigation.navigate('SOSModal', { sessionId })}
            activeOpacity={0.8}
          >
            <Text style={styles.sosBtnText}>SOS</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

function HudStat({
  icon, value, label, valueColor,
}: {
  icon: string; value: string; label: string; valueColor?: string;
}) {
  return (
    <View style={styles.hudStat}>
      <Ionicons name={icon as any} size={14} color={COLORS.textSecondary} />
      <Text style={[styles.hudValue, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
      <Text style={styles.hudLabel}>{label}</Text>
    </View>
  );
}

// Cálculo simplificado de distancia (Haversine)
function calculateRouteDistance(coords: { latitude: number; longitude: number }[]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversine(coords[i - 1], coords[i]);
  }
  return total;
}

function haversine(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) *
    Math.cos((b.latitude * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h));
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hudContainer: { position: 'absolute', top: 0, left: 0, right: 0 },
  hud: {
    flexDirection: 'row', margin: 16, backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16, padding: 14, justifyContent: 'space-around',
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 4,
  },
  hudStat: { alignItems: 'center', gap: 3 },
  hudValue: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  hudLabel: { fontSize: 11, color: COLORS.textSecondary },
  bottomContainer: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  shareBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 16, marginBottom: 10,
    backgroundColor: COLORS.primaryLight, borderRadius: 12,
    paddingVertical: 10, paddingHorizontal: 14,
  },
  shareBtnText: { flex: 1, color: COLORS.primaryDark, fontSize: 13, fontWeight: '500' },
  controlRow: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginBottom: 8 },
  endBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16, paddingVertical: 16,
    borderWidth: 1, borderColor: COLORS.border,
  },
  endBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  sosBtn: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.danger,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.danger, shadowOpacity: 0.5,
    shadowRadius: 12, elevation: 8,
  },
  sosBtnText: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: 1 },
  btnDisabled: { opacity: 0.5 },
});
