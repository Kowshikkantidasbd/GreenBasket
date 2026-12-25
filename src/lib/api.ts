/**
 * Shared API Fetch Helper
 *
 * Wraps `fetch` so every request automatically includes:
 * - `credentials: 'include'` for HttpOnly session cookies
 * - `X-Requested-With: GreenBasket` for CSRF origin verification
 * - `Authorization: Bearer <token>` when an in-memory JWT fallback is present
 * - JSON content-type only for string bodies (preserving FormData multipart uploads)
 * - Fast in-memory SWR cache + in-flight deduplication for public catalog GET routes
 */

const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/$/, '');

const TOKEN_STORAGE_KEY = 'gb_session_token';
const PUBLIC_CACHE_TTL_MS = 25_000;
const PUBLIC_CACHE_MAX_ENTRIES = 80;

const PUBLIC_CACHEABLE_RE =
  /^\/api\/(storefront\/summary|stores|coupons\/active|products(\/featured|\/deals|\/[^/?]+|\?.*)?)$/;

const MUTATION_INVALIDATE_RE =
  /^\/api\/(products|stores|orders|coupons|reviews|admin|manager)/;

interface CacheEntry {
  ts: number;
  data: unknown;
}

const publicGetCache = new Map<string, CacheEntry>();
const inFlightGets = new Map<string, Promise<unknown>>();

function isPublicCacheableGet(url: string, options: RequestInit): boolean {
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET') return false;
  if (url.startsWith('http')) return false;
  return PUBLIC_CACHEABLE_RE.test(url);
}

function writePublicCache(url: string, data: unknown): void {
  if (publicGetCache.size >= PUBLIC_CACHE_MAX_ENTRIES) {
    const oldest = publicGetCache.keys().next().value;
    if (oldest) publicGetCache.delete(oldest);
  }
  publicGetCache.set(url, { ts: Date.now(), data });
}

export function peekApiCache<T>(url: string): T | null {
  const hit = publicGetCache.get(url);
  if (!hit) return null;
  if (Date.now() - hit.ts > PUBLIC_CACHE_TTL_MS * 4) {
    publicGetCache.delete(url);
    return null;
  }
  return hit.data as T;
}

export function invalidateApiCache(prefix?: string): void {
  if (!prefix) {
    publicGetCache.clear();
    return;
  }
  for (const key of Array.from(publicGetCache.keys())) {
    if (key.startsWith(prefix)) publicGetCache.delete(key);
  }
}

export function prefetchApi(url: string): void {
  if (typeof window === 'undefined') return;
  if (!PUBLIC_CACHEABLE_RE.test(url)) return;
  const hit = publicGetCache.get(url);
  if (hit && Date.now() - hit.ts < PUBLIC_CACHE_TTL_MS) return;
  if (inFlightGets.has(url)) return;
  void apiFetch(url).catch(() => {});
}

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

let inMemoryToken: string | null = readStoredToken();

export function setInMemoryToken(token: string | null): void {
  inMemoryToken = token;
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getInMemoryToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function resolveApiUrl(url: string): string {
  return url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
}

export function buildApiHeaders(options: RequestInit = {}): Headers {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'GreenBasket');
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  return headers;
}

async function executeFetch<T>(targetUrl: string, options: RequestInit = {}): Promise<T> {
  const headers = buildApiHeaders(options);

  const res = await fetch(targetUrl, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const msg =
      typeof data.message === 'string' && data.message
        ? data.message
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return data as T;
}

function isTransientFetchError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status === 502 || err.status === 503 || err.status === 504;
  }
  return err instanceof TypeError;
}

async function performFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const targetUrl = resolveApiUrl(url);

  try {
    return await executeFetch<T>(targetUrl, options);
  } catch (err) {
    if (method !== 'GET' || options.signal?.aborted || !isTransientFetchError(err)) {
      throw err;
    }

    // Retry transient cold-start / mobile network errors once on the primary URL
    await new Promise((r) => setTimeout(r, 350));
    try {
      return await executeFetch<T>(targetUrl, options);
    } catch (retryErr) {
      // For public GET endpoints when cross-origin API fails on network, fall back to same-origin rewrite (/api/*)
      if (
        isPublicCacheableGet(url, options) &&
        API_BASE_URL &&
        targetUrl !== url &&
        retryErr instanceof TypeError
      ) {
        return executeFetch<T>(url, options);
      }
      throw retryErr;
    }
  }
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const canCache = isPublicCacheableGet(url, options) && !options.signal;

  if (canCache) {
    const hit = publicGetCache.get(url);
    if (hit && Date.now() - hit.ts < PUBLIC_CACHE_TTL_MS) {
      return hit.data as T;
    }
    const existing = inFlightGets.get(url);
    if (existing) {
      return existing as Promise<T>;
    }
    const req = performFetch<T>(url, options)
      .then((data) => {
        writePublicCache(url, data);
        return data;
      })
      .finally(() => {
        inFlightGets.delete(url);
      });
    inFlightGets.set(url, req);
    return req;
  }

  const result = await performFetch<T>(url, options);

  if (method !== 'GET' && !url.startsWith('http') && MUTATION_INVALIDATE_RE.test(url)) {
    invalidateApiCache();
  }

  return result;
}
