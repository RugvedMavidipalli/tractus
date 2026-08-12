export interface PersistedEnvelope<T> { version: number; savedAt: number; value: T }

export function saveLocal<T>(key: string, value: T, version = 1): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const envelope: PersistedEnvelope<T> = { version, savedAt: Date.now(), value };
    window.localStorage.setItem(key, JSON.stringify(envelope));
    return true;
  } catch { return false; }
}

export function loadLocal<T>(key: string, version = 1, validate?: (value: unknown) => value is T): T | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return undefined;
    const envelope = JSON.parse(raw) as Partial<PersistedEnvelope<unknown>>;
    if (envelope.version !== version || !('value' in envelope)) return undefined;
    if (validate && !validate(envelope.value)) return undefined;
    return envelope.value as T;
  } catch { return undefined; }
}

export function removeLocal(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try { window.localStorage.removeItem(key); return true; } catch { return false; }
}
