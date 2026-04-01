import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '@/screens/HomeScreen';
import { ActivityScreen } from '@/screens/ActivityScreen';
import { ContactsScreen } from '@/screens/ContactsScreen';
import { ContactFormScreen } from '@/screens/ContactFormScreen';
import { SOSModal } from '@/screens/SOSModal';
import { ActivitySummaryScreen } from '@/screens/ActivitySummaryScreen';
import { COLORS } from '@/constants/colors';

export type AppStackParamList = {
  Tabs: undefined;
  Activity: { sessionId: string };
  SOSModal: { sessionId: string };
  ActivitySummary: { sessionId: string };
  ContactForm: { contactId?: string };
};

export type TabParamList = {
  Home: undefined;
  Contacts: undefined;
};

const Stack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, string> = {
            Home: focused ? 'home' : 'home-outline',
            Contacts: focused ? 'people' : 'people-outline',
          };
          return (
            <Ionicons
              name={icons[route.name] as any}
              size={size}
              color={color}
            />
          );
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: { borderTopColor: COLORS.border },
        headerShown: false,
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: 'Inicio' }}
      />
      <Tab.Screen
        name="Contacts"
        component={ContactsScreen}
        options={{ tabBarLabel: 'Contactos' }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen
        name="Activity"
        component={ActivityScreen}
        options={{ gestureEnabled: false }} // no cerrar con swipe durante actividad
      />
      <Stack.Screen
        name="SOSModal"
        component={SOSModal}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="ActivitySummary"
        component={ActivitySummaryScreen}
      />
      <Stack.Screen
        name="ContactForm"
        component={ContactFormScreen}
        options={{ presentation: 'modal', headerShown: true, title: 'Contacto de emergencia' }}
      />
    </Stack.Navigator>
  );
}
