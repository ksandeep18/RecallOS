import { chromium } from "playwright-core";
import { mkdtemp, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const profile = await mkdtemp("/tmp/recall-test-");
const errors = [];
let context, p;
const url = "http://127.0.0.1:8080/RecallOS/";
async function start() {
  context = await chromium.launchPersistentContext(profile, {
    executablePath: "/usr/bin/chromium",
    viewport: { width: 1360, height: 900 },
  });
  p = context.pages()[0];
  p.setDefaultTimeout(12000);
  p.on("pageerror", (err) => {
    console.error(err);
    errors.push(err);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text());
      errors.push(m.text());
    }
  });
  p.on("dialog", (d) => d.accept());
  await p.goto(url);
  await p.waitForSelector(".hero");
}
const click = async (cmd) =>
  p
    .locator('[data-action="' + cmd + '"]')
    .first()
    .click();
const fill = (key, value) => p.locator('[name="' + key + '"]').fill(value);
const see = (t) => p.getByText(t, { exact: true }).first().waitFor();
try {
  await start();
  const pdfBytes = await p.pdf();
  assert.equal(await p.locator(".tile").count(), 8);
  await click("quick");
  await p.locator('dialog [data-action="add:Note"]').click();
  await fill("title", "Vector logic");
  await p.locator("[name=body]").evaluate(
    (el, text) => {
      el.value = text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    "**Bold** $x^2$ <img src=x onerror=alert(1)>\n\n" +
      "Long line.\n".repeat(5000),
  );
  await p.setInputFiles("#upload", [
    {
      name: "test.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ4kAAAAASUVORK5CYII=",
        "base64",
      ),
    },
    { name: "test.pdf", mimeType: "application/pdf", buffer: pdfBytes },
  ]);
  await see("Saved locally");
  await click("done");
  await p.waitForSelector(".katex");
  assert.equal(await p.locator("article img,article [onerror]").count(), 0);
  await click("close");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.close();
  await start();
  await see("Vector logic");
  await click("quick");
  await click("add:Question");
  await fill("title", "Two plus two");
  await fill("answer", "4");
  await click("done");
  await p.fill("#response", "5");
  await p.locator('[data-action^="reveal:"]').click();
  await p.locator('[data-action$=":no"]').click();
  await click("go:Mistakes");
  await see("Two plus two");
  await click("go:Settings");
  const dl = p.waitForEvent("download");
  await click("export");
  const zip = await (await dl).path();
  await click("go:Home");
  await click("add:Task");
  await fill("title", "Remove on replace");
  await click("done");
  await click("close");
  await see("Remove on replace");
  await click("go:Settings");
  await p.selectOption("#mode", "Replace");
  await p.setInputFiles("#restore", zip);
  await see("Restore complete");
  assert.equal(await p.getByText("Remove on replace").count(), 0);
  await click("go:Settings");
  await p.setInputFiles("#restore", zip);
  await p.waitForSelector(".hero");
  await click("go:Settings");
  await p.setInputFiles("#restore", {
    name: "bad.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("bad"),
  });
  await p.waitForFunction(
    () =>
      !document.querySelector("#toast").hidden &&
      /zip/i.test(document.querySelector("#toast").textContent),
  );
  await p.fill("#search", "Vector logic");
  await p.waitForFunction(
    () => document.querySelector("main h1")?.textContent === "Search",
  );
  assert.equal(await p.locator("main .row").count(), 1);
  await p.getByText("Vector logic", { exact: true }).click();
  await p.locator('dialog [data-action^="file:"]').first().click();
  await p.waitForFunction(
    () => document.querySelector("#media img")?.naturalWidth === 1,
  );
  const pdfDownload = p.waitForEvent("download");
  await p.locator('dialog [data-action^="download:"]').last().click();
  const pdf = await pdfDownload;
  assert.equal(pdf.suggestedFilename(), "test.pdf");
  assert.deepEqual(await readFile(await pdf.path()), pdfBytes);
  await p.locator('dialog [data-action^="file:"]').last().click();
  await p.waitForSelector('#media iframe[src^="blob:"]');
  await click("close");
  await click("go:Learn");
  await p.getByText("Linear Algebra", { exact: true }).click();
  await p.getByText("Matrices", { exact: true }).click();
  await p.locator('[data-action^="add:Topic"]').click();
  await fill("title", "Rank");
  await click("done");
  await see("Rank");
  await p.reload();
  await p.fill("#search", "Rank");
  await see("Rank");
  await click("go:Settings");
  await p.locator('main [data-action^="copy:"]').first().click();
  await p.locator("main").getByText("GATE DA copy", { exact: true }).waitFor();
  await p.locator('main [data-action^="trash:"]').last().click();
  await p.locator('[data-action^="undo:"]').click();
  await p.waitForFunction(
    () => document.querySelectorAll('main [data-action^="copy:"]').length === 2,
  );
  await context.setOffline(true);
  await p.reload();
  await see("Vector logic");
  await click("go:Practice");
  await p.getByText("Two plus two", { exact: true }).click();
  await see("Attempt history (1)");
  await click("close");
  await click("go:Home");
  await p.setViewportSize({ width: 375, height: 812 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("menu");
  await click("go:Learn");
  await p.getByText("Linear Algebra", { exact: true }).click();
  await p.getByText("Matrices", { exact: true }).click();
  await see("Rank");
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("quick");
  await p.locator('dialog [data-action="add:Note"]').click();
  await p.evaluate(() => {
    IDBDatabase.prototype.transaction = function () {
      throw new DOMException("No space left", "QuotaExceededError");
    };
  });
  await fill("title", "Blocked save");
  await p.getByText("Save failed", { exact: false }).first().waitFor();
  assert.deepEqual(errors, []);
  console.log("RecallOS browser workflow passed");
} finally {
  await context.close();
}
