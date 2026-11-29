import {
  DashboardResponse,
  RankedProduct,
  SaveSessionPayload,
  SavedSession,
} from '../types';
import { requestJson } from './authApi';

function normalizeSession(raw: any): SavedSession {
  const rankedResults: RankedProduct[] = Array.isArray(raw?.rankedResults)
    ? raw.rankedResults.map((item: any) => ({
        ...item,
        deviation:
          typeof item?.deviation === 'number' && !Number.isNaN(item.deviation)
            ? item.deviation
            : Infinity,
      }))
    : [];

  return {
    id: String(raw.id),
    createdAt:
      typeof raw.createdAt === 'number'
        ? raw.createdAt
        : new Date(raw.createdAt || Date.now()).getTime(),
    calorieTarget: Number(raw.calorieTarget),
    selectedAllergenChips: Array.isArray(raw.selectedAllergenChips)
      ? raw.selectedAllergenChips
      : [],
    customAllergen: raw.customAllergen || undefined,
    dietaryPreferences: Array.isArray(raw.dietaryPreferences)
      ? raw.dietaryPreferences
      : undefined,
    macroGoal: raw.macroGoal || undefined,
    products: Array.isArray(raw.products) ? raw.products : [],
    rankedResults,
    chosenBasis: raw.chosenBasis === '100g' ? '100g' : 'serving',
  };
}

export async function fetchHistory(token: string): Promise<SavedSession[]> {
  const data = await requestJson<{ sessions: any[] }>('/api/history', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  return Array.isArray(data.sessions) ? data.sessions.map(normalizeSession) : [];
}

export async function fetchHistoryById(
  token: string,
  id: string
): Promise<SavedSession> {
  const data = await requestJson<{ session: any }>(
    `/api/history/${encodeURIComponent(id)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return normalizeSession(data.session);
}

export async function createHistorySession(
  token: string,
  payload: SaveSessionPayload
): Promise<SavedSession> {
  const data = await requestJson<{ session: any }>('/api/history', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  return normalizeSession(data.session);
}

export async function deleteHistorySession(
  token: string,
  id: string
): Promise<void> {
  await requestJson<{ deletedId: string }>(
    `/api/history/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
}

export async function clearUserHistory(token: string): Promise<void> {
  await requestJson<{ deletedCount: number }>('/api/history', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchDashboard(token: string): Promise<DashboardResponse> {
  const data = await requestJson<{
    stats: DashboardResponse['stats'];
    recentSessions: any[];
  }>('/api/dashboard', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });

  return {
    stats: data.stats,
    recentSessions: Array.isArray(data.recentSessions)
      ? data.recentSessions.map(normalizeSession)
      : [],
  };
}
