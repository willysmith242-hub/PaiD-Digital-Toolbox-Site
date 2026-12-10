import { chromium } from "playwright";
import fs from "node:fs/promises";

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  const nonGetRequests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) nonGetRequests.push(request.method() + " " + request.url());
  });
  // Capture generated Blob contents as well as browser download events. Some
  // headless Chromium builds do not emit a download event for application/dxf,
  // even though the export creates a valid Blob URL and clicks its anchor.
  await page.addInitScript(() => {
    window.__paidDownloadBlobs = [];
    const createObjectURL = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => {
      window.__paidDownloadBlobs.push(blob.text());
      return createObjectURL(blob);
    };
  });
  await page.goto("http://127.0.0.1:4173/modeller.html", { waitUntil: "networkidle" });
  const tinyPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l5sAAAAASUVORK5CYII=", "base64");
  await page.locator("#reference-photo").setInputFiles({ name: "reference.png", mimeType: "image/png", buffer: tinyPng });
  await page.waitForFunction(() => document.querySelector("#model-preview image")?.getAttribute("href")?.startsWith("blob:"));
  await page.locator("#reference-opacity").evaluate(element => { element.value = "0.4"; element.dispatchEvent(new Event("input", { bubbles: true })); });
  if (await page.locator("#model-preview image").getAttribute("opacity") !== "0.4") throw new Error("Reference image opacity control did not update the SVG overlay.");
  await page.locator("#clear-reference-photo").click();
  if (await page.locator("#model-preview image").count()) throw new Error("Clear reference image did not remove the local overlay.");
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

  // Parse each facet independently. Avoid fragile multi-line regexes that
  // can silently match zero facets and make an empty topology check pass.
  const facetBlocks = stl.split(/(?=facet normal)/).filter(block => block.startsWith("facet normal"));
  if (facetBlocks.length !== 32) throw new Error("Expected 32 STL facets for the rectangular tube, parsed " + facetBlocks.length);
  const triangles = [];
  for (const block of facetBlocks) {
    const vertices = block.split(String.fromCharCode(10))
      .map(line => line.trim())
      .filter(line => line.startsWith("vertex "))
      .map(line => line.split(" ").filter(Boolean).slice(1).map(Number));
    if (vertices.length !== 3) throw new Error("STL facet does not contain exactly three vertices.");
    const u=vertices[1].map((value,i)=>value-vertices[0][i]), w=vertices[2].map((value,i)=>value-vertices[0][i]);
    const area2=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);
    if (!(area2 > 0)) throw new Error("STL contains a zero-area facet.");
    triangles.push(vertices);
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

  // Thin-wall dimensions must survive STL formatting without collapsing.
  await page.locator("#shape").selectOption("rectangular-tube");
  await page.locator("#length").fill("100");
  await page.locator("#width").fill("60");
  await page.locator("#height").fill("200");
  await page.locator("#inner-width").fill("99.998");
  await page.locator("#inner-height").fill("59.998");
  const precisionDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator("#export-stl").click();
  const precisionDownload = await precisionDownloadPromise;
  const precisionStl = await fs.readFile(await precisionDownload.path(), "utf8");
  const precisionVertices = [...precisionStl.matchAll(/vertex\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)/g)]
    .map(match => match.slice(1).map(Number));
  if (!precisionVertices.some(point => point[0] === 49.999) ||
      !precisionVertices.some(point => point[1] === 29.999)) {
    throw new Error("STL export rounded thin-wall inner dimensions and collapsed the 0.001 mm wall.");
  }
  const precisionFacets = precisionStl.split(/(?=facet normal)/).filter(block => block.startsWith("facet normal"));
  for (const block of precisionFacets) {
    const points = block.split(String.fromCharCode(10))
      .map(line => line.trim()).filter(line => line.startsWith("vertex "))
      .map(line => line.split(" ").filter(Boolean).slice(1).map(Number));
    if (points.length !== 3) throw new Error("Thin-wall STL facet is malformed.");
    const u=points[1].map((value,i)=>value-points[0][i]), w=points[2].map((value,i)=>value-points[0][i]);
    const area2=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);
    if (!(area2 > 0)) throw new Error("Thin-wall STL export contains a zero-area facet.");
  }

  // Exercise every supported primitive through the actual browser STL export.
  await page.locator("#inner-width").fill("40");
  for (const shape of ["box","cylinder","cone","sphere","hex-prism","tri-prism","hollow-cylinder","rectangular-tube"]) {
    await page.locator("#shape").selectOption(shape);
    await page.waitForFunction(() => (document.querySelector("#preview-caption")?.textContent || "").length > 0);
    const nextDownload = page.waitForEvent("download", { timeout: 10000 });
    await page.locator("#export-stl").click();
    const file = await nextDownload;
    const source = await fs.readFile(await file.path(), "utf8");
    const blocks = source.split(/(?=facet normal)/).filter(block => block.startsWith("facet normal"));
    if (!blocks.length) throw new Error(shape + " produced no STL facets.");
    for (const block of blocks) {
      const points = block.split(String.fromCharCode(10))
        .map(line => line.trim())
        .filter(line => line.startsWith("vertex "))
        .map(line => line.split(" ").filter(Boolean).slice(1).map(Number));
      if (points.length !== 3 || points.some(point => point.length !== 3 || point.some(value => !Number.isFinite(value)))) {
        throw new Error(shape + " produced malformed or non-finite STL vertices.");
      }
      const u=points[1].map((value,i)=>value-points[0][i]), w=points[2].map((value,i)=>value-points[0][i]);
      const area2=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);
      if (!(area2 > 0)) throw new Error(shape + " produced a zero-area STL facet.");
    }
    // Each exported primitive must be a closed, consistently wound 2-manifold.
    const edgeUse = new Map();
    const pointKey = point => point.join(",");
    for (const block of blocks) {
      const points = block.split(String.fromCharCode(10))
        .map(line => line.trim())
        .filter(line => line.startsWith("vertex "))
        .map(line => line.split(" ").filter(Boolean).slice(1).map(Number));
      for (let i=0;i<3;i++) {
        const from=pointKey(points[i]), to=pointKey(points[(i+1)%3]);
        const key=[from,to].sort().join("|");
        const edge=edgeUse.get(key)||{count:0,direction:0};
        edge.count++;
        edge.direction += from < to ? 1 : -1;
        edgeUse.set(key,edge);
      }
    }
    const badEdges=[...edgeUse.values()].filter(edge=>edge.count!==2 || edge.direction!==0);
    if (badEdges.length) throw new Error(shape + " STL is not a consistently wound closed manifold: " + badEdges.length + " bad edges.");
  }

  // DXF export must contain valid ASCII 3DFACE entities for the selected mesh.
  await page.evaluate(() => { window.__paidDownloadBlobs = []; });
  await page.locator("#export-dxf").click();
  const dxf = await page.evaluate(async () => {
    const blobs = window.__paidDownloadBlobs || [];
    if (!blobs.length) throw new Error("DXF export did not create a downloadable Blob.");
    return await blobs[blobs.length - 1];
  });
  if (!dxf.startsWith("0\nSECTION\n2\nENTITIES\n") || !dxf.trimEnd().endsWith("0\nEOF")) {
    throw new Error("DXF export is missing the required SECTION/ENTITIES/EOF structure.");
  }
  const dxfEntities = dxf.split(/(?=^0\n3DFACE\n)/m).filter(block => block.startsWith("0\n3DFACE\n"));
  if (dxfEntities.length !== 32) throw new Error("Rectangular tube DXF should contain 32 3DFACE entities, got " + dxfEntities.length);
  for (const entity of dxfEntities) {
    for (const code of ["10","20","30","11","21","31","12","22","32","13","23","33"]) {
      if (!new RegExp("^" + code + "\\n", "m").test(entity)) throw new Error("DXF 3DFACE is missing group code " + code);
    }
  }
  for (const entity of dxfEntities) {
    const pairs = entity.trim().split(/\r?\n/);
    const values = new Map();
    for (let i = 0; i + 1 < pairs.length; i += 2) values.set(pairs[i], pairs[i + 1]);
    const vertex = index => ["X","Y","Z"].map(axis => {
      const groupCode = index === 0 ? ({X:"10",Y:"20",Z:"30"})[axis]
        : index === 1 ? ({X:"11",Y:"21",Z:"31"})[axis]
        : index === 2 ? ({X:"12",Y:"22",Z:"32"})[axis]
        : ({X:"13",Y:"23",Z:"33"})[axis];
      const value = Number(values.get(groupCode));
      if (!Number.isFinite(value)) throw new Error("DXF 3DFACE has a non-finite vertex coordinate at group " + groupCode);
      return value;
    });
    const triangle = [vertex(0), vertex(1), vertex(2)];
    const fourth = vertex(3);
    if (fourth.some((value, axis) => value !== triangle[2][axis])) {
      throw new Error("Triangular DXF 3DFACE must repeat its third vertex as the fourth vertex.");
    }
    const u=triangle[1].map((value,i)=>value-triangle[0][i]), w=triangle[2].map((value,i)=>value-triangle[0][i]);
    const area2=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);
    if (!(area2 > 0)) throw new Error("DXF 3DFACE contains a degenerate triangle.");
  }

  // The local photo-reference feature must not upload the selected file.
  const oversizedImage = Buffer.alloc(8 * 1024 * 1024 + 1, 1);
  await page.locator("#reference-photo").setInputFiles({
    name: "oversized.png", mimeType: "image/png", buffer: oversizedImage,
  });
  if (!(await page.locator("#studio-status").innerText()).includes("8 MB or smaller")) {
    throw new Error("Photo overlay did not enforce its 8 MB local-file limit.");
  }
  if (await page.locator("#reference-photo").inputValue()) {
    throw new Error("Oversized reference image was not cleared from the file input.");
  }
  if (nonGetRequests.length) throw new Error("Photo/model page issued a non-GET network request: " + nonGetRequests.join("; "));
  if (errors.length) throw new Error("Browser errors: " + errors.join("; "));
  console.log("PASS: rectangular tube topology and invalid-dimension checks; all eight model types export finite, non-degenerate STL facets.");
} finally {
  await browser.close();
}
