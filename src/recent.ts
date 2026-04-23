const KEY = "surgekit.recentFiles";
const MAX = 8;

export function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function pushRecent(path: string): string[] {
  const existing = loadRecent().filter((p) => p !== path);
  const next = [path, ...existing].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function dropRecent(path: string): string[] {
  const next = loadRecent().filter((p) => p !== path);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function basename(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}
