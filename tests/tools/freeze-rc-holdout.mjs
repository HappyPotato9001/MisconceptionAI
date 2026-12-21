import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

// Synthetic transitions with an explicit operation used to assign each label.
// The constructed examples measure visible mistakes, not learner intent.
const families = [
  (a, b, c, i) =>
    i % 2
      ? [`-${a}(${b}+t)=${c}`, `-${a * b}+t=${c}`]
      : [`(3t-${b})*${a}`, `3t-${a * b}`],
  (a, b, c, i) =>
    i % 2
      ? [`\\frac{7}{${a}}+\\frac{4}{${b}}=${c}`, `11/(${a}+${b})=${c}`]
      : [`11/${a}+3/${b}-${c}`, `14/${a + b}-${c}`],
  (a, b, c, i) =>
    i % 2
      ? [`z=${c}-(-${a})`, `z=${c - a}`]
      : [`${c}+(-${a})(-${b})`, String(c - a * b)],
  (a, b, c, i) =>
    i % 2
      ? [`${c}-${a}^2`, `(${c}-${a})^2`]
      : [`${c}/${a}-${b}`, `${c}/(${a}-${b})`],
  (a, b, c, i) =>
    i % 2 ? [`${c}=${a}q+${b}`, `${c}=${a}q`] : [`q/${a}=${b}`, `q=${b}`],
  (a, b, c, i) =>
    i % 2
      ? [`${a}r-${b}s-${c}`, `(${a}-${b})rs-${c}`]
      : [`${c}+${b}t-${a}`, `${c + b}t-${a}`],
  (a, b, c, i) =>
    i % 2
      ? [`(w^2)(w^${a})-${c}`, `w^${2 * a}-${c}`]
      : [`${b}^2×${b}^3`, `${b}^6`],
  (a, b, c, i) =>
    i % 2
      ? [`(5/${a}) ÷ (2/${b})`, `10/${a * b}`]
      : [`${c}-${a}/(3/${b})`, `${c}-${3 * a}/${b}`],
  (a, b, c, i) =>
    i % 2
      ? [`${c}.321+${a}.5`, `${c + a}.326`]
      : [`z=${c}.731-${b}.2`, `z=${c - b}.729`],
  (a, b, c, i) =>
    i % 2
      ? [`${a}.5% of ${c}`, `${a}.5 * ${c}`]
      : [`${b}% × ${c}`, `${b}×${c}`],
  (a, b, c, i) =>
    i % 2
      ? [`(3w-${a})^2-${c}`, `9w^2+${a * a}-${c}`]
      : [`(w+${b})(w+${b})`, `w^2+${b * b}`],
  (a, b, c, i) =>
    i % 2
      ? [`(7/${a})*(3/${b})`, `10/${a * b}`]
      : [`${c}+(8/${b})(5/${a})`, `${c}+40/${a + b}`],
  (a, b, c, i) =>
    i % 2
      ? [`|${a}-${c}|=${b}`, `${a - c}=${b}`]
      : [`${b}-|-${a}|`, `${b}+${a}`],
  (a, b, c, i) =>
    i % 2
      ? [`mean(${a}, ${b}, ${c}, 12)`, `(${a}+${b}+${c}+12)/5`]
      : [`average(${a}, ${b}, ${c})`, `${a}+${b}+${c}`],
  (a, b, c, i) =>
    i % 2
      ? [`${a}:${b}=${a + 13}:v`, `v=${b + 13}`]
      : [`${b}/${a}=${b + 11}/v`, `v=${a + 11}`],
  (a, b, c, i) =>
    i % 2
      ? [`perimeter of a ${a} by ${b} rectangle`, String(a * b)]
      : [`area of a ${a} by ${b} rectangle`, String(2 * (a + b))],
  (a, b, c, i) =>
    i % 2
      ? [`z=${c}+${a}`, `z=${c + a + 3}`]
      : [`${a}*${b}`, String(a * b - 11)],
];
const seed = 0x61fa7adc;
let state = seed;
function sample(low, high) {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return low + Math.floor((state / 2 ** 32) * (high - low + 1));
}
const rows = families.flatMap((family, category) =>
  Array.from({ length: 10 }, (_, i) => {
    const [before, after] = family(
      sample(101, 180) + i * 100,
      sample(7, 79),
      sample(1901, 2950),
      i,
    );
    return { id: `F${category + 1}-${i + 1}`, category, before, after };
  }),
);
assert.equal(
  new Set(rows.map(({ before, after }) => JSON.stringify([before, after])))
    .size,
  170,
);
const directory = new URL("../fixtures/", import.meta.url);
mkdirSync(directory, { recursive: true });
const bytes = JSON.stringify(rows, null, 2) + "\n";
writeFileSync(new URL("rc-fixes-holdout.json", directory), bytes, {
  flag: "wx",
});
writeFileSync(
  new URL("rc-fixes-holdout-manifest.json", directory),
  JSON.stringify(
    {
      seed,
      cases: rows.length,
      frozenAt: new Date().toISOString(),
      sha256: createHash("sha256").update(bytes).digest("hex"),
    },
    null,
    2,
  ) + "\n",
  { flag: "wx" },
);
