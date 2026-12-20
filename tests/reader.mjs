import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(13000);
  const base = process.argv[2] || "http://localhost:3282";
  await p.goto(base + "/impact#reader", { waitUntil: "networkidle" });
  let posts = 0;
  p.on("request", (r) => {
    if (r.method() === "POST") posts++;
  });
  await p.getByText("Scan 24 images").click();
  await p.locator(".inkResult").waitFor();
  console.log(await p.locator(".inkPair").innerText());
  assert.equal(await p.locator(".inkResult option").count(), 12);
  for (let i = 0; i < 12; i++) {
    await p.selectOption(".inkResult select", String(i));
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (i === 0)
      assert.ok(
        (await p.locator(".inkPair code").first().innerText()) !==
          (await p.locator(".inkPair code").last().innerText()),
      );
  }
  await p.getByText("Español").click();
  await p.getByText("Leer 24 imágenes").waitFor();
  assert.equal(posts, 0);
  console.log("12 before/after pairs, Spanish, no API requests passed");
} finally {
  await browser.close();
}
