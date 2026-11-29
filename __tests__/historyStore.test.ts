import { useAuthStore } from '../src/store/auth';
import { useHistoryStore } from '../src/store/history';
import { Product, RankedProduct } from '../src/types';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
  deleteItemAsync: jest.fn(async () => {}),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { hostUri: '192.168.1.50:8081' } },
}));

describe('User-Specific History & Dashboard Store', () => {
  const originalFetch = globalThis.fetch;

  const sampleProduct: Product = {
    barcode: '123456',
    name: 'Test Granola',
    kcalPerServing: 220,
    kcalPer100g: 440,
    allergens: [],
    traces: [],
    allergenDataKnown: true,
  };

  const sampleRanked: RankedProduct[] = [
    {
      product: sampleProduct,
      verdict: 'safe',
      verdictReasons: {},
      basis: 'serving',
      caloriesForBasis: 220,
      deviation: Infinity,
      isBestFit: false,
    },
  ];

  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      token: null,
      isHydrated: true,
      isLoading: false,
      error: null,
    });
    useHistoryStore.getState().reset();
    jest.clearAllMocks();
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  test('1. Loads user-specific dashboard & history and normalizes null deviation to Infinity', async () => {
    useAuthStore.setState({
      user: { id: 'user-a', fullName: 'Alice', email: 'alice@example.com' },
      token: 'token-a',
    });

    globalThis.fetch = jest.fn(async (url: string) => {
      if (url.endsWith('/api/dashboard')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            stats: {
              totalSessions: 1,
              totalProductsScanned: 3,
              safeCount: 2,
              cautionCount: 0,
              blockedCount: 1,
            },
            recentSessions: [
              {
                id: 'sess-1',
                createdAt: 1700000000000,
                calorieTarget: 250,
                selectedAllergenChips: [],
                chosenBasis: 'serving',
                products: [sampleProduct],
                rankedResults: [{ ...sampleRanked[0], deviation: null }],
              },
            ],
          }),
        };
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          sessions: [
            {
              id: 'sess-1',
              createdAt: 1700000000000,
              calorieTarget: 250,
              selectedAllergenChips: [],
              chosenBasis: 'serving',
              products: [sampleProduct],
              rankedResults: [{ ...sampleRanked[0], deviation: null }],
            },
          ],
        }),
      };
    }) as any;

    await useHistoryStore.getState().loadUserData();

    const state = useHistoryStore.getState();
    expect(state.loadedForUserId).toBe('user-a');
    expect(state.stats.totalProductsScanned).toBe(3);
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].rankedResults[0].deviation).toBe(Infinity);
  });

  test('2. Logout clears user history and dashboard state completely', async () => {
    useAuthStore.setState({
      user: { id: 'user-a', fullName: 'Alice', email: 'alice@example.com' },
      token: 'token-a',
    });
    useHistoryStore.setState({
      sessions: [
        {
          id: 'sess-1',
          createdAt: 1700000000000,
          calorieTarget: 250,
          selectedAllergenChips: [],
          chosenBasis: 'serving',
          products: [sampleProduct],
          rankedResults: sampleRanked,
        },
      ],
      stats: {
        totalSessions: 1,
        totalProductsScanned: 3,
        safeCount: 2,
        cautionCount: 0,
        blockedCount: 1,
      },
      loadedForUserId: 'user-a',
    });

    await useAuthStore.getState().logout();

    const history = useHistoryStore.getState();
    expect(history.sessions).toEqual([]);
    expect(history.recentSessions).toEqual([]);
    expect(history.stats.totalProductsScanned).toBe(0);
    expect(history.loadedForUserId).toBeNull();
  });

  test('3. Switching to Account B loads isolated empty state after Account A', async () => {
    useAuthStore.setState({
      user: { id: 'user-b', fullName: 'Bob', email: 'bob@example.com' },
      token: 'token-b',
    });

    globalThis.fetch = jest.fn(async (url: string) => {
      if (url.endsWith('/api/dashboard')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            stats: {
              totalSessions: 0,
              totalProductsScanned: 0,
              safeCount: 0,
              cautionCount: 0,
              blockedCount: 0,
            },
            recentSessions: [],
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ sessions: [] }),
      };
    }) as any;

    await useHistoryStore.getState().loadUserData();

    const state = useHistoryStore.getState();
    expect(state.loadedForUserId).toBe('user-b');
    expect(state.sessions).toEqual([]);
    expect(state.stats.totalSessions).toBe(0);
    expect(state.stats.totalProductsScanned).toBe(0);
  });
});
