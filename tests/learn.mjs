import { chromium } from "playwright";
import assert from "node:assert/strict";
import { lessons, makeActivity } from "../lib/lessons.ts";
const base = process.argv[2] || "http://localhost:3283";
const b = await chromium.launch();
try {
  const p = await b.newPage({
    viewport: { width: 375, height: 812 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(9000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (s) => p.getByRole("button", { name: s, exact: true }).click();
  const checkSize = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const board = p.locator(".labVisual");
  const tap = async (...ids) => {
    for (const i of ids) await board.locator("button").nth(i).click();
  };
  async function solve(skill, r) {
    const t = makeActivity(skill, r);
    const { a, b, initial } = t;
    assert.ok(!t.check(initial));
    const adjust = async (x, y) => {
      for (const [i, num] of [x, y].entries()) {
        const count = num - initial.values[i];
        for (let j = 0; j < Math.abs(count); j++)
          await tap(i * 2 + Number(count > 0));
      }
    };
    switch (skill) {
      case 0:
        for (let j = 1; j < a; j++) await tap(2 * j + 1);
        break;
      case 1:
        await adjust(b, a);
        break;
      case 4:
        await adjust(a - b, a - b);
        break;
      case 2:
        await tap(Number(a < 0));
        break;
      case 3:
        await tap(Number(r === 0));
        break;
      case 16:
        await tap(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
        break;
      case 5:
        await tap(
          ...[
            [0, 2, 5],
            [0, 4, 5],
            [1, 3, 5],
          ][r],
        );
        break;
      case 6:
      case 15:
      case 24:
        await adjust(a, b);
        break;
      case 14:
        await adjust(2 * a, 2 * b);
        break;
      case 13: {
        const arr = [...initial.values];
        while (Math.max(...arr) > Math.min(...arr)) {
          const high = arr.indexOf(Math.max(...arr)),
            low = arr.indexOf(Math.min(...arr));
          await tap(high, low);
          arr[high]--;
          arr[low]++;
        }
        break;
      }
    }
    await click("Check my model");
    await click(t.distractor[0]);
    assert.equal(await p.locator(".boardTip").innerText(), t.rethink[0]);
    await click(t.reason[0]);
    await p.locator(".boardWin").waitFor();
  }
  await p.goto(base + "/learn", { waitUntil: "networkidle" });
  await click("Check my model");
  await p.locator(".boardTip").waitFor();
  await click("Reset board");
  for (const [skill, name] of lessons) {
    await p.selectOption("#lesson", String(skill));
    for (let r = 0; r < 3; r++) {
      if (r) await click("Another model");
      await solve(skill, r);
      await checkSize();
      assert.equal(
        await p.locator(".boardFoot a").getAttribute("href"),
        "/practice?skill=" + skill,
      );
    }
    console.log(name, "passed");
  }
  await p.reload({ waitUntil: "networkidle" });
  assert.equal(
    await p.locator(".learnProgress progress").getAttribute("value"),
    "12",
  );
  await click("Español");
  await click("Alto contraste");
  await click("Texto grande");
  for (const [skill] of lessons) {
    await p.selectOption("#lesson", String(skill));
    await checkSize();
  }
  await p.evaluate(() => localStorage.clear());
  await p.goto(base + "/?judge=1", { waitUntil: "networkidle" });
  await click("Check sample");
  await p.locator(".boardHelp>button").click();
  await solve(0, 0);
  await click("Back to my work");
  await p.locator(".revision input:focus").waitFor();
  assert.ok(
    await p
      .getByLabel("Fix Step 2")
      .evaluate((el) => document.activeElement === el),
  );
  await p.locator(".tourActions a").click();
  const input = p.getByLabel("Your answer");
  await input.fill("3");
  await p.locator(".boardHelp>button").click();
  await solve(0, 0);
  await click("Back to my work");
  await p.locator(".answer input:focus").waitFor();
  assert.equal(await input.inputValue(), "3");
  assert.ok(await input.evaluate((el) => document.activeElement === el));
  assert.equal(await p.evaluate(() => localStorage.getItem("lesson-0")), null);
  assert.deepEqual(errors, []);
  console.log(
    "36 models, local progress, Spanish accessibility controls and both inline return paths passed",
  );
} finally {
  await b.close();
}
