interface CacheBox<T> {
  savedAt: number;
  value: T;
}

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    return localStorage;
  } catch {
    return null;
  }
}

export function readCache<T>(key: string, maxAgeMs: number): CacheBox<T> | null {
  const store = storage();
  if (!store) {
    return null;
  }
  try {
    const raw = store.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as CacheBox<T>;
    if (!parsed || typeof parsed.savedAt !== 'number') {
      return null;
    }
    if (Date.now() - parsed.savedAt > maxAgeMs) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function readStaleCache<T>(key: string): CacheBox<T> | null {
  return readCache<T>(key, Number.POSITIVE_INFINITY);
}

export function writeCache<T>(key: string, value: T): void {
  const store = storage();
  if (!store) {
    return;
  }
  try {
    const box: CacheBox<T> = { savedAt: Date.now(), value };
    store.setItem(key, JSON.stringify(box));
  } catch {
    // Ignore quota and privacy-mode failures. The in-memory copy still works.
  }
}

export function clearCache(key: string): void {
  try {
    storage()?.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}
