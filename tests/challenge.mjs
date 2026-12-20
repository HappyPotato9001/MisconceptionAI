import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch();
const base = process.argv[2] || "http://localhost:3250";
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(12000);
  await p.goto(
    pathToFileURL(process.cwd() + "/competition/workbook.html").href,
  );
  await p.locator("textarea").first().fill("Test draft text.");
  assert.match(await p.locator("output").innerText(), /^3 words/);
  const pending = p.waitForEvent("download");
  await p.locator("#save").click();
  const download = await pending;
  const path = (await download.path()) + ".html";
  await download.saveAs(path);
  await p.goto(pathToFileURL(path).href);
  assert.equal(
    await p.locator("textarea").first().inputValue(),
    "Test draft text.",
  );
  await p.emulateMedia({ media: "print" });
  assert(await p.locator("#draft").isVisible());
  assert((await p.pdf()).byteLength > 5000);
  await p.emulateMedia({ media: "screen" });
  await p.goto(base + "/?judge=1");
  await p.getByText("Check sample").click();
  await p.locator(".explain summary").click();
  await p.getByText(/Top similarity|Matched a mathematical operation/).waitFor();
  await p.goto(base + "/teacher?judge=1");
  await p.getByText(/Your walkthrough added/).waitFor();
  await p.goto(base + "/impact#evidence");
  await p.locator(".scores").waitFor();
  await p.getByText("Run tests again").click();
  await p.getByText(/Run 2/).waitFor();
  await p.locator("#evidence summary").click();
  assert.equal(await p.locator("tbody tr").count(), 30);
  const deferred = Number((await p.locator("#evidence .modelNote").innerText()).match(/deferred on (\d+)/)?.[1]);
  assert.ok(Number.isInteger(deferred));
  assert.equal(await p.locator("tr.review").count(), deferred);
  console.log("Workbook save, print, judge event and live evidence passed");
} finally {
  await browser.close();
}
