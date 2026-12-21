const memory = new Map<string, string>();
export function read(key: string) {
  try {
    return localStorage.getItem(key) ?? memory.get(key);
  } catch {
    return memory.get(key);
  }
}
export function save(key: string, value: string) {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export const progressKey = (scope: string, key: string) =>
  scope === "demo" ? key : "classroom/" + scope + "/" + key;

export function readDraft(key: string): unknown {
  try {
    const record = JSON.parse(sessionStorage.getItem(key) || "null");
    if (
      record &&
      Number.isFinite(record.time) &&
      Date.now() - record.time < 2 * 60 * 60 * 1000
    )
      return record.value;
    sessionStorage.removeItem(key);
  } catch {}
  return null;
}
export function saveDraft(key: string, value: unknown) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else
      sessionStorage.setItem(key, JSON.stringify({ value, time: Date.now() }));
    return true;
  } catch {
    return false;
  }
}
