import test from "node:test";
import assert from "node:assert/strict";
import { DemoProvider } from "../lib/provider";
const tutor = new DemoProvider();
test("arithmetic continuations and complete equalities keep their context", async () => {
  for (const steps of [
    ["1/2+1/3", "=3/6+2/6", "=5/6"],
    ["2+3", "2+3=5", "=5"],
    [".5+.25", "=.75"],
    ["2+3=5", "5=5"],
  ])
    assert.equal((await tutor.inspect(steps)).index, -1);
  for (const step of ["=6", "4=4", "1+2=5", "2+3=6"])
    assert.equal((await tutor.inspect(["2+3", step])).index, 1);
  assert.equal(await tutor.verify(["1/2+1/3", "=2/5"], "=3/6+2/6"), true);
  assert.equal(await tutor.verify(["2+3", "=6"], "4=4"), false);
  assert.equal(await tutor.verify(["2+3=6"], "2+3=5"), true);
  assert.equal(await tutor.verify(["2+3=6"], "2+3=y"), false);
});
test("one variable is preserved through diagnosis and repair", async () => {
  const lines = ["3(y+2)=24", "3y+2=24"];
  const result = await tutor.inspect([...lines, "?"]);
  assert.equal(result.index, 1);
  assert.equal(result.skill, 0);
  assert.ok(await tutor.verify(lines, "3y+6=24"));
  assert.ok(!(await tutor.verify(lines, "3x+6=24")));
  await assert.rejects(tutor.inspect(["2m=10", "2n=10"]), /line 2/);
  await assert.rejects(tutor.inspect(["1 2"]), /line 1/);
});
