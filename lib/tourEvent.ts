// Tab-local sample telemetry only. No expressions or device identifiers.
const key = "walkthrough.event";
export function tourEvent(skill?: number, resolved = false) {
  try {
    if (skill !== undefined) {
      if (skill < 0) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify({ skill, resolved }));
    }
    return JSON.parse(sessionStorage.getItem(key) || "null") as {
      skill: number;
      resolved: boolean;
    } | null;
  } catch {
    return null;
  }
}
