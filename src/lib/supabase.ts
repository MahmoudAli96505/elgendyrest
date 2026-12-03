import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey);

const FUNCTIONS_BASE = `${url.replace(/\/$/, '')}/functions/v1`;

export async function callEdgeFunction<T>(name: string, body?: unknown, adminToken?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const res = await fetch(`${FUNCTIONS_BASE}/${name}`, {
    method: 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.name = `HTTP_${res.status}`;
    throw err;
  }
  return data as T;
}

export async function adminFetch<T>(path: string, options: { method?: string; body?: unknown; token: string } ): Promise<T> {
  const res = await fetch(`${FUNCTIONS_BASE}/admin-api${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${options.token}`,
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.name = `HTTP_${res.status}`;
    throw err;
  }
  return data as T;
}

export async function adminUpload(file: File, token: string): Promise<{ url: string; path: string }> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${FUNCTIONS_BASE}/admin-api/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Upload failed (${res.status})`);
  return data.data;
}
