// Client-only: remember which libraries this device has opened, so the home page can offer "Open my library".

export type Remembered = { id: string; name: string; path: string };

const KEY = "my-libraries";

export function getRemembered(): Remembered[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Remembered[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function remember(lib: Remembered): void {
  try {
    const rest = getRemembered().filter((l) => l.id !== lib.id);
    window.localStorage.setItem(KEY, JSON.stringify([lib, ...rest].slice(0, 10)));
  } catch {
    /* storage can be blocked (private browsing); that's fine */
  }
}

export function forget(id: string): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(getRemembered().filter((l) => l.id !== id)));
  } catch {
    /* ignore */
  }
}
