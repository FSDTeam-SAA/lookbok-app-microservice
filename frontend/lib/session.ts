// "Once per browser session" helpers for visit / view counting.
const memory = new Set<string>();

/** Returns true the first time it is called for `key` in this browser session. */
export function firstTimeThisSession(key: string): boolean {
  const k = `lb:${key}`;
  try {
    if (sessionStorage.getItem(k)) return false;
    sessionStorage.setItem(k, "1");
    return true;
  } catch {
    if (memory.has(k)) return false;
    memory.add(k);
    return true;
  }
}
