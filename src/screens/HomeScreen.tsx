import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { useActivityStore } from '@/store/activityStore';
import { startActivity, getTrackingUrl, ActivityDuration } from '@/services/activity';
import { requestLocationPermissions } from '@/services/location';
import { AppStackParamList } from '@/navigation/AppNavigator';
import { COLORS } from '@/constants/colors';

type Nav = NativeStackNavigationProp<AppStackParamList>;

const DURATION_OPTIONS: { label: string; value: ActivityDuration }[] = [
  { label: '1h', value: 60 },
  { label: '2h', value: 120 },
  { label: '3h', value: 180 },
  { label: '∞', value: null },
];

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { setSession, setTrackingUrl, startTimer } = useActivityStore();

  const [selectedDuration, setSelectedDuration] = useState<ActivityDuration>(120);
  const [loading, setLoading] = useState(false);

  const firstName = user?.displayName?.split(' ')[0] ?? 'Deportista';

  async function handleStartActivity() {
    if (!user) return;

    const hasPermission = await requestLocationPermissions();
    if (!hasPermission) {
      Alert.alert(
        'Permisos de ubicación',
        'SafeSport necesita acceso a tu ubicación para compartir tu ruta. Actívalo en Ajustes.',
        [{ text: 'Entendido' }]
      );
      return;
    }

    try {
      setLoading(true);
      const sessionId = await startActivity(user.uid, selectedDuration);
      startTimer();
      navigation.navigate('Activity', { sessionId });
    } catch (error) {
      Alert.alert('Error', 'No se pudo iniciar la actividad. Inténtalo de nuevo.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hola, {firstName} 👋</Text>
            <Text style={styles.subtitle}>¿Listo para salir?</Text>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => {/* nav a perfil */}}
          >
            <Ionicons name="person-circle-outline" size={32} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Duración */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Duración del seguimiento</Text>
          <View style={styles.durationRow}>
            {DURATION_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={String(opt.value)}
                style={[
                  styles.durationBtn,
                  selectedDuration === opt.value && styles.durationBtnActive,
                ]}
                onPress={() => setSelectedDuration(opt.value)}
              >
                <Text
                  style={[
                    styles.durationBtnText,
                    selectedDuration === opt.value && styles.durationBtnTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Checklist */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Antes de salir</Text>
          <CheckItem icon="location" label="GPS activo" ok />
          <CheckItem icon="people" label="Contactos de emergencia configurados" ok />
          <CheckItem icon="battery-charging" label="Batería suficiente" ok />
        </View>

        {/* Botón principal */}
        <TouchableOpacity
          style={[styles.startBtn, loading && styles.startBtnDisabled]}
          onPress={handleStartActivity}
          disabled={loading}
          activeOpacity={0.85}
        >
          <Ionicons name="play-circle" size={28} color="#fff" />
          <Text style={styles.startBtnText}>
            {loading ? 'Iniciando...' : 'Iniciar actividad'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
          Se enviará un enlace de seguimiento a tus contactos automáticamente
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function CheckItem({
  icon, label, ok,
}: {
  icon: string; label: string; ok: boolean;
}) {
  return (
    <View style={styles.checkItem}>
      <Ionicons
        name={ok ? 'checkmark-circle' : 'alert-circle'}
        size={20}
        color={ok ? COLORS.primary : COLORS.warning}
      />
      <Text style={styles.checkLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundSecondary },
  scroll: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  greeting: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
  profileBtn: { padding: 4 },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 0.5, borderColor: COLORS.border },
  cardLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14 },
  durationRow: { flexDirection: 'row', gap: 10 },
  durationBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', backgroundColor: COLORS.backgroundSecondary },
  durationBtnActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  durationBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  durationBtnTextActive: { color: COLORS.primaryDark },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  checkLabel: { fontSize: 14, color: COLORS.text },
  startBtn: { backgroundColor: COLORS.primary, borderRadius: 16, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 8 },
  startBtnDisabled: { opacity: 0.6 },
  startBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  hint: { textAlign: 'center', fontSize: 12, color: COLORS.textTertiary, marginTop: 14, lineHeight: 18 },
});
