# PaiD Digital Toolbox — Verification Checklist

This checklist distinguishes automated build checks from real user-facing tests. Do not mark a test as passed unless it was actually performed.

## Automated build checks
- [ ] GitHub Actions successfully installs the pinned converter package and Vite.
- [ ] The converter bundle builds and is non-empty.
- [ ] The converter UI and local bundle references are present.
- [ ] The built bundle loads the PDF.js worker from a local asset.

## Automated browser checks
- [x] Chromium smoke test converts generated vector-PDF rectangle and curve fixtures and checks the downloaded DXF entities.
- [x] Phone-sized Chromium smoke test exports and checks block, cylinder, cone, sphere, regular hexagonal prism and equilateral triangular prism STL meshes, including facet counts and dimensional bounds; it also rejects an invalid dimension.
- [x] Chromium registers the service worker, reloads the modeller from its cache, disables network access, and reopens the modeller offline.

## Manual tests — NOT YET VERIFIED
- [ ] The generated DXF opens in a CAD program and its geometry, dimensions, text and scale have been checked.
- [ ] A scanned/image-only PDF fails clearly without producing a misleading result.
- [ ] The exported STL opens in a CAD/mesh application and its units, dimensions, normals and geometry have been inspected.
- [ ] The PWA installs and opens again with Wi-Fi and mobile data turned off.
- [ ] PDF-to-DXF conversion succeeds offline after the required local assets have been cached.
- [ ] Phone-sized and desktop layouts have both been checked on physical devices.


## Parametric Model Studio checks
- [ ] Select **Hollow cylinder / tube** and enter outer diameter, inner diameter and length.
- [ ] Export the STL and confirm the mesh has 288 triangular facets at the default 36 segments for the 60 mm outer × 30 mm inner × 90 mm test dimensions.
- [ ] Confirm the exported bounds are -30 to +30 mm in X/Y and 0 to 90 mm in Z.
- [ ] Set the inner diameter equal to or greater than the outer diameter and confirm export is blocked with a validation message.
- [ ] Open the STL in CAD and inspect the inner wall, outer wall and annular end faces before any engineering use.
- [ ] Select **Rectangular hollow section**, enter outer width/depth, inner width/depth and length; confirm invalid inner dimensions are rejected.
- [ ] Export the default rectangular-section test and confirm 32 facets with bounds X = -50..+50 mm, Y = -30..+30 mm and Z = 0..200 mm.
- [ ] Open the rectangular-section STL in CAD and inspect wall and end-face normals before engineering use.

## Manual browser test
1. Open the deployed HTTPS site in a supported browser after the converter branch has been reviewed and deployed.
2. Open the homepage and wait for all local assets to finish loading.
3. Open the PDF-to-DXF section and choose a small, non-confidential vector PDF containing a few known lines and dimensions.
4. Convert it and confirm a DXF download starts.
5. Open the DXF in LibreCAD, FreeCAD, AutoCAD, or another compatible CAD program.
6. Compare geometry, text and dimensions with the source PDF. The converter preserves PDF points by default; do not assume the output units are millimetres.
7. Reopen the site while online, install/add it to the home screen if the browser offers that option, and allow the service worker to cache required files.
8. Turn off Wi-Fi and mobile data. Reopen the installed site and test the same sample conversion.
9. Record browser/device, result, errors, and whether each feature worked offline.

## Safety and privacy
Use only sample drawings that you are allowed to share. Do not use confidential employer, client, plant, or construction drawings for testing without authorization. Treat generated DXF files as unverified until checked in CAD. Never use unverified conversion output directly for fabrication, construction, or safety-critical work.

## Reporting results
For each test, record one of: **PASS**, **FAIL**, or **NOT TESTED**. A successful GitHub build is not proof that the converter works in a browser, that its geometry is accurate, or that it works offline.


## Steel plate mass calculator
- Automated unit tests: `node --test tests/steel-plate-calculator.test.mjs`.
- The tests cover metric and inch conversion, carbon steel and aluminium densities, zero/negative/non-finite inputs, unsupported units and numeric overflow.
- Browser check: open `steel-plate-calculator.html`, change dimensions, units and material, and confirm mass, area and volume update. Repeat with the custom density option.
- Offline check: load the calculator once online, then disable network and reopen it. This is NOT VERIFIED until physically tested in a supported browser.
- The result is a theoretical rectangular-plate mass estimate, not a structural or fabrication approval.


