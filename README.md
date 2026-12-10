# PaiD Digital Toolbox — Public Website

**PaiD Tools for all.**

This repository contains the public website version of PaiD Digital Toolbox. The original private project and its backup are kept separate.

## Current contents
- Mobile-friendly toolbox homepage
- Search and category filters
- Unit converter and percentage calculator
- Offline guide and software library
- Third-party resources linked to their official websites
- PDF-to-DXF beta interface and a build step that bundles the converter locally
- Dimension-driven 3D starter modeller and 2D mounting-plate DXF sketch

## PDF-to-DXF status
The development branch bundles the open-source `pdf-to-dxf` engine and its PDF worker as local website assets. The tested browser workflow converts representative vector-PDF and curve-PDF fixtures and inspects the generated DXF output. The conversion is intended to run locally in the browser rather than uploading drawings to a conversion service.

The converter remains **beta**. Passing browser tests does not establish compatibility with every PDF or desktop CAD application. Scanned/image-only PDFs may not contain extractable vector paths. Check scale, geometry and units in desktop CAD before relying on an exported drawing. The latest development verification is workflow #48481543595: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48481543595.

## Publish with GitHub Pages
In this repository, open **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, then save. GitHub should display the published URL after deployment completes.

## Privacy and safety
PaiD does not promise third-party tools are free forever. Review the terms and privacy practices of external services before uploading sensitive files. Use official software sources and verify engineering drawings before use.


## Parametric Model Studio

The development branch includes a local, browser-based starter modeller at `modeller.html`. It can create rectangular block, solid cylinder, hollow cylinder/tube, rectangular hollow section, cone, sphere, regular hexagonal prism and equilateral triangular prism meshes from millimetre dimensions, preview the geometry, validate dimension inputs, and export an ASCII STL mesh or an ASCII DXF made of triangulated 3DFACE entities. The tool does not upload model data and does not require an API key or paid service.

The automated Chromium workflow now exercises the modeller on a phone-sized viewport, exports and validates STL meshes for eight primitives, checks their dimensions and triangle counts, rejects invalid dimensions, and reopens the modeller from the service-worker cache while offline. This verifies the browser interaction and STL file structure; it does **not** certify the mesh for manufacturing or replace CAD inspection. The DXF option is a triangulated surface mesh, not editable sketch geometry or a feature-history model. Photo-to-3D conversion, complex parts, assemblies, feature-history editing, and native parametric DWG/DXF export remain future work.

## Mounting Plate Sketch

The development branch includes `plate-sketch.html`, a local 2D layout tool for rectangular mounting plates with two-hole, four-hole or six-hole patterns. Openings can be round holes or horizontal obround slots. It validates hole edge offsets, pattern spacing and slot dimensions, previews the layout, and exports a simple ASCII AutoCAD R12 DXF using circles for round holes and lines plus semicircular arcs for slots. Plate thickness is reference information only and is not modelled in 3D. R12 DXF does not reliably carry drawing units, so confirm millimetres when opening the file in CAD. The browser test checks two- and four-hole circle counts, six-slot line/arc geometry, invalid slot and edge-offset rejection, offline cache inclusion and a phone-sized viewport. This is a drawing aid, not an engineering design or fabrication certification.


## Steel Plate Weight Calculator

The development branch now supports a plate quantity input and reports both the theoretical mass per plate and the total batch mass in kilograms and metric tonnes. It accepts millimetres, centimetres, metres and inches, with carbon steel, stainless steel, aluminium or a custom density. Input and calculated values are checked for invalid, underflowing, overflowing and unsafe quantity values.

The calculation treats the plate as a flat solid rectangular profile. It does not add the raised pattern mass for chequered plate, coatings, cut-outs or fabrication allowances. The result is an estimate only and should be checked against the supplier's certified mass or actual weighing before purchase, transport or lifting. The quantity and batch calculation tests and browser smoke checks passed in GitHub Actions run #48355806458: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48355806458


### Chequered and profiled plate estimates

The steel plate calculator now accepts an optional, user-entered profile / chequer-pattern mass allowance (0–100%). It displays the flat-plate theoretical mass separately from the adjusted estimate so the two are not confused. The allowance is not a manufacturer correction factor; use a supplier's certified unit mass or technical data whenever available. The calculator does not infer the true raised-pattern mass from plate dimensions alone.
