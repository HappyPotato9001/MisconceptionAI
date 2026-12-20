import { clean } from "./math";
import { errorPatterns } from "./error-patterns";

// Small supervised nearest-centroid model. Synthetic training pairs only.
// Left and right are the student's adjacent lines, never a suggested repair.
type Pair = [number, string, string];
const training: Pair[] = [];
for (let i = 2; i <= 9; i++) {
  const b = i + 1,
    r = 3 * i + 7;
  training.push(
    [0, i + "(x+" + b + ")=" + r, i + "x+" + b + "=" + r],
    [0, i + "(x-" + b + ")", i + "x-" + b],
    [0, i + "(" + b + "+x)", i * b + "+x"],
    [1, "1/" + i + "+1/" + b, "2/" + (i + b)],
    [1, "2/" + b + "+3/" + r, "5/" + (b + r)],
    [2, b + "-(-" + i + ")", b + "-" + i],
    [2, r + "-(-" + b + ")+" + i, r + "-" + b + "+" + i],
    [2, "-(-" + i + ")", "-" + i],
    [3, i + "+" + b + "*3", "(" + (i + b) + ")*3"],
    [3, i + "+" + b + "*2", String((i + b) * 2)],
    [3, r + "-" + i + "*2", r - i + "*2"],
    [4, "x+" + i + "=" + r, "x=" + r],
    [4, i + "x-" + b + "=" + r, i + "x=" + r],
    [4, i + "x=" + r, "x=" + r],
    [16, i + "+" + b, String(i + b + 1)],
    [16, r + "-" + i, String(r - i - 1)],
    [16, i + "*" + b, String(i * b + 2)],
  );
}
export const trainingSize = training.length;
type Vector = Map<string, number>;
function add(v: Vector, key: string, value = 1) {
  v.set(key, (v.get(key) ?? 0) + value);
}
function normalize(v: Vector) {
  const length = Math.hypot(...v.values()) || 1;
  v.forEach((value, key) => v.set(key, value / length));
  return v;
}
function features(before: string, after: string) {
  const v: Vector = new Map();
  const lines = [before, after].map((raw) =>
    clean(raw).replace(/\(\((\d+)\)\/\((\d+)\)\)/g, "$1/$2"),
  );
  const numbers: string[] = lines[0].match(/\d+/g) ?? [];
  lines.forEach((line, side) => {
    const shape = "^" + line.replace(/\d+/g, "#") + "$";
    for (let width = 2; width <= 4; width++)
      for (let i = 0; i <= shape.length - width; i++)
        add(v, side + ":" + shape.slice(i, i + width), side ? 0.65 : 1);
  });
  for (const n of lines[1].match(/\d+/g) ?? [])
    add(v, "reuse:" + numbers.indexOf(n), 0.7);
  return normalize(v);
}
function fit(rows: Pair[]) {
  const model = new Map<number, Vector>();
  for (const [label, before, after] of rows) {
    const centroid = model.get(label) ?? new Map<string, number>();
    features(before, after).forEach((v, k) => add(centroid, k, v));
    model.set(label, centroid);
  }
  model.forEach(normalize);
  return model;
}
const model = fit(training);
export function classify(before: string, after: string) {
  const evidence = errorPatterns(before, after);
  if (evidence.length === 1)
    return {
      skill: evidence[0],
      match: { uncertain: false, similarity: 0, source: "operation" as const },
    };
  const input = features(before, after);
  const scores = Array.from(model, ([skill, vector]) => {
    let similarity = 0;
    input.forEach((v, k) => (similarity += v * (vector.get(k) ?? 0)));
    return { skill, similarity };
  }).sort((a, b) => b.similarity - a.similarity);
  const [best, second] = scores;
  // Do not ask about adding denominators unless the line contains two fractions.
  const incompatible = best.skill === 1 && !before.includes("+");
  const uncertain =
    evidence.length > 1 ||
    incompatible ||
    // An unexplained change to both sides needs a question about the operation.
    // Surface resemblance alone is weak evidence for an equation diagnosis.
    before.includes("=") ||
    after.includes("=") ||
    best.similarity < 0.48 ||
    best.similarity - second.similarity < 0.1;
  return {
    skill: uncertain ? 16 : best.skill,
    match: {
      uncertain,
      similarity: Math.round(100 * best.similarity),
      source: "similarity" as const,
    },
  };
}
