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

## PDF-to-DXF status
The feature is being integrated on the separate `feature/pdf-dxf-engine` branch. The build workflow installs the open-source `pdf-to-dxf` package and bundles the engine and its PDF worker as local website assets. This is intended to avoid uploading selected drawings to a conversion service.

A successful bundle build does **not** prove the converter works correctly in a browser or that the output is accurate. The converter is not considered verified until a real vector PDF is converted, the DXF opens in CAD, and scale/geometry are checked. Scanned/image-only PDFs may not contain extractable vector paths.

## Publish with GitHub Pages
In this repository, open **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, then save. GitHub should display the published URL after deployment completes.

## Privacy and safety
PaiD does not promise third-party tools are free forever. Review the terms and privacy practices of external services before uploading sensitive files. Use official software sources and verify engineering drawings before use.


## Parametric Model Studio

The development branch includes a local, browser-based starter modeller at `modeller.html`. It can create rectangular block, solid cylinder, hollow cylinder/tube, rectangular hollow section, cone, sphere, regular hexagonal prism and equilateral triangular prism meshes from millimetre dimensions, preview the geometry, validate dimension inputs, and export an ASCII STL file. The tool does not upload model data and does not require an API key or paid service.

The automated Chromium workflow now exercises the modeller on a phone-sized viewport, exports and validates STL meshes for eight primitives, checks their dimensions and triangle counts, rejects invalid dimensions, and reopens the modeller from the service-worker cache while offline. This verifies the browser interaction and STL file structure; it does **not** certify the mesh for manufacturing or replace CAD inspection. Photo-to-3D conversion, complex parts, assemblies, feature-history editing, and native DWG/DXF export remain future work.