## Pipe volume calculator
- Automated tests: `node --test tests/pipe-volume-calculator.test.mjs`.
- Covers internal capacity, wall-metal volume, equivalent metric units, invalid wall thickness, invalid inputs and numeric overflow.
- Browser check: open `pipe-volume-calculator.html`, change outside diameter, wall thickness, length and units; verify the displayed internal capacity and wall volume.
- Geometry estimate only. No pressure-rating, flow, structural or code-compliance conclusion is provided.


## Bolt circle calculator
- Automated unit tests: `node --test tests/bolt-circle-calculator.test.mjs`.
- Covers equal angular spacing, coordinate positions, angular offset, chord length, invalid values and immutable output.
- Compare a four-hole 100 mm PCD result with an independent CAD sketch in a real browser.
- Offline operation is NOT VERIFIED until tested in a supported browser with network disabled.
- Geometry only; no flange design, edge-distance, bolt-selection, load, stress or code-compliance checks.

## Latest automated evidence (2026-12-08)

The calculator workflow completed successfully on commit `7fbd62a44b0e35d010b5314eac0f5b34333146e6`:
- Calculator tests: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48125601480

This workflow result is evidence for the calculator checks it actually ran. It does not close the manual CAD interoperability, physical-device, or offline verification items above. Do not use calculator or CAD output for fabrication or safety-critical work without independent engineering checks.


## Latest branch verification (2026-12-08, current development head)

The browser smoke and calculator workflow passed on the current development commit `e689c33f521cd084598a0647c11d23a7805afa18`:
- Modeller browser smoke and calculator tests, run #48131679513: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48131679513

The browser smoke includes phone-sized layout checks, service-worker cache/reopen with network disabled, converter fixture checks, and STL mesh geometry/topology checks as implemented by that workflow. Manual CAD application inspection and physical-device checks remain NOT VERIFIED. Do not treat CI as fabrication approval.


## Rectangular hollow-section STL topology smoke test (2026-12-08)

The browser smoke test now splits the exported STL into individual facet blocks, requires exactly 32 facets, requires exactly three vertices per facet, rejects zero-area triangles, and checks that every undirected edge appears exactly twice with opposite directions. This prevents an empty facet parse from silently passing the manifold check.

The corrected smoke test passed in GitHub Actions run #48134380940 on commit `142b009365ffb78c31ea0798a7829e723c0de504`: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48134380940

Manual CAD inspection and physical-device validation remain NOT VERIFIED. The automated mesh check is not fabrication certification.


## Browser smoke-test CI (2026-12-08)

The modeller browser smoke test is now part of the development-branch GitHub Actions workflow. It launches Chromium on Ubuntu 24.04, serves the static modeller, checks the 390px mobile viewport, validates the rectangular-tube STL topology, rejects invalid inner dimensions, and exports each of the eight supported model types while checking facet vertex finiteness and non-zero area.

The first attempt used an unsupported Ubuntu 26.04 runner and failed during Playwright dependency installation. The workflow was pinned to Ubuntu 24.04. The corrected run #48141032136 passed on commit `89ab4903851f422d959c91edcf9e61540a69a822`: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48141032136

This is automated browser/export coverage, not physical-device verification or a guarantee that exported meshes satisfy fabrication, structural, or regulatory requirements.


## Service-worker offline behavior tests (2026-12-08)

Added deterministic Node tests for the service worker's fetch strategy. The tests verify that page navigations prefer the network and refresh the cache, offline navigation falls back to a cached page and then the offline guide, and static assets use cache-first behavior while caching successful network responses.

The service-worker test and calculator workflow passed in GitHub Actions run #48150183534 on commit `0696db87deaf9d4cce0859acd784eb84e7451c0e`: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48150183534

This verifies the fetch-handler behavior under mocked service-worker APIs. It does not replace testing in Chrome/Android with the device actually offline, nor does it prove every cached third-party or browser-specific asset will work offline.


## Mounting Plate Sketch DXF structural checks (2026-12-09)

The Chromium browser smoke test now parses every downloaded R12 DXF export as group-code/value pairs. It checks the ENTITIES section and EOF marker, verifies that each LINE has finite start/end coordinates, each CIRCLE and ARC has finite centre/radius/angle data and a positive radius, and requires every entity to have a layer. The smoke test exercises the default 2-hole layout, 4-hole and 8-hole layouts, and the 6-slot layout, in addition to invalid slot and edge-offset rejection.

A passing browser test verifies the file structure and the expected geometric entity types/counts. It does not prove compatibility with every CAD package or certify dimensions for fabrication. Opening the exported file in a desktop CAD application remains a manual, NOT YET VERIFIED check.
