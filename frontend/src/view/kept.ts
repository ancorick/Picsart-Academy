// What this browser keeps for the map, where it may keep anything.
export function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // (the storage is shut to us)
  }
}
/** null: nothing is kept any more. */
export function store(key: string, value: object | null): void {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // not kept: there till the page is shut
  }
}
