import * as SecureStore from 'expo-secure-store';

const SESSION_KEY = 'safesport_active_session_id';

export async function setActiveSessionId(sessionId: string): Promise<void> {
  await SecureStore.setItemAsync(SESSION_KEY, sessionId);
}

export async function getActiveSessionId(): Promise<string | null> {
  return SecureStore.getItemAsync(SESSION_KEY);
}

export async function clearActiveSessionId(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
