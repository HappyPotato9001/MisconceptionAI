import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const outbound = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) outbound.push(r.url());
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(
    pathToFileURL(process.cwd() + "/competition/workbook.html").href,
  );
  const video = page.locator("#video");
  const link = page.locator("#videoLink");
  const fields = page.locator("textarea");
  assert.equal(await fields.count(), 8);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await fields.first().fill("Test draft text.");
  assert.match(await page.locator("output").innerText(), /^3 words/);
  for (const address of [
    "javascript:alert(1)",
    "https://misconception-ai.vercel.app/walkthrough.mp4?rehearsal=true",
    "https://user:password@example.org/recording",
  ]) {
    await video.fill(address);
    assert.equal(await link.getAttribute("href"), null);
  }
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.locator("#draft").isVisible());
  await page.emulateMedia({ media: "screen" });
  const url = "https://example.org/team-video?part=1&track=2";
  await video.fill(url);
  const literal = "Synthetic text <em>saved as text</em> & </textarea>";
  for (let i = 1; i < 7; i++) await fields.nth(i).fill(literal);
  await page.locator("details summary").click();
  await page.locator("#recording").setInputFiles("public/walkthrough.mp4");
  await page.waitForFunction(
    () =>
      /Within the 300 MB limit/.test(
        document.querySelector("#recordingStatus").textContent,
      ) &&
      !/Reading duration/.test(
        document.querySelector("#recordingStatus").textContent,
      ),
  );
  console.log(await page.locator("#recordingStatus").innerText());
  await page.locator("input[type=checkbox]").first().check();
  const pending = page.waitForEvent("download");
  await page.locator("#save").click();
  const draft = await pending;
  const saved = (await draft.path()) + ".html";
  await draft.saveAs(saved);
  await page.goto(pathToFileURL(saved).href);
  assert.equal(await fields.first().inputValue(), "Test draft text.");
  assert.equal(await fields.nth(2).inputValue(), literal);
  assert.equal(await video.inputValue(), url);
  assert.equal(await link.getAttribute("href"), url);
  assert.equal(await page.locator("input:checked").count(), 0);
  assert.equal(await page.locator("#recordingStatus").textContent(), "");
  assert.equal(await page.locator("pre em").count(), 0);
  await page.emulateMedia({ media: "print" });
  assert.ok(await link.isVisible());
  assert.ok(!(await page.locator("#draft").isVisible()));
  assert.equal(await page.locator("textarea:visible").count(), 0);
  assert.equal(await page.locator("article:visible").count(), 8);
  const pdf = await page.pdf({ preferCSSPageSize: true });
  assert.ok(pdf.length > 5000 && pdf.length <= 30000000);
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
  assert.ok(pages >= 3 && pages <= 11, "Sample PDF page count " + pages);
  assert.ok(pdf.includes(Buffer.from(url)));
  assert.ok(!pdf.includes(Buffer.from("walkthrough.mp4")));
  assert.deepEqual(outbound, []);
  assert.deepEqual(errors, []);
  console.log(
    "Private workbook passed offline save, recording check and PDF checks",
  );
} finally {
  await browser.close();
}
