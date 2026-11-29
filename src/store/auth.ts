import { create } from 'zustand';
import { AuthUser } from '../types';
import {
  ApiAuthError,
  fetchCurrentUser,
  loginUser,
  registerUser,
} from '../lib/authApi';
import {
  deleteAuthToken,
  getAuthToken,
  saveAuthToken,
} from '../lib/secureStorage';
import { useSessionStore } from './session';

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;

  restoreSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isHydrated: false,
  isLoading: false,
  error: null,

  restoreSession: async () => {
    try {
      const storedToken = await getAuthToken();
      if (!storedToken) {
        set({ user: null, token: null, isHydrated: true });
        return;
      }

      const { user } = await fetchCurrentUser(storedToken);
      set({ user, token: storedToken, isHydrated: true, error: null });
    } catch (err) {
      if (err instanceof ApiAuthError && err.status === 401) {
        await deleteAuthToken();
      }
      set({ user: null, token: null, isHydrated: true });
    }
  },

  login: async (email: string, password: string) => {
    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      const { token, user } = await loginUser(email, password);
      await saveAuthToken(token);
      set({ user, token, isLoading: false, error: null });
      return true;
    } catch (err: any) {
      set({
        isLoading: false,
        error: err?.message || 'Unable to log in. Please try again.',
      });
      return false;
    }
  },

  register: async (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => {
    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      const { token, user } = await registerUser(
        fullName,
        email,
        password,
        confirmPassword
      );
      await saveAuthToken(token);
      set({ user, token, isLoading: false, error: null });
      return true;
    } catch (err: any) {
      set({
        isLoading: false,
        error: err?.message || 'Unable to create account. Please try again.',
      });
      return false;
    }
  },

  logout: async () => {
    await deleteAuthToken();
    useSessionStore.getState().reset();
    set({ user: null, token: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
