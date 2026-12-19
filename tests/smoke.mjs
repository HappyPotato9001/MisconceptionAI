import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 900 },
  });
  const base = process.argv[2] || "http://localhost:3231";
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => console.log(e.message));
  await page.addInitScript(() => (localStorage.room = "QA-SMOKE"));
  for (const [i, answer] of ["2x+6=14", "3/6+2/6", "7+4+2"].entries()) {
    await page.goto(base);
    await page.locator(".example").nth(i).click();
    await page.getByText("Check steps").click();
    await page.locator(".bad").waitFor();
    await page.getByPlaceholder("Fix Step 2").fill(answer);
    await page.getByText("Check fix").click();
    await page.getByText(/Nice fix/).waitFor();
    console.log("sample", i);
  }
  await page.getByText(/Nice fix/).click();
  await page.locator("input[type=number]").fill("999");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await page.getByText(/How does subtracting/).waitFor();
  await page.goto(base + "/teacher");
  await page.getByText("Generate warm-up").click();
  await page.locator(".formula").first().waitFor();
  console.log("practice and warmup OK");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(base);
  await page.locator(".drop").waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log("mobile OK");
} finally {
  await browser.close();
}
