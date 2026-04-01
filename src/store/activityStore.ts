import { create } from 'zustand';
import { Session } from '@/services/activity';

interface ActivityStore {
  session: Session | null;
  trackingUrl: string | null;
  elapsedSeconds: number;
  timerRef: ReturnType<typeof setInterval> | null;

  setSession: (session: Session | null) => void;
  setTrackingUrl: (url: string | null) => void;
  startTimer: () => void;
  stopTimer: () => void;
  resetActivity: () => void;
}

export const useActivityStore = create<ActivityStore>((set, get) => ({
  session: null,
  trackingUrl: null,
  elapsedSeconds: 0,
  timerRef: null,

  setSession: (session) => set({ session }),
  setTrackingUrl: (trackingUrl) => set({ trackingUrl }),

  startTimer: () => {
    const ref = setInterval(() => {
      set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
    }, 1000);
    set({ timerRef: ref });
  },

  stopTimer: () => {
    const { timerRef } = get();
    if (timerRef) clearInterval(timerRef);
    set({ timerRef: null });
  },

  resetActivity: () => {
    get().stopTimer();
    set({ session: null, trackingUrl: null, elapsedSeconds: 0 });
  },
}));
