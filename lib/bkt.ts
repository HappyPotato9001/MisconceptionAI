export function update(p: number, ok: boolean) {
  const known = p * (ok ? 0.9 : 0.1),
    unknown = (1 - p) * (ok ? 0.2 : 0.8);
  const posterior = known / (known + unknown);
  return posterior + 0.12 * (1 - posterior);
}
export const tier = (p: number) =>
  p < 0.45 ? "scaffolded" : p < 0.8 ? "standard" : "challenge";
export const level = (p: number) => (p >= 0.85 ? "mastered" : tier(p));
