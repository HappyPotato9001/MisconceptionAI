import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(process.argv[2] || "http://localhost:3271", {
    waitUntil: "networkidle",
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const step = page.getByLabel("Step 1", { exact: true });
  await step.fill("1/2+1/3");
  await step.press("Enter");
  await page.keyboard.type("=2/5");
  assert.equal(await page.locator(".notebook .katex").count(), 2);
  await button("Image upload").click();
  await page.locator(".referenceHint").waitFor();
  await button("Type steps").click();
  assert.equal(await step.inputValue(), "1/2+1/3");
  await step.fill("2+".repeat(99) + "3");
  for (const choice of ["High contrast", "Large text", "Español"]) {
    await button(choice).click();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      choice,
    );
  }
  assert.equal(await page.locator(".labLinks a").count(), 3);
  console.log(
    "Draft switching, math preview, mobile accessibility controls and Spanish passed",
  );
} finally {
  await browser.close();
}
