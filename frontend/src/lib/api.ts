const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// ── 토큰 스토리지 ────────────────────────────────────────────
function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('refreshToken');
}

export function saveTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

// ── 토큰 갱신 (동시 요청 중복 방지) ────────────────────────
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new Error('No refresh token');

    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      clearTokens();
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:logout'));
      throw new Error('토큰 갱신에 실패했습니다. 다시 로그인해주세요.');
    }

    const data = await res.json();
    saveTokens(data.accessToken, data.refreshToken);
    return data.accessToken as string;
  })().finally(() => { refreshPromise = null; });

  return refreshPromise;
}

// ── 공통 fetch 래퍼 ─────────────────────────────────────────
async function request<T>(endpoint: string, options: RequestInit = {}, retry = true): Promise<T> {
  const accessToken = getAccessToken();
  const isFormData = options.body instanceof FormData;

  const headers: HeadersInit = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

  if (res.status === 401 && retry && !endpoint.startsWith('/auth/')) {
    try {
      const newToken = await refreshAccessToken();
      return request<T>(endpoint, { ...options, headers: { ...headers, Authorization: `Bearer ${newToken}` } }, false);
    } catch {
      throw new Error('인증이 만료되었습니다. 다시 로그인해주세요.');
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: '요청에 실패했습니다.' }));
    throw new Error(error.message || '요청에 실패했습니다.');
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// ── API 클라이언트 ───────────────────────────────────────────
export const api = {
  auth: {
    register: (data: { email: string; password: string; username: string }) =>
      request<{ accessToken: string; refreshToken: string; user: any }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data: { email: string; password: string }) =>
      request<{ accessToken: string; refreshToken: string; user: any }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    refresh: (refreshToken: string) =>
      request<{ accessToken: string; refreshToken: string }>('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
    logout: (refreshToken: string) =>
      request<void>('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
    me: () => request<{ user: any }>('/auth/me'),
  },
  // TODO: 도메인 API를 추가하세요
  items: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<any>(`/items${qs}`);
    },
    get: (id: string) => request<any>(`/items/${id}`),
    create: (data: FormData) => request<any>('/items', { method: 'POST', body: data }),
    update: (id: string, data: FormData) => request<any>(`/items/${id}`, { method: 'PATCH', body: data }),
    delete: (id: string) => request<void>(`/items/${id}`, { method: 'DELETE' }),
  },
};
