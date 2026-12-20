import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.argv[2] || "http://localhost:3281";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(10000);
  const sent = [];
  page.on("request", (r) => {
    if (r.method() === "POST")
      sent.push({ path: new URL(r.url()).pathname, body: r.postData() });
  });
  await page.route("**/api/{diagnose,verify-step}", (r) =>
    r.continue({
      postData: JSON.stringify({ ...r.request().postDataJSON(), judge: true }),
    }),
  );
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const step = (i) => page.getByLabel("Step " + i, { exact: true });
  const read = () =>
    page.locator(".line input").evaluateAll((ls) => ls.map((l) => l.value));
  const prepared = [
    ["2(x+3)=14", "2x+3=14", "2x=11"],
    ["1/2+1/3", "2/5"],
    ["7-(-4)+2", "7-4+2", "3+2"],
  ];
  for (let i = 0; i < 3; i++) {
    await page.goto(base, { waitUntil: "networkidle" });
    await page.locator(".example").nth(i).click();
    await page.locator(".scanDetails").waitFor();
    assert.deepEqual(await read(), prepared[i]);
    assert.equal(await page.locator(".scanRegion").count(), prepared[i].length);
  }
  assert.equal(sent.length, 0);
  await step(2).focus();
  assert.equal(
    await page.locator(".scanRegion").nth(1).getAttribute("class"),
    "scanRegion selected",
  );
  await click("Check steps");
  await page.locator(".scanRegion.flagged").waitFor();
  assert.equal(sent.length, 1);
  assert.ok(
    !sent[0].body.includes("image") && !sent[0].body.includes("base64"),
  );
  assert.ok(sent[0].path.endsWith("/diagnose"));
  await page.goto(base, { waitUntil: "networkidle" });
  await click("Image upload");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/ink-0.png");
  await page.locator(".scanDetails").waitFor();
  assert.deepEqual(await read(), prepared[0]);
  assert.equal(sent.length, 1);
  await step(2).fill("2x+6=14");
  await click("Check steps");
  await page.locator(".scanRegion.flagged").waitFor();
  assert.equal(await page.locator(".line.bad b").first().innerText(), "3");
  assert.equal(JSON.parse(sent[1].body).work[1], "2x+6=14");
  assert.ok(sent.every(({ body }) => !body.includes("base64")));
  await page.goto(base, { waitUntil: "networkidle" });
  await page.route("**/ink-v1.bin", (route) => route.abort());
  await page.locator(".example").first().click();
  await page.getByText(/prepared sample/).waitFor();
  assert.equal((await read()).length, 3);
  console.log(
    "Local scans, line boxes, manual correction, network privacy and fallback passed",
  );
} finally {
  await browser.close();
}
