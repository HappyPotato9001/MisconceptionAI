import test from "node:test";
import assert from "node:assert/strict";
import { samples, skills } from "../lib/taxonomy";
import { DemoProvider, guard } from "../lib/provider";
import { update, tier } from "../lib/bkt";
import { problem } from "../lib/math";
const provider = new DemoProvider();
samples.forEach(([name, topic, ...work], i) =>
  test(name, async () => {
    const r = await provider.inspect(work);
    assert.equal(r.index, 1);
    assert.equal(r.skill, i);
    assert.equal(await provider.verify(work.slice(0, 2), work[1]), false);
    assert.equal(
      await provider.verify(
        work.slice(0, 2),
        ["2x+6=14", "3/6+2/6", "7+4+2"][i],
      ),
      true,
    );
  }),
);
test("earlier valid lines", async () => {
  assert.equal(
    (await provider.inspect(["2x+6=14", "2x=8", "x=3", "x=7"])).index,
    2,
  );
  assert.equal((await provider.inspect(["2x+6=14", "2x=8"])).index, -1);
});
test("mastery and feedback", () => {
  assert.ok(update(0.5, true) > 0.5 && update(0.5, false) < 0.5);
  assert.equal(tier(0.85), "challenge");
  skills.forEach((_, i) => {
    const g = guard(i);
    assert.equal(g.hints.length, 3);
    assert.doesNotMatch(JSON.stringify(g), /[0-9=]/);
    for (const p of [0.1, 0.5, 0.9])
      for (let n = 0; n < 20; n++)
        assert.ok(Number.isFinite(problem(i, p, n)[1]));
  });
});
