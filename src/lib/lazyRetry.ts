import { lazy, type ComponentType } from 'react';

const CHUNK_RELOAD_KEY = 'gb_chunk_reload_ts';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /dynamically imported module|importing a module script|loading chunk|chunkloaderror|failed to fetch/i.test(
    msg
  );
}

export function reloadOnceForChunkError(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastTs = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    const now = Date.now();
    if (now - lastTs > CHUNK_RELOAD_COOLDOWN_MS) {
      window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore storage access errors
  }
  return false;
}

/** Wraps React.lazy with automatic retry and one-time reload recovery after stale deploy chunks. */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstErr) {
      await new Promise((r) => setTimeout(r, 300));
      try {
        return await importer();
      } catch (secondErr) {
        if (isChunkLoadError(secondErr) && reloadOnceForChunkError()) {
          return new Promise<{ default: T }>(() => {});
        }
        throw secondErr ?? firstErr;
      }
    }
  });
}
