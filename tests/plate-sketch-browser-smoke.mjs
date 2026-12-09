import { chromium } from "playwright";
import fs from "node:fs/promises";


function validateR12Dxf(source) {
  const lines = source.replace(/\r/g, "").trimEnd().split("\n");
  if (lines.length % 2 !== 0) throw new Error("DXF group-code/value pairs are incomplete.");
  const pairs = [];
  for (let i = 0; i < lines.length; i += 2) {
    const code = Number(lines[i].trim());
    if (!Number.isInteger(code) || code < 0) throw new Error("DXF contains an invalid group code.");
    pairs.push([code, lines[i + 1].trim()]);
  }
  const markers = pairs.filter(([code]) => code === 0).map(([, value]) => value);
  if (markers[0] !== "SECTION" || markers.at(-2) !== "ENDSEC" || markers.at(-1) !== "EOF") {
    throw new Error("DXF must contain a complete ENTITIES section and EOF marker.");
  }
  if (pairs[1]?.[0] !== 2 || pairs[1]?.[1] !== "ENTITIES") {
    throw new Error("DXF section must be ENTITIES.");
  }
  const entities = [];
  for (let i = 2; i < pairs.length - 1 && !(pairs[i][0] === 0 && pairs[i][1] === "ENDSEC");) {
    if (pairs[i][0] !== 0) throw new Error("DXF entity does not start with group code 0.");
    const type = pairs[i][1];
    const start = i + 1;
    i = start;
    while (i < pairs.length && !(pairs[i][0] === 0 && pairs[i][1] === "ENDSEC")) { if (pairs[i][0] === 0) break; i++; }
    const fields = pairs.slice(start, i);
    const value = code => fields.find(([group]) => group === code)?.[1];
    const numeric = codes => codes.every(code => value(code) !== undefined && Number.isFinite(Number(value(code))));
    if (type === "LINE" && !numeric([10, 20, 30, 11, 21, 31])) throw new Error("DXF LINE has missing or non-finite coordinates.");
    if (type === "CIRCLE" && (!numeric([10, 20, 30, 40]) || Number(value(40)) <= 0)) throw new Error("DXF CIRCLE has invalid centre or radius.");
    if (type === "ARC" && (!numeric([10, 20, 30, 40, 50, 51]) || Number(value(40)) <= 0)) throw new Error("DXF ARC has invalid centre, radius or angles.");
    if (!["LINE", "CIRCLE", "ARC"].includes(type)) throw new Error("Unexpected DXF entity type: " + type);
    if (!value(8)) throw new Error("DXF entity is missing its layer name.");
    entities.push(type);
  }
  if (entities.length === 0) throw new Error("DXF contains no drawable entities.");
  return entities;
}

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
  validateR12Dxf(dxf);
  if ((dxf.match(/\nLINE\n/g) || []).length !== 4) throw new Error("Default plate must export four outline lines.");
  if ((dxf.match(/\nCIRCLE\n/g) || []).length !== 2) throw new Error("Default two-hole layout must export two circles.");
  if (!dxf.includes("paid") && !dxf.includes("OUTLINE")) throw new Error("DXF outline layer is missing.");
  await page.locator("#hole-pattern").selectOption("4");
  const fourHoleDownload = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-dxf").click();
  download = await fourHoleDownload;
  dxf = await fs.readFile(await download.path(), "utf8");
  validateR12Dxf(dxf);
  if ((dxf.match(/\nCIRCLE\n/g) || []).length !== 4) throw new Error("Four-hole layout must export four circles.");
  await page.locator("#hole-pattern").selectOption("8");
  const eightHoleDownload = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-dxf").click();
  download = await eightHoleDownload;
  dxf = await fs.readFile(await download.path(), "utf8");
  validateR12Dxf(dxf);
  if ((dxf.match(/\nCIRCLE\n/g) || []).length !== 8) throw new Error("Eight-hole layout must export eight circles.");
  await page.locator("#hole-pattern").selectOption("6");
  await page.locator("#hole-shape").selectOption("slot");
  const sixSlotDownload = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-dxf").click();
  download = await sixSlotDownload;
  dxf = await fs.readFile(await download.path(), "utf8");
  validateR12Dxf(dxf);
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
  // Confirm the tool is actually available after the browser loses network access.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload({ waitUntil: "networkidle" });
  const onlineTitle = await page.title();
  await page.context().setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.title() !== onlineTitle) throw new Error("Mounting plate page did not reload from the offline cache.");
  if (!(await page.locator("#export-dxf").isVisible())) throw new Error("Mounting plate export control is unavailable offline.");
  await page.context().setOffline(false);
  if (errors.length) throw new Error("Browser errors: " + errors.join("; "));
  console.log("PASS: mounting plate exports 2/4/8-hole circles and six-slot DXF geometry, rejects invalid slot width and edge offset, fits a 390px mobile viewport, and reloads offline from the service-worker cache.");
} finally {
  await browser.close();
}
