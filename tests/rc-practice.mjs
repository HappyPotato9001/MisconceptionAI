import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.argv[2] || "http://localhost:3000";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 820, height: 1040 },
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const answer = page.getByLabel("Your answer", { exact: true });
  const skill = page.locator(".topicbar select").last();
  const heading = () => page.locator(".mastery h2").innerText();
  const prompt = () => page.locator(".equation annotation").textContent();
  await page.goto(base + "/practice?skill=0");
  await answer.fill("101");
  const originalPrompt = await prompt();
  await skill.selectOption("2");
  await answer.fill("202");
  const secondPrompt = await prompt();
  await page.getByRole("button", { name: /Scratchpad off/ }).click();
  await page.getByLabel("Step 1", { exact: true }).fill("2+3");
  assert.equal(new URL(page.url()).searchParams.get("skill"), "2");
  await page.reload();
  await answer.waitFor();
  assert.equal(await heading(), "Negative Sign Flip");
  assert.equal(await answer.inputValue(), "202");
  assert.equal(await prompt(), secondPrompt);
  assert.equal(
    await page.getByLabel("Step 1", { exact: true }).inputValue(),
    "2+3",
  );
  await skill.selectOption("0");
  await answer.waitFor();
  assert.equal(await answer.inputValue(), "101");
  assert.equal(await prompt(), originalPrompt);

  await page.goto(base + "/");
  await button("Type steps").click();
  await page.getByLabel("Step 1", { exact: true }).fill("23(x+11)=187");
  await page.getByLabel("Step 2", { exact: true }).fill("7x-13=5");
  await button("Check steps").click();
  await page.getByText(/Cause uncertain/).waitFor();
  await page.getByText("Help narrow down the cause", { exact: true }).click();
  await page.getByText(/Which operation did you intend/).waitFor();
  await page.getByLabel("Fix Step 2", { exact: true }).fill("23x+253=187");
  await button("Check fix").click();
  await page.getByRole("link", { name: /Choose what to practice/ }).click();
  await page.getByText(/The cause of the error was uncertain/).waitFor();
  assert.equal(new URL(page.url()).searchParams.get("skill"), null);
  assert.equal(await skill.inputValue(), "");
  assert.equal(await page.getByRole("progressbar").count(), 0);
  assert.equal(await page.getByLabel("Your answer").count(), 0);
  await skill.selectOption("2");
  await answer.waitFor();
  assert.equal(await answer.inputValue(), "202");

  await page.goto(base + "/impact");
  await page.getByText(/pseudonymous roster ID/).waitFor();
  await page.getByText(/Only authorized teachers/).waitFor();
  await button("Español").click();
  await page.getByText(/identificador seudónimo/).waitFor();
  await page.getByText(/Solo los docentes autorizados/).waitFor();
  await page.goto(base + "/teacher");
  await page.getByText(/Entregas de la clase/).waitFor();
  console.log(
    "RC-04 neutral practice, RC-06 bilingual privacy, and RC-07 per-skill draft restoration passed",
  );
} finally {
  await browser.close();
}
