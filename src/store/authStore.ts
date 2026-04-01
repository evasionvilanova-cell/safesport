import { create } from 'zustand';
import { onAuthStateChanged, AuthUser } from '@/services/auth';

interface AuthStore {
  user: AuthUser | null;
  loading: boolean;
  init: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  loading: true,

  init: () => {
    const unsubscribe = onAuthStateChanged((user) => {
      set({ user, loading: false });
    });
    // Limpieza si se llama init más de una vez (hot reload)
    return unsubscribe;
  },
}));
