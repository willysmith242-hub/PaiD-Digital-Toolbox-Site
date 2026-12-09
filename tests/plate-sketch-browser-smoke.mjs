import { chromium } from "playwright";
import fs from "node:fs/promises";

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("http://127.0.0.1:4173/plate-sketch.html", { waitUntil: "networkidle" });
  const serviceWorker = await fs.readFile(new URL("../service-worker.js", import.meta.url), "utf8");
  if (!serviceWorker.includes('"./plate-sketch.html"')) throw new Error("Mounting plate tool is missing from the offline core cache.");
  const downloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-dxf").click();
  let download = await downloadPromise;
  let dxf = await fs.readFile(await download.path(), "utf8");
  if ((dxf.match(/\nLINE\n/g) || []).length !== 4) throw new Error("Default plate must export four outline lines.");
  if ((dxf.match(/\nCIRCLE\n/g) || []).length !== 2) throw new Error("Default two-hole layout must export two circles.");
  if (!dxf.includes("paid") && !dxf.includes("OUTLINE")) throw new Error("DXF outline layer is missing.");
  await page.locator("#hole-pattern").selectOption("4");
  const fourHoleDownload = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-dxf").click();
  download = await fourHoleDownload;
  dxf = await fs.readFile(await download.path(), "utf8");
  if ((dxf.match(/\nCIRCLE\n/g) || []).length !== 4) throw new Error("Four-hole layout must export four circles.");
  await page.locator("#hole-pattern").selectOption("8");
  const eightHoleDownload = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-dxf").click();
  download = await eightHoleDownload;
  dxf = await fs.readFile(await download.path(), "utf8");
  if ((dxf.match(/\\nCIRCLE\\n/g) || []).length !== 8) throw new Error("Eight-hole layout must export eight circles.");
  await page.locator("#hole-pattern").selectOption("6");
  await page.locator("#hole-shape").selectOption("slot");
  const sixSlotDownload = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-dxf").click();
  download = await sixSlotDownload;
  dxf = await fs.readFile(await download.path(), "utf8");
  if ((dxf.match(/\nARC\n/g) || []).length !== 12) throw new Error("Six slots must export twelve semicircular arcs.");
  if ((dxf.match(/\nLINE\n/g) || []).length !== 16) throw new Error("Six slots plus plate outline must export sixteen lines.");
  await page.locator("#slot-length").fill("10");
  if (!(await page.locator("#plate-status").innerText()).includes("Slot length must be at least its width")) {
    throw new Error("Slot shorter than its width was not rejected.");
  }
  await page.locator("#slot-length").fill("24");
  await page.locator("#edge-offset").fill("5");
  await page.locator("#export-dxf").click();
  const status = await page.locator("#plate-status").innerText();
  if (!status.includes("greater than the hole radius")) throw new Error("Unsafe hole edge offset was not rejected.");
  await page.locator("#edge-offset").fill("10");
  if (!(await page.locator("#plate-status").innerText()).includes("exceed half the slot length")) {
    throw new Error("A slot extending beyond the plate end edge was not rejected.");
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  if (overflow) throw new Error("Mounting plate page overflows the 390px mobile viewport.");
  if (errors.length) throw new Error("Browser errors: " + errors.join("; "));
  console.log("PASS: mounting plate exports 2/4/8-hole circles and six-slot DXF geometry, rejects invalid slot width and edge offset, and fits a 390px mobile viewport.");
} finally {
  await browser.close();
}
