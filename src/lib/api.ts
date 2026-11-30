import type {
  LoginPayload,
  MeasurementPayload,
  Period,
  PeriodDetail,
  Project,
  Summary,
  User,
} from './types';

// 10.0.2.2 is the host machine as seen from the Android emulator.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000').replace(/\/+$/, '');

const TIMEOUT_MS = 30_000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setToken(value: string | null) {
  token = value;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

function messageFor(status: number, body: { message?: string; errors?: Record<string, string[]> }) {
  switch (status) {
    case 401:
      return 'Sesi berakhir. Silakan masuk kembali.';
    case 403:
      return body.message === 'Email belum diverifikasi.' ? body.message : 'Anda tidak punya akses.';
    case 404:
      return 'Data tidak ditemukan.';
    case 422:
      return Object.values(body.errors ?? {})[0]?.[0] ?? body.message ?? 'Data tidak valid.';
    case 429:
      return 'Terlalu banyak percobaan. Coba lagi dalam satu menit.';
    default:
      return `Server bermasalah (${status}). Coba lagi.`;
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const sentToken = token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  let text: string;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(sentToken && { Authorization: `Bearer ${sentToken}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    text = await response.text();
  } catch {
    throw new ApiError(0, `Tidak dapat terhubung ke server (${API_URL}). Periksa jaringan Anda.`);
  } finally {
    clearTimeout(timer);
  }

  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    if (response.ok) throw new ApiError(response.status, 'Respons server tidak dikenali.');
  }

  if (!response.ok) {
    // A 401 for the token still in use means it was revoked.
    if (response.status === 401 && sentToken && sentToken === token) onUnauthorized?.();
    throw new ApiError(response.status, messageFor(response.status, json ?? {}), json?.errors ?? {});
  }

  return json?.data as T;
}

const periodPath = (project: number, period: number) => `/projects/${project}/periods/${period}`;

export const api = {
  login: (payload: LoginPayload) => request<{ token: string; user: User }>('/login', 'POST', payload),
  me: () => request<User>('/me'),
  logout: () => request<void>('/logout', 'POST'),
  projects: () => request<Project[]>('/projects'),
  periods: (project: number) => request<Period[]>(`/projects/${project}/periods`),
  period: (project: number, period: number) => request<PeriodDetail>(periodPath(project, period)),
  saveMeasurements: (project: number, period: number, payload: MeasurementPayload) =>
    request<unknown>(`${periodPath(project, period)}/measurements`, 'PUT', payload),
  closePeriod: (project: number, period: number) =>
    request<PeriodDetail>(`${periodPath(project, period)}/close`, 'POST'),
  summary: (project: number) => request<Summary>(`/projects/${project}/summary`),
};
