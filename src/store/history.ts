import { create } from 'zustand';
import {
  DashboardStats,
  SaveSessionPayload,
  SavedSession,
} from '../types';
import {
  clearUserHistory,
  createHistorySession,
  deleteHistorySession,
  fetchDashboard,
  fetchHistory,
  fetchHistoryById,
} from '../lib/historyApi';
import { useAuthStore } from './auth';

const EMPTY_STATS: DashboardStats = {
  totalSessions: 0,
  totalProductsScanned: 0,
  safeCount: 0,
  cautionCount: 0,
  blockedCount: 0,
};

export interface HistoryState {
  sessions: SavedSession[];
  recentSessions: SavedSession[];
  stats: DashboardStats;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  loadedForUserId: string | null;

  loadUserData: () => Promise<void>;
  saveSession: (payload: SaveSessionPayload) => Promise<SavedSession | null>;
  deleteSession: (id: string) => Promise<boolean>;
  clearHistory: () => Promise<boolean>;
  getSessionById: (id: string) => SavedSession | undefined;
  fetchSessionById: (id: string) => Promise<SavedSession | null>;
  reset: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  sessions: [],
  recentSessions: [],
  stats: EMPTY_STATS,
  isLoading: false,
  isSaving: false,
  error: null,
  loadedForUserId: null,

  loadUserData: async () => {
    const { token, user } = useAuthStore.getState();
    if (!token || !user) {
      set({
        sessions: [],
        recentSessions: [],
        stats: EMPTY_STATS,
        isLoading: false,
        error: null,
        loadedForUserId: null,
      });
      return;
    }

    set({ isLoading: true, error: null });

    try {
      const [dashboard, sessions] = await Promise.all([
        fetchDashboard(token),
        fetchHistory(token),
      ]);

      // Ignore stale response if user logged out or switched accounts mid-request
      if (useAuthStore.getState().user?.id !== user.id) {
        return;
      }

      set({
        sessions,
        recentSessions: dashboard.recentSessions,
        stats: dashboard.stats,
        isLoading: false,
        error: null,
        loadedForUserId: user.id,
      });
    } catch (err: any) {
      if (useAuthStore.getState().user?.id !== user.id) {
        return;
      }
      set({
        isLoading: false,
        error: err?.message || 'Unable to load scan history.',
      });
    }
  },

  saveSession: async (payload: SaveSessionPayload) => {
    const { token, user } = useAuthStore.getState();
    if (!token || !user || get().isSaving) {
      return null;
    }

    set({ isSaving: true, error: null });

    try {
      const saved = await createHistorySession(token, payload);
      const dashboard = await fetchDashboard(token);

      if (useAuthStore.getState().user?.id !== user.id) {
        return null;
      }

      set((state) => ({
        sessions: [saved, ...state.sessions.filter((s) => s.id !== saved.id)],
        recentSessions: dashboard.recentSessions,
        stats: dashboard.stats,
        isSaving: false,
        error: null,
      }));

      return saved;
    } catch (err: any) {
      set({
        isSaving: false,
        error: err?.message || 'Failed to save comparison to history.',
      });
      return null;
    }
  },

  deleteSession: async (id: string) => {
    const { token, user } = useAuthStore.getState();
    if (!token || !user) return false;

    try {
      await deleteHistorySession(token, id);
      const dashboard = await fetchDashboard(token);

      if (useAuthStore.getState().user?.id !== user.id) {
        return false;
      }

      set((state) => ({
        sessions: state.sessions.filter((s) => s.id !== id),
        recentSessions: dashboard.recentSessions,
        stats: dashboard.stats,
        error: null,
      }));

      return true;
    } catch (err: any) {
      set({
        error: err?.message || 'Failed to delete history record.',
      });
      return false;
    }
  },

  clearHistory: async () => {
    const { token, user } = useAuthStore.getState();
    if (!token || !user) return false;

    try {
      await clearUserHistory(token);

      if (useAuthStore.getState().user?.id !== user.id) {
        return false;
      }

      set({
        sessions: [],
        recentSessions: [],
        stats: EMPTY_STATS,
        error: null,
      });

      return true;
    } catch (err: any) {
      set({
        error: err?.message || 'Failed to clear history.',
      });
      return false;
    }
  },

  getSessionById: (id: string) => {
    return get().sessions.find((s) => s.id === id);
  },

  fetchSessionById: async (id: string) => {
    const existing = get().sessions.find((s) => s.id === id);
    if (existing) return existing;

    const { token, user } = useAuthStore.getState();
    if (!token || !user) return null;

    try {
      const session = await fetchHistoryById(token, id);
      if (useAuthStore.getState().user?.id !== user.id) {
        return null;
      }
      return session;
    } catch {
      return null;
    }
  },

  reset: () => {
    set({
      sessions: [],
      recentSessions: [],
      stats: EMPTY_STATS,
      isLoading: false,
      isSaving: false,
      error: null,
      loadedForUserId: null,
    });
  },
}));

// Reset history automatically when the user logs out or switches accounts
useAuthStore.subscribe((state, prevState) => {
  if (prevState.user?.id && state.user?.id !== prevState.user.id) {
    useHistoryStore.getState().reset();
  }
});
