import { chromium } from "playwright";
import fs from "node:fs/promises";

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("http://127.0.0.1:4173/modeller.html", { waitUntil: "networkidle" });
  await page.locator("#shape").selectOption("rectangular-tube");
  await page.locator("#length").fill("100");
  await page.locator("#width").fill("60");
  await page.locator("#height").fill("200");
  await page.locator("#inner-width").fill("80");
  await page.locator("#inner-height").fill("40");
  await page.waitForFunction(() => (document.querySelector("#preview-caption")?.textContent || "").includes("Rectangular hollow section"));
  const downloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const download = await downloadPromise;
  const stl = await fs.readFile(await download.path(), "utf8");
  const facets = (stl.match(/facet normal/g) || []).length;
  if (facets !== 32) throw new Error("Rectangular tube should export 32 facets, got " + facets);
  const coords = [...stl.matchAll(/vertex\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)/g)].map(m => m.slice(1).map(Number));
  const bounds = [0,1,2].map(axis => [Math.min(...coords.map(p=>p[axis])),Math.max(...coords.map(p=>p[axis]))]);
  if (JSON.stringify(bounds) !== JSON.stringify([[-50,50],[-30,30],[0,200]])) throw new Error("Unexpected rectangular tube bounds: " + JSON.stringify(bounds));
  const hasVertex = (x,y,z) => coords.some(p => p[0]===x && p[1]===y && p[2]===z);
  if (!hasVertex(-40,-20,0) || !hasVertex(40,20,200)) throw new Error("Inner opening dimensions were not represented in the exported mesh.");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  if (overflow) throw new Error("Modeller page overflows the 390px mobile viewport.");
  await page.locator("#inner-width").fill("120");
  await page.locator("#export-stl").click();
  const status = await page.locator("#studio-status").innerText();
  if (!status.includes("Both inner dimensions must be smaller")) throw new Error("Invalid inner dimension was not rejected: " + status);
  if (errors.length) throw new Error("Browser errors: " + errors.join("; "));
  console.log("PASS: rectangular hollow section exports 32 facets with correct bounds and rejects invalid inner dimensions.");
} finally {
  await browser.close();
}
