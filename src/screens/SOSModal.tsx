import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Vibration, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { activateSOS } from '@/services/activity';
import { AppStackParamList } from '@/navigation/AppNavigator';
import { COLORS } from '@/constants/colors';

type Route = RouteProp<AppStackParamList, 'SOSModal'>;

const COUNTDOWN_SECONDS = 5;

export function SOSModal() {
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const { sessionId } = route.params;

  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);

  // Vibración al abrir el modal para alertar al usuario
  useEffect(() => {
    Vibration.vibrate([0, 300, 100, 300]);
  }, []);

  // Countdown automático
  useEffect(() => {
    if (confirmed || sending) return;
    if (countdown <= 0) return;

    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, confirmed, sending]);

  async function handleConfirmSOS() {
    try {
      setSending(true);
      Vibration.vibrate([0, 500, 200, 500, 200, 500]);
      await activateSOS(sessionId);
      setConfirmed(true);
    } catch (e) {
      Alert.alert('Error', 'No se pudo enviar la alerta SOS. Llama al 112.');
    } finally {
      setSending(false);
    }
  }

  if (confirmed) {
    return (
      <View style={styles.confirmedContainer}>
        <Ionicons name="checkmark-circle" size={80} color="#fff" />
        <Text style={styles.confirmedTitle}>Alerta enviada</Text>
        <Text style={styles.confirmedText}>
          Tus contactos de emergencia han recibido tu ubicación exacta.{'\n'}
          Si no obtienes respuesta, llama al 112.
        </Text>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.closeBtnText}>Volver al mapa</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.inner}>
        {/* Icono de alerta */}
        <View style={styles.iconCircle}>
          <Ionicons name="warning" size={64} color={COLORS.danger} />
        </View>

        <Text style={styles.title}>¿Confirmas la emergencia?</Text>
        <Text style={styles.subtitle}>
          Se enviará tu ubicación actual a todos tus contactos de emergencia
          por email y WhatsApp.
        </Text>

        {/* Countdown */}
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownLabel}>Envío automático en</Text>
          <Text style={styles.countdown}>{countdown}s</Text>
        </View>

        {/* Botón confirmar SOS */}
        <TouchableOpacity
          style={[styles.sosConfirmBtn, sending && styles.btnDisabled]}
          onPress={handleConfirmSOS}
          disabled={sending}
          activeOpacity={0.85}
        >
          <Ionicons name="alert-circle" size={24} color="#fff" />
          <Text style={styles.sosConfirmText}>
            {sending ? 'Enviando alerta...' : 'Confirmar SOS'}
          </Text>
        </TouchableOpacity>

        {/* Botón cancelar */}
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => navigation.goBack()}
          disabled={sending}
        >
          <Text style={styles.cancelText}>Cancelar — fue un error</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  inner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  iconCircle: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 28,
  },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.danger, textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  countdownContainer: { alignItems: 'center', marginBottom: 32 },
  countdownLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
  countdown: { fontSize: 56, fontWeight: '800', color: COLORS.danger },
  sosConfirmBtn: {
    backgroundColor: COLORS.danger, borderRadius: 16,
    paddingVertical: 18, paddingHorizontal: 32,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    width: '100%', justifyContent: 'center', marginBottom: 14,
  },
  sosConfirmText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  cancelBtn: {
    paddingVertical: 14, paddingHorizontal: 32,
    borderRadius: 12, borderWidth: 1, borderColor: COLORS.border,
    width: '100%', alignItems: 'center',
  },
  cancelText: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '500' },
  btnDisabled: { opacity: 0.6 },
  // Estado confirmado
  confirmedContainer: {
    flex: 1, backgroundColor: COLORS.danger,
    alignItems: 'center', justifyContent: 'center', padding: 40,
  },
  confirmedTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginTop: 20, marginBottom: 12 },
  confirmedText: { fontSize: 15, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 22, marginBottom: 40 },
  closeBtn: {
    backgroundColor: '#fff', borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 32,
  },
  closeBtnText: { color: COLORS.danger, fontSize: 16, fontWeight: '700' },
});
