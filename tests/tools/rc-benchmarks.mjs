import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (!specifier.startsWith(".") || error.code !== "ERR_MODULE_NOT_FOUND") throw error;
      return next(specifier + ".ts", context);
    }
  },
});
const root = new URL("../../", import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const audit = "output/rc-audit/";
function verify(path, expected) {
  // Git can convert LF to CRLF in a Windows checkout. The freeze uses LF.
  const bytes = readFileSync(new URL(path, root), "utf8").replace(/\r\n/g, "\n");
  const hash = createHash("sha256").update(bytes).digest("hex");
  assert.equal(hash, expected, path);
}
for (const { file, sha256 } of read(audit + "freeze-manifest.json").manifest)
  verify(audit + file, sha256);
const holdoutPath = "tests/fixtures/rc-fixes-holdout.json";
verify(holdoutPath, read("tests/fixtures/rc-fixes-holdout-manifest.json").sha256);
const holdout = read(holdoutPath);
const historical = read("output/audit/math-cases.json");
const auditMath = read(audit + "math-frozen.json");
const auditClassifier = read(audit + "classifier-frozen.json");
const pair = ({ before, after }) => [before, after].map((s) =>
  s.replace(/\s/g, "").replaceAll("−", "-").replaceAll("×", "*").replaceAll("÷", "/")).join("\n");
const seen = new Set([
  ...auditClassifier,
  ...read("output/audit/classifier-cases.json"),
  ...read("output/audit/varied-classifier.json").rows,
  ...read("output/remediation/holdout.json").rows,
].map(pair));
for (const item of holdout) {
  assert.ok(!seen.has(pair(item)), item.id + " was previously used");
  seen.add(pair(item));
}

async function load(directory) {
  const loadModule = (name) => import(new URL("lib/" + name + ".ts", directory));
  const { DemoProvider } = await loadModule("provider");
  const { MathInputError } = await loadModule("expression");
  const { classify } = await loadModule("classifier");
  const { skills } = await loadModule("taxonomy");
  return { tutor: new DemoProvider(), classify, MathInputError, labels: skills.map(([name]) => name) };
}
async function inspect(engine, work) {
  try {
    return await engine.tutor.inspect(work);
  } catch (error) {
    if (!(error instanceof engine.MathInputError)) throw error;
    return { index: "unsupported" };
  }
}
async function checkMath(engine, deck) {
  const rows = [];
  for (const { id, family, work, expected } of deck) {
    const { index } = await inspect(engine, work);
    const target = expected === "valid" ? -1 : expected === "invalid" ? "unsupported" : expected;
    rows.push({ id, family, work, expected: target, actual: index, pass: target === index });
  }
  return { total: rows.length, passed: rows.filter((row) => row.pass).length, rows };
}
function metrics(rows, key, labels) {
  const columns = [...labels.keys(), "defer", "unsupported", "opening-error", "no-error"];
  const matrix = labels.map(() => columns.map(() => 0));
  for (const row of rows) matrix[row.category][columns.indexOf(row[key])]++;
  const rate = (numerator, denominator) => denominator ? numerator / denominator : 0;
  const perCategory = labels.map((name, i) => {
    const tp = matrix[i][i];
    const support = matrix[i].reduce((a,b) => a+b, 0);
    const predicted = matrix.reduce((a,b) => a+b[i], 0);
    const precision = rate(tp, predicted);
    const recall = rate(tp, support);
    return { name, tp, support, predicted, precision, recall, f1: rate(2*precision*recall, precision+recall) };
  });
  const sum = (prop) => perCategory.reduce((n, row) => n + row[prop], 0);
  const count = (bucket) => rows.filter((row) => row[key] === bucket).length;
  return {
    total: rows.length, correct: sum("tp"), predictions: sum("predicted"), deferred: count("defer"),
    unsupported: count("unsupported"), openingError: count("opening-error"), noError: count("no-error"),
    accuracy: rate(sum("tp"), rows.length), selectiveAccuracy: rate(sum("tp"), sum("predicted")),
    deferralRate: rate(count("defer"), rows.length),
    macroPrecision: sum("precision")/labels.length, macroRecall: sum("recall")/labels.length,
    macroF1: sum("f1")/labels.length, columns: [...labels, ...columns.slice(labels.length)], matrix, perCategory,
  };
}
async function checkClassifier(engine, deck) {
  const rows = [];
  for (const item of deck) {
    const { before, after } = item;
    const direct = engine.classify(before, after);
    const pipeline = await inspect(engine, [before, after]);
    rows.push({ ...item, direct: direct.match.uncertain ? "defer" : direct.skill,
      worksheet: pipeline.index === 1 ? (pipeline.uncertain ? "defer" : pipeline.skill) :
        (pipeline.index === 0 ? "opening-error" : pipeline.index === -1 ? "no-error" : "unsupported") });
  }
  return { direct: metrics(rows,"direct",engine.labels), worksheet: metrics(rows,"worksheet",engine.labels), rows };
}
const baseline = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + "/") :
  new URL("output/rc-audit/snapshot/", root);
const results = {};
for (const [name, dir] of [["before", baseline], ["after", root]]) {
  const engine = await load(dir);
  results[name] = {
    historical: await checkMath(engine, historical),
    independentMath: await checkMath(engine, auditMath),
    classifierRegression: await checkClassifier(engine, auditClassifier),
    freshClassifier: await checkClassifier(engine, holdout),
  };
}
const out = new URL("output/rc-fixes/", root);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("benchmarks.json", out), JSON.stringify(results, null, 2) + "\n");
for (const [phase, groups] of Object.entries(results)) {
  for (const [label, result] of Object.entries(groups)) {
    if (!result.direct) {
      console.log(phase, label, `${result.passed}/${result.total}`,
        result.rows.filter((row) => !row.pass).map((row) => row.id).join(" "));
      continue;
    }
    for (const mode of ["direct","worksheet"]) {
      const { matrix, perCategory, columns, ...scores } = result[mode];
      console.log(phase, label, mode, JSON.stringify(scores));
    }
  }
}
