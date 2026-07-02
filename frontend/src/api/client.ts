const API_BASE = (import.meta.env.VITE_API_URL as string) || '/api';
const TOKEN_KEY = 'datashare_token';
const EMAIL_KEY = 'datashare_email';

export interface ApiError extends Error {
  status?: number;
}

export interface AuthResponse {
  accessToken: string;
  user: { id: string; email: string };
}

export interface FileView {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  expiresAt: string;
  expired: boolean;
  hasPassword: boolean;
  downloadCount: number;
  token: string;
  link: string;
}

export interface PublicFileInfo {
  originalName: string;
  mimeType: string;
  size: number;
  expiresAt: string;
  hasPassword: boolean;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function getEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY);
}
export function setSession(token: string | null, email?: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  if (email) localStorage.setItem(EMAIL_KEY, email);
  else if (email === null) localStorage.removeItem(EMAIL_KEY);
}

async function toError(res: Response): Promise<ApiError> {
  let message = 'Une erreur est survenue.';
  try {
    const body = await res.json();
    message = Array.isArray(body.message)
      ? body.message.join(' ')
      : body.message || message;
  } catch {
    /* corps non JSON */
  }
  const err = new Error(message) as ApiError;
  err.status = res.status;
  return err;
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) throw await toError(res);
  return res;
}

async function apiJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  const res = await apiFetch(path, { ...options, headers });
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

// ---- Auth ----
export function register(email: string, password: string): Promise<AuthResponse> {
  return apiJson('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) });
}
export function login(email: string, password: string): Promise<AuthResponse> {
  return apiJson('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

// ---- Fichiers (authentifié) ----
export async function uploadFile(
  file: File,
  expiryDays: number,
  password?: string,
): Promise<FileView> {
  const form = new FormData();
  form.append('file', file);
  form.append('expiryDays', String(expiryDays));
  if (password) form.append('password', password);
  const res = await apiFetch('/files', { method: 'POST', body: form });
  return res.json();
}
export function listFiles(includeExpired: boolean): Promise<FileView[]> {
  return apiJson(`/files?includeExpired=${includeExpired}`);
}
export function deleteFile(id: string): Promise<void> {
  return apiJson(`/files/${id}`, { method: 'DELETE' });
}

// ---- Téléchargement (public) ----
export function getDownloadInfo(token: string): Promise<PublicFileInfo> {
  return apiJson(`/download/${encodeURIComponent(token)}/info`);
}
export async function downloadFile(token: string, password?: string): Promise<Blob> {
  const res = await apiFetch(`/download/${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return res.blob();
}
