import test from "node:test";
import assert from "node:assert/strict";
import { comparison } from "../lib/comparison";
test("matched pairs have identical endpoints but different errors and safe prompts", async () => {
  const { cases, matched } = await comparison();
  assert.equal(new Set(cases.map(([a]) => a.work[0])).size, 24);
  for (const [a, b] of cases) {
    for (const k of [0, 2]) assert.equal(a.work[k], b.work[k]);
    assert.notEqual(a.index, b.index);
    assert.notEqual(a.skill, b.skill);
    assert.ok(a.question && b.question && a.question !== b.question);
  }
  assert.equal(matched, 48);
});
