import { strict as assert } from "node:assert";
import test from "node:test";
import { equivalent } from "../lib/math";
import { numeric, previewMath } from "../lib/expression";
import { DemoProvider } from "../lib/provider";

test("M-01 and M-02 reject unsupported nonlinear and undefined steps", async () => {
  const tutor = new DemoProvider();
  for (const line of [
    "x*(x-1)*(x-2)*(x+3)+x",
    "11/(1/0)",
    "0*(1/0)",
    "1/(x-1)",
    "0^0",
  ])
    await assert.rejects(tutor.inspect([line]), /line 1/);
  for (const line of ["11/(1/0)", "1/√(-3)", "0^-1"])
    assert.throws(() => numeric(line));
});

test("M-03 and M-04 use exact constants and affine roots", () => {
  assert.ok(equivalent("x/2+x=33", "3x=66"));
  assert.ok(equivalent("\\frac{x}{\\frac{2}{3}}=3", "x=2"));
  assert.ok(equivalent("2(x-3)=11", "x=17/2"));
  assert.equal(equivalent("9007199254740992", "9007199254740993"), false);
  assert.equal(equivalent("0", "0.000000001"), false);
  assert.ok(equivalent("0.1+0.2", "3/10"));
});

test("M-05 and U-01 share the grader's expression grouping in the preview", () => {
  for (const [source, display, value] of [
    ["3^2/4", "\\frac{3^{2}}{4}", 2.25],
    ["3/2^2", "\\frac{3}{2^{2}}", 0.75],
    ["1.5/2", "\\frac{1.5}{2}", 0.75],
    ["-2^2", "-2^{2}", -4],
    ["(-2)^2", "\\left(-2\\right)^{2}", 4],
    ["2^3^2", "2^{3^{2}}", 512],
  ] as const) {
    assert.equal(previewMath(source), display);
    assert.equal(numeric(source), value);
  }
  for (const input of ["≤3", "±2", "2≠3"]) {
    assert.equal(previewMath(input), null);
    assert.throws(() => numeric(input));
  }
});

test("M-06 rejects restatements while accepting mathematically valid progress", async () => {
  const tutor = new DemoProvider();
  assert.equal(await tutor.verify(["5+3=9"], "5+3=5+3"), false);
  assert.equal(await tutor.verify(["7x+4=25", "7x=25"], "7x+4=25+0"), false);
  assert.equal(await tutor.verify(["7x+4=25", "7x=25"], "7.0x+4=25+(3-3)"), false);
  assert.equal(await tutor.verify(["7x+4=25", "7x=25"], "x=3"), true);
  assert.equal(await tutor.verify(["4(y+7)=48", "4y+7=48"], "y+7=12"), true);
  assert.equal(await tutor.verify(["5+3=9"], "5+3=8"), true);
  assert.equal(await tutor.verify(["5+3", "8"], "4+4"), false);
});
