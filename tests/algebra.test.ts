import assert from "node:assert/strict";
import test from "node:test";
import { equivalent, numeric, signature } from "../lib/math";
import { DemoProvider } from "../lib/provider";

test("linear rewrites preserve the complete set of solutions", () => {
  for (const [first, rewritten] of [
    ["x/2 + x", "3x/2"],
    ["x/2+1=x/4+3", "2x+4=x+12"],
    ["(x-2)/(-3)=8", "x-2=-24"],
    ["2(x+1)/3=4/5", "10x+10=12"],
    ["x-1=2x+1", "-2=x"],
    ["0.2x+0.1x", "0.3x"],
    ["x/3+x/6=1", "x/2=1"],
    ["2(x+1)=2x+2", "x=x"],
  ])
    assert.ok(equivalent(first, rewritten), first);
  assert.equal(equivalent("x=x", "x=0"), false);
  assert.equal(equivalent("x+3", "x+3=0"), false);
});

test("worksheet checks distinguish tiny errors and large whole numbers", async () => {
  assert.ok(!equivalent("x=1", "x=1.00000000000000001"));
  assert.ok(!equivalent("2x+1", "2x+1.0000000001"));
  assert.ok(!equivalent("9007199254740993", "9007199254740992"));
  assert.ok(equivalent("0.1+0.2", "0.3"));
  const tutor = new DemoProvider();
  assert.equal((await tutor.inspect(["x+0.000000001=x"])).index, 0);
  assert.equal((await tutor.inspect(["1/3", "=0.33333333333"])).index, 1);
  assert.equal(
    (await tutor.inspect(["0.0000000001x=0.0000000002", "x=2"])).index,
    -1,
  );
});

test("nonlinear expressions and undefined intermediate results are refused", async () => {
  for (const s of [
    "x(x-1)(x-2)(x+3)", // Would agree with zero at all four former sample points.
    "x^2",
    "x*x",
    "1/x",
    "2/(x+1)",
    "x^(-1)",
    "2^x",
    "√(x)",
    "(1/0)^0",
    "1/0",
    "0^0",
    "0^(-1)",
    "2^99999999",
    "2^2^2^2^2",
    "3x==3",
    "1 2",
    "3..2",
    "1=2=3",
    "2*[3+2)",
    "x+",
    "()",
  ])
    assert.throws(() => signature(s), s);
  const tutor = new DemoProvider();
  await assert.rejects(tutor.inspect(["x+1", "x^2"]), /line 2/);
  assert.equal((await tutor.inspect(["x+1", "x+2", "x^2"])).index, 1);
});

test("LaTeX fractions and brackets work in diagnosis, repair, and practice", async () => {
  const tutor = new DemoProvider();
  const work = ["\\dfrac{y+2}{3}=4", "y+2=4"];
  assert.equal((await tutor.inspect(work)).index, 1);
  assert.ok(await tutor.verify(work, "y+2=12"));
  assert.ok(
    equivalent("\\left[\\frac{x}{2}+\\frac{1}{3}\\right]\\cdot 6", "3x+2"),
  );
  assert.ok(equivalent("\\tfrac12 x+\\frac{x}{4}", "3x/4"));
  assert.ok(equivalent("\\frac{\\frac{x}{2}+1}{3}", "x/6+1/3"));
  assert.ok(equivalent("\\sqrt{\\frac{9}{4}}x", "1.5x"));
  assert.ok(equivalent("2^{-3}", "1/8"));
  assert.equal(numeric("x=3\\pi"), 3 * Math.PI);
  assert.equal(numeric("\\sqrt{2}"), Math.sqrt(2));
  assert.equal(numeric("2^{3}+\\frac{1}{2}"), 8.5);
  assert.equal(numeric("-2²"), -4);
  assert.equal(numeric("2^3^2"), 512);
  assert.throws(() => numeric("(1/0)^0"));
});
