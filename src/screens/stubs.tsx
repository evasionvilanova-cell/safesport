// ─────────────────────────────────────────────────────────────
//  Pantallas stub — implementación básica lista para completar
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput,
  TouchableOpacity, Alert, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { registerWithEmail } from '@/services/auth';
import { resetPassword } from '@/services/auth';
import { addContact, updateContact, getContacts } from '@/services/contacts';
import { useAuthStore } from '@/store/authStore';
import { AuthStackParamList } from '@/navigation/AuthNavigator';
import { AppStackParamList } from '@/navigation/AppNavigator';
import { COLORS } from '@/constants/colors';

// ── RegisterScreen ────────────────────────────────────────────
export function RegisterScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name || !email || !password) {
      Alert.alert('Campos incompletos', 'Por favor rellena todos los campos.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Contraseña corta', 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    try {
      setLoading(true);
      await registerWithEmail(name.trim(), email.trim(), password);
    } catch (e: any) {
      const msg = e.code === 'auth/email-already-in-use'
        ? 'Ya existe una cuenta con este email.'
        : 'Error al crear la cuenta. Inténtalo de nuevo.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Crear cuenta</Text>
          <Text style={styles.subtitle}>Empieza a salir con más seguridad</Text>

          {[
            { label: 'Nombre completo', value: name, onChange: setName, placeholder: 'Tu nombre', keyboard: 'default' as const },
            { label: 'Email', value: email, onChange: setEmail, placeholder: 'tu@email.com', keyboard: 'email-address' as const },
            { label: 'Contraseña', value: password, onChange: setPassword, placeholder: '••••••••', keyboard: 'default' as const, secure: true },
          ].map((field) => (
            <View key={field.label} style={styles.inputGroup}>
              <Text style={styles.label}>{field.label}</Text>
              <TextInput
                style={styles.input}
                value={field.value}
                onChangeText={field.onChange}
                placeholder={field.placeholder}
                placeholderTextColor={COLORS.textTertiary}
                keyboardType={field.keyboard}
                autoCapitalize={field.keyboard === 'email-address' ? 'none' : 'words'}
                secureTextEntry={field.secure}
              />
            </View>
          ))}

          <TouchableOpacity
            style={[styles.primaryBtn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.primaryBtnText}>{loading ? 'Creando cuenta...' : 'Crear cuenta'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginText}>
              ¿Ya tienes cuenta?{' '}
              <Text style={{ color: COLORS.primary, fontWeight: '600' }}>Inicia sesión</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── ForgotPasswordScreen ──────────────────────────────────────
export function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleReset() {
    if (!email) { Alert.alert('Introduce tu email'); return; }
    try {
      setLoading(true);
      await resetPassword(email.trim());
      setSent(true);
    } catch {
      Alert.alert('Error', 'No se pudo enviar el email. Verifica la dirección.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Recuperar contraseña</Text>

        {sent ? (
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Ionicons name="mail-open-outline" size={64} color={COLORS.primary} />
            <Text style={[styles.title, { fontSize: 20, marginTop: 16 }]}>Email enviado</Text>
            <Text style={[styles.subtitle, { textAlign: 'center' }]}>
              Revisa tu bandeja de entrada y sigue las instrucciones para restablecer tu contraseña.
            </Text>
            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 32, width: '100%' }]} onPress={() => navigation.goBack()}>
              <Text style={styles.primaryBtnText}>Volver al login</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={styles.subtitle}>
              Escribe tu email y te enviaremos un enlace para restablecer tu contraseña.
            </Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="tu@email.com"
                placeholderTextColor={COLORS.textTertiary}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleReset}
              disabled={loading}
            >
              <Text style={styles.primaryBtnText}>{loading ? 'Enviando...' : 'Enviar enlace'}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── ContactFormScreen ─────────────────────────────────────────
export function ContactFormScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<AppStackParamList, 'ContactForm'>>();
  const { user } = useAuthStore();
  const isEditing = !!route.params?.contactId;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSave() {
    if (!name || !email || !phone) {
      Alert.alert('Campos incompletos', 'Rellena nombre, email y teléfono.');
      return;
    }
    if (!user) return;
    try {
      setLoading(true);
      const contactData = { name, email, phone, notifyOnStart: true, notifyOnSOS: true };
      if (isEditing) {
        await updateContact(user.uid, route.params.contactId!, contactData);
      } else {
        await addContact(user.uid, contactData);
      }
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'No se pudo guardar el contacto.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {[
          { label: 'Nombre', value: name, onChange: setName, placeholder: 'Nombre completo', keyboard: 'default' as const },
          { label: 'Email', value: email, onChange: setEmail, placeholder: 'email@ejemplo.com', keyboard: 'email-address' as const },
          { label: 'Teléfono', value: phone, onChange: setPhone, placeholder: '+34 600 000 000', keyboard: 'phone-pad' as const },
        ].map((field) => (
          <View key={field.label} style={styles.inputGroup}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              style={styles.input}
              value={field.value}
              onChangeText={field.onChange}
              placeholder={field.placeholder}
              placeholderTextColor={COLORS.textTertiary}
              keyboardType={field.keyboard}
              autoCapitalize={field.keyboard === 'email-address' ? 'none' : 'words'}
            />
          </View>
        ))}
        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.btnDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>
            {loading ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Añadir contacto'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── ActivitySummaryScreen ─────────────────────────────────────
export function ActivitySummaryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { resetActivity } = require('@/store/activityStore').useActivityStore();

  function handleDone() {
    resetActivity();
    navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
  }

  return (
    <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <Ionicons name="checkmark-circle" size={80} color={COLORS.primary} />
      <Text style={[styles.title, { textAlign: 'center', marginTop: 20 }]}>Actividad finalizada</Text>
      <Text style={[styles.subtitle, { textAlign: 'center' }]}>
        El enlace de seguimiento ya no está activo. Tus contactos han recibido la notificación de finalización.
      </Text>
      <TouchableOpacity style={[styles.primaryBtn, { marginTop: 32, width: '80%' }]} onPress={handleDone}>
        <Text style={styles.primaryBtnText}>Volver al inicio</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// ── Estilos compartidos ───────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flexGrow: 1, padding: 24, paddingTop: 12 },
  backBtn: { marginBottom: 24, width: 40 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 28, lineHeight: 22 },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8 },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, color: COLORS.text, backgroundColor: COLORS.backgroundSecondary,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  loginLink: { marginTop: 24, alignItems: 'center' },
  loginText: { fontSize: 14, color: COLORS.textSecondary },
  btnDisabled: { opacity: 0.6 },
});
