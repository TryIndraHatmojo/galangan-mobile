import { storage } from './storage';
import type {
  LocalFile,
  LoginPayload,
  Period,
  PeriodDetail,
  PendingSubmission,
  Project,
  Submission,
  SubmissionPayload,
  SubmissionResult,
  Summary,
  User,
} from './types';

// Accepts what people type: no scheme, trailing slashes or a pasted /api/v1.
export function normalizeApiUrl(input: string) {
  const value = input.trim().replace(/\/+$/, '').replace(/\/api(\/v1)?$/i, '');
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `http://${value}`;
  // Host (name, IPv4 or [IPv6]), optional port, optional sub-path.
  return /^https?:\/\/(\[[\da-f:.]+\]|[^\s/?#:[\]]+)(:\d+)?(\/[^\s?#]*)?$/i.test(url) ? url : null;
}

// 10.0.2.2 is the host machine as seen from the Android emulator.
export const DEFAULT_API_URL =
  normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL || '') ?? 'http://10.0.2.2:8000';

const API_URL_KEY = 'galangan.apiUrl';
let apiUrl = DEFAULT_API_URL;

export const getApiUrl = () => apiUrl;

export async function loadApiUrl() {
  const saved = await storage.get(API_URL_KEY).catch(() => null);
  if (saved) apiUrl = saved;
}

// Only an override is stored, so a new default in the env file still applies.
export async function saveApiUrl(url: string) {
  if (url === DEFAULT_API_URL) await storage.remove(API_URL_KEY);
  else await storage.set(API_URL_KEY, url);
  apiUrl = url;
}

const TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 120_000;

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

/** For requests made outside `request`, such as loading an attachment. */
export const authHeaders = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

function messageFor(status: number, body: { message?: string; errors?: Record<string, string[]> }) {
  switch (status) {
    case 401:
      return 'Sesi berakhir. Silakan masuk lagi.';
    case 403:
      return body.message === 'Email belum diverifikasi.' ? body.message : 'Anda tidak punya akses.';
    case 404:
      return 'Data tidak ditemukan.';
    case 422:
      return Object.values(body.errors ?? {})[0]?.[0] ?? body.message ?? 'Data tidak valid.';
    case 429:
      return 'Terlalu banyak percobaan. Coba lagi dalam satu menit.';
    default:
      return status >= 400 && status < 500
        ? `Permintaan ditolak server (${status}). Muat ulang lalu coba lagi.`
        : `Server bermasalah (${status}). Coba lagi.`;
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const sentToken = token;
  const controller = new AbortController();
  const isUpload = body instanceof FormData;
  const timer = setTimeout(() => controller.abort(), isUpload ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);

  let response: Response;
  let text: string;
  try {
    response = await fetch(`${apiUrl}/api/v1${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        // A FormData body gets its Content-Type, with the boundary, from fetch.
        ...(body !== undefined && !isUpload && { 'Content-Type': 'application/json' }),
        ...(sentToken && { Authorization: `Bearer ${sentToken}` }),
      },
      body: body === undefined ? undefined : isUpload ? body : JSON.stringify(body),
    });
    text = await response.text();
  } catch {
    throw new ApiError(0, `Tidak dapat terhubung ke server (${apiUrl}). Periksa jaringan dan alamat server.`);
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

const filePart = (file: LocalFile) => ({ uri: file.uri, name: file.name, type: file.mimeType }) as unknown as Blob;

function submissionForm({ item, values, notes, photos, documents }: SubmissionPayload) {
  const form = new FormData();
  form.append('item', item);
  // An empty value tells the server to remove that stage's measurement.
  for (const [stage, value] of Object.entries(values)) form.append(`values[${stage}]`, value === null ? '' : String(value));
  if (notes?.trim()) form.append('notes', notes.trim());
  photos.forEach((file) => form.append('photos[]', filePart(file)));
  documents.forEach((file) => form.append('documents[]', filePart(file)));
  return form;
}

export const api = {
  login: (payload: LoginPayload) => request<{ token: string; user: User }>('/login', 'POST', payload),
  me: () => request<User>('/me'),
  logout: () => request<void>('/logout', 'POST'),
  projects: () => request<Project[]>('/projects'),
  periods: (project: number) => request<Period[]>(`/projects/${project}/periods`),
  period: (project: number, period: number) => request<PeriodDetail>(periodPath(project, period)),
  submitRealization: (project: number, period: number, payload: SubmissionPayload) =>
    request<SubmissionResult>(`${periodPath(project, period)}/submissions`, 'POST', submissionForm(payload)),
  submissions: (project: number, period: number, item?: string) =>
    request<Submission[]>(`${periodPath(project, period)}/submissions${item ? `?item=${encodeURIComponent(item)}` : ''}`),
  pendingSubmissions: () => request<PendingSubmission[]>('/submissions/pending'),
  approveSubmission: (project: number, submission: number) =>
    request<Submission>(`/projects/${project}/submissions/${submission}/approve`, 'POST'),
  rejectSubmission: (project: number, submission: number, reviewNote: string) =>
    request<Submission>(`/projects/${project}/submissions/${submission}/reject`, 'POST', {
      review_note: reviewNote,
    }),
  closePeriod: (project: number, period: number) =>
    request<PeriodDetail>(`${periodPath(project, period)}/close`, 'POST'),
  summary: (project: number) => request<Summary>(`/projects/${project}/summary`),
};
