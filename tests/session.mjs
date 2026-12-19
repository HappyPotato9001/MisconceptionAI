import { chromium } from "playwright";
import { problem } from "../lib/math.ts";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const base = process.argv[2] || "http://localhost:3243";
  let expected;
  page.on("response", async (res) => {
    if (!res.url().endsWith("/api/practice/generate")) return;
    const { n } = await res.json();
    const { skill, p } = res.request().postDataJSON();
    expected = problem(skill, p, n)[1];
  });
  const exact = (name) => page.getByRole("button", { name, exact: true });
  async function complete() {
    const input = page.getByLabel("Your answer");
    await input.waitFor();
    assert.ok(Number.isFinite(expected));
    await input.fill(String(expected));
    expected = undefined;
    await input.press("Enter");
  }
  await page.goto(base + "/practice");
  await complete();
  await exact("Next problem").click();
  await complete();
  await page.getByText("Skill mastered!").waitFor();
  await exact("Next weak skill").click();
  for (let i = 0; i < 5; i++) {
    await complete();
    if (i < 4) {
      await exact("Next problem").waitFor();
      await exact("Auto-target weakest skill").click();
    }
  }
  await page.getByText("Five problems complete!").waitFor();
  await page.reload();
  await page.getByText("Recent sessions").waitFor();
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.practiceSessions).length),
    2,
  );
  console.log("Mastery threshold, five completions and session persistence OK");
} finally {
  await browser.close();
}
