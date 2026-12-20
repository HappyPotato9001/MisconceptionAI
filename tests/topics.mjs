import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.argv[2] || "http://localhost:3247";
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  p.setDefaultTimeout(10000);
  await p.goto(base + "/practice");
  const topic = p.locator(".topicbar select").first(),
    skill = p.locator(".topicbar select").last();
  await p.getByLabel("Your answer").waitFor();
  assert.equal(await skill.locator("option").count(), 48);
  assert.equal(await topic.locator("option").count(), 15);
  for (let i = 6; i < 14; i++) {
    await topic.selectOption(String(i));
    await p.getByLabel("Your answer").waitFor();
    assert.equal(await skill.inputValue(), String(32 + 2 * (i - 6)));
    await p.getByText("Mix it up").click();
    await p.getByLabel("Your answer").waitFor();
    assert.equal(await skill.inputValue(), String(33 + 2 * (i - 6)));
    assert.equal(await p.locator(".equation .katex").count(), 1);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await topic.selectOption("4");
  await p.getByText("Find the missing angle in degrees").waitFor();
  assert.equal(await skill.locator("option").count(), 4);
  await p.getByText("Mix it up").click();
  await p.getByLabel("Your answer").waitFor();
  assert.notEqual(await skill.inputValue(), "26");
  await topic.selectOption("5");
  await skill.selectOption("31");
  const input = p.getByLabel("Your answer");
  await input.fill("999");
  await input.press("Enter");
  await p.getByText(/Which equally likely/).waitFor();
  await input.press("Enter");
  await p.locator(".similar").click();
  await p.getByText("Different problem").waitFor();
  await p.getByText("Español").click();
  await p.getByText(/Elige un entero/).waitFor();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.equal(await p.locator(".equation .katex").count(), 1);
  console.log(
    "48 skills, topic filtering, shuffle, bilingual probability and worked example OK",
  );
} finally {
  await b.close();
}
