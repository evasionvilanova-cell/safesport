import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, Alert, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import {
  Contact, subscribeToContacts, deleteContact, updateContact,
} from '@/services/contacts';
import { AppStackParamList } from '@/navigation/AppNavigator';
import { COLORS } from '@/constants/colors';

type Nav = NativeStackNavigationProp<AppStackParamList>;

export function ContactsScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const [contacts, setContacts] = useState<Contact[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToContacts(user.uid, setContacts);
    return unsubscribe;
  }, [user]);

  async function handleDelete(contact: Contact) {
    Alert.alert(
      'Eliminar contacto',
      `¿Eliminar a ${contact.name} de tus contactos de emergencia?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            await deleteContact(user.uid, contact.id);
          },
        },
      ]
    );
  }

  async function handleToggle(
    contact: Contact,
    field: 'notifyOnStart' | 'notifyOnSOS',
    value: boolean
  ) {
    if (!user) return;
    await updateContact(user.uid, contact.id, { [field]: value });
  }

  function getInitials(name: string): string {
    return name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Contactos</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('ContactForm', {})}
        >
          <Ionicons name="add" size={22} color={COLORS.primary} />
          <Text style={styles.addBtnText}>Añadir</Text>
        </TouchableOpacity>
      </View>

      {contacts.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={64} color={COLORS.textTertiary} />
          <Text style={styles.emptyTitle}>Sin contactos aún</Text>
          <Text style={styles.emptySubtitle}>
            Añade al menos un contacto de emergencia para que puedan seguir tu ruta y recibir alertas SOS.
          </Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => navigation.navigate('ContactForm', {})}
          >
            <Text style={styles.emptyBtnText}>Añadir primer contacto</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              {/* Avatar + Info */}
              <View style={styles.cardTop}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{item.name}</Text>
                  <Text style={styles.contactDetail}>{item.email}</Text>
                  <Text style={styles.contactDetail}>{item.phone}</Text>
                </View>
                {/* Acciones */}
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => navigation.navigate('ContactForm', { contactId: item.id })}
                  >
                    <Ionicons name="pencil-outline" size={18} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleDelete(item)}
                  >
                    <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Toggles */}
              <View style={styles.divider} />
              <View style={styles.toggleRow}>
                <View style={styles.toggleItem}>
                  <Text style={styles.toggleLabel}>Avisar al iniciar</Text>
                  <Switch
                    value={item.notifyOnStart}
                    onValueChange={(v) => handleToggle(item, 'notifyOnStart', v)}
                    trackColor={{ true: COLORS.primary, false: COLORS.border }}
                    thumbColor="#fff"
                  />
                </View>
                <View style={styles.toggleItem}>
                  <Text style={styles.toggleLabel}>Recibir SOS</Text>
                  <Switch
                    value={item.notifyOnSOS}
                    onValueChange={(v) => handleToggle(item, 'notifyOnSOS', v)}
                    trackColor={{ true: COLORS.danger, false: COLORS.border }}
                    thumbColor="#fff"
                  />
                </View>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundSecondary },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8 },
  addBtnText: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.background, borderRadius: 16,
    borderWidth: 0.5, borderColor: COLORS.border, overflow: 'hidden',
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, gap: 12 },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: COLORS.primaryDark },
  contactInfo: { flex: 1, gap: 2 },
  contactName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  contactDetail: { fontSize: 12, color: COLORS.textSecondary },
  actions: { flexDirection: 'row', gap: 4 },
  actionBtn: { padding: 8 },
  divider: { height: 0.5, backgroundColor: COLORS.border },
  toggleRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 16 },
  toggleItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleLabel: { fontSize: 13, color: COLORS.textSecondary },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 28 },
  emptyBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 28,
  },
  emptyBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
