export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;
  hint?: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, extra?: { fields?: Record<string, string>; hint?: string; details?: unknown }) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.fields = extra?.fields;
    this.hint = extra?.hint;
    this.details = extra?.details;
  }
}

let accessToken: string | null = null;
let refreshing: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

type Json = Record<string, unknown> | undefined;

interface ApiOptions {
  method?: string;
  body?: Json | FormData | string;
  headers?: Record<string, string>;
  retry?: boolean;
  expectBlob?: boolean;
}

async function refreshToken(): Promise<string | null> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
      if (!res.ok) return null;
      const data = (await res.json()) as { accessToken?: string };
      accessToken = data.accessToken ?? null;
      return accessToken;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

async function parseError(res: Response): Promise<ApiClientError> {
  let payload: { error?: { code?: string; message?: string; fields?: Record<string, string>; hint?: string; details?: unknown } } = {};
  try {
    payload = await res.json();
  } catch {
    /* non-JSON error body */
  }
  const e = payload.error ?? {};
  return new ApiClientError(res.status, e.code ?? 'HTTP_ERROR', e.message ?? `Request failed (${res.status}).`, {
    fields: e.fields,
    hint: e.hint ?? (e.details as { hint?: string } | undefined)?.hint,
    details: e.details,
  });
}

/** Fetch wrapper: adds the access token, refreshes once on 401, throws ApiClientError. */
export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {}, retry = true, expectBlob = false } = options;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const init: RequestInit = {
    method,
    credentials: 'include',
    headers: {
      ...(isForm || body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isForm ? (body as FormData) : typeof body === 'string' ? body : JSON.stringify(body),
  };

  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiClientError(0, 'NETWORK', 'We could not reach the server. Check your connection and try again.');
  }

  if (res.status === 401 && retry) {
    const fresh = await refreshToken();
    if (fresh) {
      return api<T>(path, { ...options, retry: false });
    }
    window.dispatchEvent(new CustomEvent('rc:signed-out'));
    throw await parseError(res);
  }

  if (!res.ok) throw await parseError(res);
  if (expectBlob) return (await res.blob()) as unknown as T;
  if (res.status === 204) return undefined as unknown as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const apiPost = <T = unknown>(path: string, body?: Json) => api<T>(path, { method: 'POST', body });
export const apiPut = <T = unknown>(path: string, body?: Json) => api<T>(path, { method: 'PUT', body });
export const apiPatch = <T = unknown>(path: string, body?: Json) => api<T>(path, { method: 'PATCH', body });
export const apiDelete = <T = unknown>(path: string, body?: Json) => api<T>(path, { method: 'DELETE', body });

/** Triggers a browser download for an authenticated endpoint. */
export async function downloadFile(path: string, filename: string): Promise<void> {
  const blob = await api<Blob>(path, { expectBlob: true });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function tryRefresh(): Promise<boolean> {
  const token = await refreshToken();
  return Boolean(token);
}
