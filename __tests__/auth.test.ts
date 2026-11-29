import { useAuthStore } from '../src/store/auth';
import { useSessionStore } from '../src/store/session';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, val: string) => {
    mockStore.set(key, val);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItem: jest.fn(async (key: string, val: string) => {
    mockStore.set(key, val);
  }),
  removeItem: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {
      hostUri: '192.168.1.50:8081',
    },
  },
}));

describe('Auth Store & API integration', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    mockStore.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      isHydrated: false,
      isLoading: false,
      error: null,
    });
    useSessionStore.getState().reset();
    jest.clearAllMocks();
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  test('1. Registers a new user and persists token in secure storage', async () => {
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        token: 'jwt-token-123',
        user: { id: 'u1', fullName: 'Jane Doe', email: 'jane@example.com' },
      }),
    })) as any;

    const ok = await useAuthStore
      .getState()
      .register('Jane Doe', 'jane@example.com', 'secret123', 'secret123');

    expect(ok).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe('jane@example.com');
    expect(useAuthStore.getState().token).toBe('jwt-token-123');
    expect(mockStore.get('barcode_compare_auth_token')).toBe('jwt-token-123');
  });

  test('2. Surfaces server error on duplicate email registration', async () => {
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 409,
      json: async () => ({
        error: 'An account with this email already exists.',
      }),
    })) as any;

    const ok = await useAuthStore
      .getState()
      .register('Jane Doe', 'jane@example.com', 'secret123', 'secret123');

    expect(ok).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().error).toBe(
      'An account with this email already exists.'
    );
  });

  test('3. Logs in user and prevents duplicate in-flight submissions', async () => {
    let resolveFetch!: (val: any) => void;
    globalThis.fetch = jest.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    ) as any;

    const firstAttempt = useAuthStore
      .getState()
      .login('jane@example.com', 'secret123');
    const duplicateAttempt = await useAuthStore
      .getState()
      .login('jane@example.com', 'secret123');

    expect(duplicateAttempt).toBe(false);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);

    resolveFetch({
      ok: true,
      status: 200,
      json: async () => ({
        token: 'jwt-login-456',
        user: { id: 'u1', fullName: 'Jane Doe', email: 'jane@example.com' },
      }),
    });

    const ok = await firstAttempt;
    expect(ok).toBe(true);
    expect(useAuthStore.getState().token).toBe('jwt-login-456');
  });

  test('4. Rejects invalid credentials cleanly', async () => {
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Invalid email or password.' }),
    })) as any;

    const ok = await useAuthStore
      .getState()
      .login('jane@example.com', 'wrongpass');

    expect(ok).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().error).toBe('Invalid email or password.');
  });

  test('5. Restores authenticated session from stored token via /api/auth/me', async () => {
    mockStore.set('barcode_compare_auth_token', 'persisted-jwt');
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 'u1', fullName: 'Jane Doe', email: 'jane@example.com' },
      }),
    })) as any;

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().isHydrated).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe('jane@example.com');
    expect(useAuthStore.getState().token).toBe('persisted-jwt');
  });

  test('6. Clears invalid token when /api/auth/me returns 401', async () => {
    mockStore.set('barcode_compare_auth_token', 'expired-jwt');
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Invalid or expired authentication token.' }),
    })) as any;

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().isHydrated).toBe(true);
    expect(useAuthStore.getState().user).toBeNull();
    expect(mockStore.has('barcode_compare_auth_token')).toBe(false);
  });

  test('7. Logout clears token, auth state, and active session store', async () => {
    mockStore.set('barcode_compare_auth_token', 'persisted-jwt');
    useAuthStore.setState({
      user: { id: 'u1', fullName: 'Jane Doe', email: 'jane@example.com' },
      token: 'persisted-jwt',
      isHydrated: true,
    });
    useSessionStore.getState().setCalorieTarget(300);

    await useAuthStore.getState().logout();

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
    expect(mockStore.has('barcode_compare_auth_token')).toBe(false);
    expect(useSessionStore.getState().calorieTarget).toBe(0);
  });
});
