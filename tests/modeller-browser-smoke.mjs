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

  // A closed, consistently wound triangular surface has every undirected
  // edge exactly twice, once in each direction, and no zero-area facets.
  const triangles = [];
  for (const match of stl.matchAll(/facet normal[^\\n]*\\n\\s*outer loop\\n\\s*vertex\\s+(-?[\\d.]+)\\s+(-?[\\d.]+)\\s+(-?[\\d.]+)\\n\\s*vertex\\s+(-?[\\d.]+)\\s+(-?[\\d.]+)\\s+(-?[\\d.]+)\\n\\s*vertex\\s+(-?[\\d.]+)\\s+(-?[\\d.]+)\\s+(-?[\\d.]+)/g)) {
    const v = match.slice(1).reduce((all, value, index) => {
      (all[Math.floor(index / 3)] ||= []).push(Number(value));
      return all;
    }, []);
    const u=v[1].map((value,i)=>value-v[0][i]), w=v[2].map((value,i)=>value-v[0][i]);
    const area2=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);
    if (!(area2 > 0)) throw new Error("STL contains a zero-area facet.");
    triangles.push(v);
  }
  const edgeUse = new Map();
  const pointKey = point => point.join(",");
  for (const triangle of triangles) {
    for (let i=0;i<3;i++) {
      const from=pointKey(triangle[i]), to=pointKey(triangle[(i+1)%3]);
      const key=[from,to].sort().join("|");
      const edge=edgeUse.get(key)||{count:0,direction:0};
      edge.count++;
      edge.direction += from < to ? 1 : -1;
      edgeUse.set(key,edge);
    }
  }
  const badEdges=[...edgeUse.values()].filter(edge=>edge.count!==2 || edge.direction!==0);
  if (badEdges.length) throw new Error("Rectangular tube STL is not a consistently wound closed manifold: "+badEdges.length+" bad edges.");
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
