import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { AuthResponse, AuthUser } from '../types';

const REQUEST_TIMEOUT_MS = 10000;

export class ApiAuthError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiAuthError';
    this.status = status;
  }
}

const DEFAULT_PRODUCTION_API_URL = 'https://barcode-compare-backend.vercel.app';

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  // In Expo Go on a physical phone, hostUri holds "<dev-machine-lan-ip>:8081"
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:5000`;
    }
  }

  // Standalone release APKs should never fall back to emulator localhost
  if (typeof __DEV__ !== 'undefined' && !__DEV__) {
    return DEFAULT_PRODUCTION_API_URL;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000';
  }

  return 'http://localhost:5000';
}

export async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const url = `${getApiBaseUrl()}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err?.name === 'AbortError') {
      throw new ApiAuthError('Request timed out. Please check your server connection.');
    }
    throw new ApiAuthError(
      'Unable to reach the authentication server. Make sure the backend is running.'
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed (${response.status})`;
    throw new ApiAuthError(message, response.status);
  }

  return data as T;
}

export async function registerUser(
  fullName: string,
  email: string,
  password: string,
  confirmPassword: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password, confirmPassword }),
  });
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchCurrentUser(token: string): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
