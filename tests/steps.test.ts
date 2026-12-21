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

test("RC-01 an equation retains its solution set through numeric reductions", async () => {
  for (const work of [
    ["x+167=x", "167=0", "1=0"],
    ["3(y+2)=3y+6", "6=6", "0=0"],
    ["3(x-2)=21", "x-2=7", "x=9"],
  ])
    assert.equal((await tutor.inspect(work)).index, -1);
  for (const work of [
    ["x+167=x", "0=0"],
    ["3(y+2)=3y+6", "1=0"],
    ["3(x-2)=21", "0=0"],
    ["3(x-2)=21", "x=8"],
  ])
    assert.equal((await tutor.inspect(work)).index, 1);
  assert.equal((await tutor.inspect(["167=0"])).index, 0);
  await assert.rejects(tutor.inspect(["x+167=x", "167/0=0"]), /line 2/);
  assert.equal(await tutor.verify(["x+167=x", "0=0"], "167=0"), true);
  assert.equal(await tutor.verify(["2(y+3)=2y+6", "1=0"], "0=0"), true);
});

test("RC-02 repairs must advance the last valid line", async () => {
  const work = ["x+27=41", "x=41"];
  for (const fix of [
    "(-(-x))+27=41",
    "(x+27)*2/2=41",
    "2x+54=82",
    "x+28=42",
    "41=x+27",
    "x+27+3-3=41",
  ])
    assert.equal(await tutor.verify(work, fix), false, fix);
  for (const fix of ["x=14", "x+27-27=41-27"])
    assert.equal(await tutor.verify(work, fix), true, fix);
  assert.equal(await tutor.verify(["4(y+7)=48", "4y+7=48"], "4y+28=48"), true);
  assert.equal(await tutor.verify(["7x=21", "x=14"], "7x/7=21/7"), true);
  assert.equal(await tutor.verify(["17+29*3", "46*3"], "-(-(17+29*3))"), false);
  assert.equal(await tutor.verify(["17+29*3", "46*3"], "(17+29*3)*2/2"), false);
});
