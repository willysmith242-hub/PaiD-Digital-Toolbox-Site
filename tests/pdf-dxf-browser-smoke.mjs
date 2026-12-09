import { chromium } from "playwright";

function makeVectorPdf(stream = "0 0 100 100 re S\\nBT /F1 12 Tf 20 120 Td (PAID TEST) Tj ET\\n") {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}endstream`
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(new TextEncoder().encode(pdf).length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  const layout = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  if (layout.width > layout.viewport + 1) throw new Error("Mobile layout overflows horizontally: " + JSON.stringify(layout));
  await page.locator("#pdf-file").waitFor({ state: "visible" });
  await page.locator("#pdf-convert-button").waitFor({ state: "visible" });
  // Reject a file that merely has a .pdf extension but lacks the PDF signature.
  await page.locator("#pdf-file").setInputFiles({
    name: "not-a-real-pdf.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("NOT A PDF", "utf8")
  });
  await page.locator("#pdf-convert-button").click();
  await page.waitForFunction(() => (document.querySelector("#pdf-converter-status")?.textContent || "").includes("valid PDF header"));
  // Enforce the browser-only 25 MiB cap before reading the file into memory.
  await page.locator("#pdf-file").setInputFiles({
    name: "oversized.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(25 * 1024 * 1024 + 1)
  });
  const oversizedStatus = await page.locator("#pdf-converter-status").innerText();
  if (!oversizedStatus.includes("25 MB")) throw new Error("Oversized PDF was not rejected by the 25 MB limit: " + oversizedStatus);
  await page.locator("#pdf-file").setInputFiles({
    name: "paid-vector-smoke-test.pdf",
    mimeType: "application/pdf",
    buffer: makeVectorPdf()
  });
  const downloadPromise = page.waitForEvent("download", { timeout: 30000 }).catch(() => null);
  await page.locator("#pdf-convert-button").click();
  await page.waitForFunction(() => {
    const text = document.querySelector("#pdf-converter-status")?.textContent || "";
    return text.includes("DXF download started") || text.includes("Conversion failed") || text.includes("did not load");
  }, { timeout: 30000 });
  const status = await page.locator("#pdf-converter-status").innerText();
  if (!status.includes("DXF download started")) {
    throw new Error("Browser conversion did not succeed. UI status: " + status + (errors.length ? "; browser errors: " + errors.join("; ") : ""));
  }
  const download = await downloadPromise;
  if (!download) throw new Error("Conversion reported success but no file download event was observed.");
  const path = await download.path();
  const fs = await import("node:fs/promises");
  const dxf = await fs.readFile(path, "utf8");
  if (!dxf.includes("SECTION") || !dxf.includes("ENTITIES")) throw new Error("Downloaded file is not a recognizable DXF; preview: " + dxf.slice(0, 2000));
  const entityStart = dxf.search(/(?:^|\r?\n)2\r?\nENTITIES\r?\n/);
  const entities = entityStart >= 0 ? dxf.slice(entityStart).split(/ENDSEC/)[0] : "";
  const lineCount = (entities.match(/(?:^|\r?\n)0\r?\nLINE\r?\n/g) || []).length;
  const textCount = (entities.match(/(?:^|\r?\n)0\r?\nTEXT\r?\n/g) || []).length;
  if (lineCount < 4) throw new Error("Expected at least 4 LINE entities for the PDF rectangle, found " + lineCount + "; entities preview: " + entities.slice(0, 3000));
  if (textCount < 1) throw new Error("Expected a TEXT entity from the PDF label, found " + textCount + "; entities preview: " + entities.slice(0, 3000));
  // Exercise a second PDF containing a cubic Bezier curve, not just a rectangle.
  await page.locator("#pdf-file").setInputFiles({ name: "paid-curve-smoke-test.pdf", mimeType: "application/pdf", buffer: makeVectorPdf("20 20 m 50 100 100 100 130 20 c S\\nBT /F1 12 Tf 20 120 Td (CURVE TEST) Tj ET\\n") });
  const secondDownloadPromise = page.waitForEvent("download", { timeout: 30000 }).catch(() => null);
  await page.locator("#pdf-convert-button").click();
  await page.waitForFunction(() => { const s = document.querySelector("#pdf-converter-status")?.textContent || ""; return s.includes("DXF download started") || s.includes("Conversion failed") || s.includes("did not load"); }, { timeout: 30000 });
  const secondStatus = await page.locator("#pdf-converter-status").innerText();
  if (!secondStatus.includes("DXF download started")) throw new Error("Curve PDF conversion failed: " + secondStatus);
  const secondDownload = await secondDownloadPromise;
  if (!secondDownload) throw new Error("Curve PDF conversion reported success without a download.");
  const secondPath = await secondDownload.path();
  const curveDxf = await fs.readFile(secondPath, "utf8");
  const curveStart = curveDxf.search(/(?:^|\r?\n)2\r?\nENTITIES\r?\n/);
  const curveEntities = curveStart >= 0 ? curveDxf.slice(curveStart).split(/ENDSEC/)[0] : "";
  const curveLineCount = (curveEntities.match(/(?:^|\r?\n)0\r?\nLINE\r?\n/g) || []).length;
  if (curveLineCount < 1) throw new Error("Curve PDF produced no LINE geometry; entities: " + curveEntities.slice(0, 2000));
  // Verify the local parametric modeller and its STL export on a phone-sized viewport.
  await page.goto("http://127.0.0.1:4173/modeller.html", { waitUntil: "networkidle" });
  await page.locator("#model-preview polygon").first().waitFor({ state: "attached" });
  await page.locator("#shape").selectOption("cylinder");
  await page.locator("#diameter").fill("60");
  await page.locator("#cylinder-height").fill("90");
  await page.locator("#model-preview polygon").first().waitFor({ state: "attached" });
  const stlPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const stlDownload = await stlPromise;
  const stlPath = await stlDownload.path();
  const stlText = await (await import("node:fs/promises")).readFile(stlPath, "utf8");
  if (!stlText.startsWith("solid paid_parametric_model") || !stlText.includes("endsolid paid_parametric_model") || !stlText.includes("facet normal")) {
    throw new Error("Parametric modeller did not export a recognizable ASCII STL mesh.");
  }
  const cylinderFacets = (stlText.match(/\bfacet normal\b/g) || []).length;
  if (cylinderFacets !== 144) throw new Error("Cylinder STL should contain 144 triangular facets for 36 segments; found " + cylinderFacets);
  const cylinderVertices = [...stlText.matchAll(/\bvertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g)].map(match => match.slice(1).map(Number));
  if (cylinderVertices.length !== cylinderFacets * 3) throw new Error("Cylinder STL facet/vertex count is inconsistent.");
  const bounds = [0,1,2].map(axis => [Math.min(...cylinderVertices.map(v => v[axis])),Math.max(...cylinderVertices.map(v => v[axis]))]);
  if (Math.abs(bounds[0][0] + 30) > 0.001 || Math.abs(bounds[0][1] - 30) > 0.001 ||
      Math.abs(bounds[1][0] + 30) > 0.001 || Math.abs(bounds[1][1] - 30) > 0.001 ||
      Math.abs(bounds[2][0]) > 0.001 || Math.abs(bounds[2][1] - 90) > 0.001) {
    throw new Error("Cylinder STL bounds do not match requested Ø60 × 90 mm: " + JSON.stringify(bounds));
  }
  await page.locator("#shape").selectOption("cone");
  const coneDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const coneDownload = await coneDownloadPromise;
  const coneStl = await (await import("node:fs/promises")).readFile(await coneDownload.path(), "utf8");
  const coneFacets = (coneStl.match(/\bfacet normal\b/g) || []).length;
  if (coneFacets !== 72) throw new Error("Cone STL should contain 72 triangular facets for 36 segments; found " + coneFacets);
  const coneVertices = [...coneStl.matchAll(/\bvertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g)].map(match => match.slice(1).map(Number));
  const coneBounds = [0,1,2].map(axis => [Math.min(...coneVertices.map(v => v[axis])),Math.max(...coneVertices.map(v => v[axis]))]);
  if (Math.abs(coneBounds[0][0] + 30) > 0.001 || Math.abs(coneBounds[0][1] - 30) > 0.001 ||
      Math.abs(coneBounds[1][0] + 30) > 0.001 || Math.abs(coneBounds[1][1] - 30) > 0.001 ||
      Math.abs(coneBounds[2][0]) > 0.001 || Math.abs(coneBounds[2][1] - 90) > 0.001) {
    throw new Error("Cone STL bounds do not match requested Ø60 × 90 mm: " + JSON.stringify(coneBounds));
  }
  await page.locator("#shape").selectOption("sphere");
  await page.locator("#diameter").fill("60");
  const sphereDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const sphereDownload = await sphereDownloadPromise;
  const sphereStl = await (await import("node:fs/promises")).readFile(await sphereDownload.path(), "utf8");
  const sphereFacets = (sphereStl.match(/\bfacet normal\b/g) || []).length;
  if (sphereFacets !== 1224) throw new Error("Sphere STL should contain 1224 triangular facets for 36 segments; found " + sphereFacets);
  const sphereVertices = [...sphereStl.matchAll(/\bvertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g)].map(match => match.slice(1).map(Number));
  const sphereBounds = [0,1,2].map(axis => [Math.min(...sphereVertices.map(v => v[axis])),Math.max(...sphereVertices.map(v => v[axis]))]);
  if (sphereBounds.some(bound => Math.abs(bound[0] + 30) > 0.001 || Math.abs(bound[1] - 30) > 0.001)) {
    throw new Error("Sphere STL bounds do not match requested Ø60 mm: " + JSON.stringify(sphereBounds));
  }
  // Every sphere triangle must have a non-degenerate outward-facing normal.
  for (let i = 0; i < sphereVertices.length; i += 3) {
    const [a,b,c] = sphereVertices.slice(i,i+3);
    const u = b.map((v,j) => v-a[j]), v = c.map((value,j) => value-a[j]);
    const n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const center = a.map((value,j) => (value+b[j]+c[j])/3);
    const normalLength = Math.hypot(...n);
    const outwardDot = n.reduce((sum,value,j) => sum+value*center[j],0);
    if (normalLength < 1e-8 || outwardDot <= 0) {
      throw new Error("Sphere STL contains a degenerate or inward-facing triangle at vertex " + i);
    }
  }
  await page.locator("#shape").selectOption("hex-prism");
  await page.locator("#diameter").fill("60");
  await page.locator("#cylinder-height").fill("90");
  const hexDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const hexDownload = await hexDownloadPromise;
  const hexStl = await (await import("node:fs/promises")).readFile(await hexDownload.path(), "utf8");
  const hexFacets = (hexStl.match(/\bfacet normal\b/g) || []).length;
  if (hexFacets !== 24) throw new Error("Hexagonal prism STL should contain 24 triangular facets; found " + hexFacets);
  const hexVertices = [...hexStl.matchAll(/\bvertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g)].map(match => match.slice(1).map(Number));
  const hexBounds = [0,1,2].map(axis => [Math.min(...hexVertices.map(v => v[axis])),Math.max(...hexVertices.map(v => v[axis]))]);
  if (Math.abs(hexBounds[0][0] + 30) > 0.001 || Math.abs(hexBounds[0][1] - 30) > 0.001 ||
      Math.abs(hexBounds[1][0] + 25.98) > 0.001 || Math.abs(hexBounds[1][1] - 25.98) > 0.001 ||
      Math.abs(hexBounds[2][0]) > 0.001 || Math.abs(hexBounds[2][1] - 90) > 0.001) {
    throw new Error("Hexagonal prism STL bounds do not match requested 60 mm across vertices × 90 mm: " + JSON.stringify(hexBounds));
  }
  await page.locator("#shape").selectOption("hollow-cylinder");
  await page.locator("#diameter").fill("60");
  await page.locator("#inner-diameter").fill("30");
  await page.locator("#cylinder-height").fill("90");
  const tubeDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const tubeDownload = await tubeDownloadPromise;
  const tubeStl = await (await import("node:fs/promises")).readFile(await tubeDownload.path(), "utf8");
  const tubeFacets = (tubeStl.match(/\bfacet normal\b/g) || []).length;
  if (tubeFacets !== 288) throw new Error("Hollow cylinder STL should contain 288 triangular facets for 36 segments; found " + tubeFacets);
  const tubeVertices = [...tubeStl.matchAll(/\bvertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g)].map(match => match.slice(1).map(Number));
  const tubeBounds = [0,1,2].map(axis => [Math.min(...tubeVertices.map(v => v[axis])),Math.max(...tubeVertices.map(v => v[axis]))]);
  if (Math.abs(tubeBounds[0][0] + 30) > 0.001 || Math.abs(tubeBounds[0][1] - 30) > 0.001 ||
      Math.abs(tubeBounds[1][0] + 30) > 0.001 || Math.abs(tubeBounds[1][1] - 30) > 0.001 ||
      Math.abs(tubeBounds[2][0]) > 0.001 || Math.abs(tubeBounds[2][1] - 90) > 0.001) {
    throw new Error("Hollow cylinder STL bounds do not match requested Ø60 outer × Ø30 inner × 90 mm: " + JSON.stringify(tubeBounds));
  }
  await page.locator("#inner-diameter").fill("60");
  if (!(await page.locator("#studio-status").innerText()).includes("Inner diameter must be smaller")) {
    throw new Error("Hollow cylinder accepted an inner diameter equal to its outer diameter.");
  }
  await page.locator("#shape").selectOption("tri-prism");
  await page.locator("#diameter").fill("60");
  await page.locator("#cylinder-height").fill("90");
  const triDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const triDownload = await triDownloadPromise;
  const triStl = await (await import("node:fs/promises")).readFile(await triDownload.path(), "utf8");
  const triFacets = (triStl.match(/\bfacet normal\b/g) || []).length;
  if (triFacets !== 8) throw new Error("Triangular prism STL should contain 8 triangular facets; found " + triFacets);
  const triVertices = [...triStl.matchAll(/\bvertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g)].map(match => match.slice(1).map(Number));
  const triBounds = [0,1,2].map(axis => [Math.min(...triVertices.map(v => v[axis])),Math.max(...triVertices.map(v => v[axis]))]);
  if (Math.abs(triBounds[0][0] + 30) > 0.001 || Math.abs(triBounds[0][1] - 30) > 0.001 ||
      Math.abs(triBounds[1][0] + 17.32) > 0.01 || Math.abs(triBounds[1][1] - 34.64) > 0.01 ||
      Math.abs(triBounds[2][0]) > 0.001 || Math.abs(triBounds[2][1] - 90) > 0.001) {
    throw new Error("Triangular prism STL bounds do not match requested 60 mm side × 90 mm length: " + JSON.stringify(triBounds));
  }
  await page.locator("#shape").selectOption("box");
  await page.locator("#length").fill("120");
  await page.locator("#width").fill("80");
  await page.locator("#height").fill("50");
  const boxDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const boxDownload = await boxDownloadPromise;
  const boxStl = await (await import("node:fs/promises")).readFile(await boxDownload.path(), "utf8");
  const boxFacets = (boxStl.match(/\bfacet normal\b/g) || []).length;
  if (boxFacets !== 12) throw new Error("Rectangular block STL should contain 12 triangular facets; found " + boxFacets);
  const boxVertices = [...boxStl.matchAll(/\bvertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g)].map(match => match.slice(1).map(Number));
  const boxBounds = [0,1,2].map(axis => [Math.min(...boxVertices.map(v => v[axis])),Math.max(...boxVertices.map(v => v[axis]))]);
  if (JSON.stringify(boxBounds) !== JSON.stringify([[-60,60],[-40,40],[-25,25]])) {
    throw new Error("Block STL bounds do not match requested 120 × 80 × 50 mm: " + JSON.stringify(boxBounds));
  }
  await page.locator("#length").fill("0");
  if (!(await page.locator("#studio-status").innerText()).includes("must be between")) {
    throw new Error("Parametric modeller accepted an invalid dimension.");
  }
  let invalidExportStarted = false;
  const invalidExportListener = () => { invalidExportStarted = true; };
  page.on("download", invalidExportListener);
  await page.locator("#export-stl").click();
  await page.waitForTimeout(250);
  page.off("download", invalidExportListener);
  if (invalidExportStarted) throw new Error("Parametric modeller exported an STL after dimension validation failed.");
  if (!(await page.locator("#studio-status").innerText()).includes("must be between")) {
    throw new Error("Invalid STL export did not report the dimension validation error.");
  }
  // Verify that the service worker caches the modeller and can reopen it offline.
  await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) throw new Error("Service workers are unavailable in this browser.");
    await navigator.serviceWorker.register("/service-worker.js");
    await navigator.serviceWorker.ready;
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(async () => {
    if (navigator.serviceWorker.controller) return;
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Service worker did not take control after reload.")), 10000);
      navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(timeout); resolve(); }, { once: true });
    });
  });
  await page.context().setOffline(true);
  try {
    await page.goto("http://127.0.0.1:4173/modeller.html", { waitUntil: "networkidle" });
    await page.locator("#shape").waitFor({ state: "visible" });
    await page.locator("#model-preview polygon").first().waitFor({ state: "attached" });
    if (!(await page.title()).includes("Parametric Model Studio")) throw new Error("Offline modeller page title is missing.");
  } finally {
    await page.context().setOffline(false);
  }
  if (errors.length) throw new Error("Browser errors: " + errors.join("; "));
  console.log("Mobile browser conversion succeeded: rectangle PDF emitted " + lineCount + " LINE and " + textCount + " TEXT entities; curve PDF emitted " + curveLineCount + " LINE entities.");
} finally {
  await browser.close();
}
