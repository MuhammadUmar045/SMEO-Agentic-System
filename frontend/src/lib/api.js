const DEFAULT_BASE_URL = 'http://localhost:8000';

export const API_BASE_URL = (import.meta?.env?.VITE_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');

const TIMEOUT_MS = 15_000;

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('access_token');

  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json');
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res;
  try {
    res = await fetch(url, { ...options, headers, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeout = new Error('Request timed out. Please try again.');
      timeout.status = 408;
      throw timeout;
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    try {
      data = await res.text();
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const message = typeof data === 'object' && data && data.detail ? data.detail : `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function apiGet(path, options) {
  return apiFetch(path, { ...(options || {}), method: 'GET' });
}

export function apiPost(path, body, options) {
  return apiFetch(path, {
    ...(options || {}),
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function apiPatch(path, body, options) {
  return apiFetch(path, {
    ...(options || {}),
    method: 'PATCH',
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function apiDelete(path, options) {
  return apiFetch(path, { ...(options || {}), method: 'DELETE' });
}
