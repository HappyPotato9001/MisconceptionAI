import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { classify } from "../lib/classifier";
import { DemoProvider } from "../lib/provider";
import { clean } from "../lib/math";
import { skills } from "../lib/taxonomy";

// Authored after the rules were frozen. Labels describe the visible operation.
// Kept out of the application, training templates, and selection of thresholds.
const cases: [number, string, string][] = [
  [0, "18(2+z)", "36+z"],
  [0, "(3q-8)*19", "57q-8"],
  [1, "9/22+4/17", "13/39"],
  [1, "2/23+7/31", "9/54"],
  [2, "68-(-29)+11", "68-29+11"],
  [2, "-(-42)", "-42"],
  [3, "75-36/4", "(75-36)/4"],
  [3, "21+2^4", "23^4"],
  [4, "17p+41=126", "17p=126"],
  [4, "56=7z", "56=z"],
  [5, "81+12z", "93z"],
  [5, "16q-29", "-13q"],
  [6, "t^11*t^2", "t^22"],
  [6, "2^8*2^5", "2^40"],
  [7, "35/(4/13)", "35*(4/13)"],
  [7, "9/(7/15)", "9*7/15"],
  [8, "42.61+0.4", "42.65"],
  [8, "7.346-0.21", "7.325"],
  [9, "42% of 80", "42*80"],
  [9, "4.5% of 30", "4.5*30"],
  [10, "(z+19)^2", "z^2+361"],
  [10, "(q-12)^2", "q^2+144"],
  [11, "4/19*5/23", "20/42"],
  [11, "7/22*8/31", "56/53"],
  [12, "|-31|-4", "-31-4"],
  [12, "6+|-27|", "6-27"],
  [13, "mean(4,7,8,21)", "(4+7+8+21)/3"],
  [13, "mean(19,23,30)", "(19+23+30)/2"],
  [14, "7:5=21:t", "t=11"],
  [14, "9:17=27:r", "r=34"],
  [15, "area of a 22 by 3 rectangle", "2*(22+3)"],
  [15, "area of a 5 by 24 rectangle", "58"],
  [16, "37+48", "84"],
  [16, "32*12", "385"],
];
const key = (a: string, b: string) => JSON.stringify([clean(a), clean(b)]);
const old = ["classifier-cases.json", "varied-classifier.json"].flatMap(
  (name) => {
    const raw = JSON.parse(
      readFileSync(new URL("../output/audit/" + name, import.meta.url), "utf8"),
    );
    return (Array.isArray(raw) ? raw : raw.rows).map(
      (row: { before: string; after: string }) => key(row.before, row.after),
    );
  },
);
const used = new Set(old);
const provider = new DemoProvider();
const rows = [];
for (const [label, before, after] of cases) {
  assert.ok(!used.has(key(before, after)), "Existing ordered pair");
  used.add(key(before, after));
  const result = classify(before, after);
  let pipeline: number | string;
  try {
    pipeline = (await provider.inspect([before, after])).index;
  } catch {
    pipeline = "unsupported";
  }
  rows.push({
    label,
    before,
    after,
    prediction: result.match.uncertain ? "defer" : result.skill,
    pipeline,
  });
}
const labels = skills.map((_, i) => i);
const matrix = labels.map((label) =>
  [...labels, "defer"].map(
    (guess) =>
      rows.filter((r) => r.label === label && r.prediction === guess).length,
  ),
);
const perClass = labels.map((label) => {
  const correct = matrix[label][label],
    predicted = matrix.reduce((n, row) => n + row[label], 0);
  return {
    label,
    precision: predicted ? correct / predicted : 0,
    recall: correct / 2,
    f1: (2 * correct) / (2 + predicted),
  };
});
const macro = Object.fromEntries(
  (["precision", "recall", "f1"] as const).map((key) => [
    key,
    perClass.reduce((n, r) => n + r[key], 0) / labels.length,
  ]),
);
const correct = rows.filter((r) => r.label === r.prediction).length;
const deferred = rows.filter((r) => r.prediction === "defer").length;
console.log(
  JSON.stringify(
    {
      correct,
      total: rows.length,
      deferred,
      accuracy: correct / rows.length,
      answeredAccuracy: correct / (rows.length - deferred),
      macro,
      pipelineFlagged: rows.filter((r) => r.pipeline === 1).length,
      matrix,
      rows,
    },
    null,
    2,
  ),
);
