# Deployment status

## Current release position

**Development verification: passed for the latest PDF-to-DXF / modeller snapshot. Public release: not yet verified.**

The development branch is `development/2026-12-07-parallel`. The public site deployment workflow remains configured to deploy from `main`; no production deployment was triggered by this development work.

### Latest verified development run

- Workflow #48481543595 passed on commit `cd17c230f3024e9e83bf6f250df47c9298bf657f`: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48481543595
- Verified calculator build and tests, vector-PDF conversion smoke tests, curve-PDF conversion smoke tests, parametric modeller browser tests, plate-sketch browser tests, generated DXF Blob structure, and patch checks.
- The modeller test validates exported STL mesh structure and checks triangulated DXF entities. The PDF-to-DXF browser tests exercise local conversion cases.
- These results verify the tested CI environment only. They do not establish compatibility with every PDF, physical Android devices, or desktop CAD applications.

### What is usable after release checks

- Unit conversion and percentage calculator.
- Pipe-volume, bolt-circle and steel-plate calculators.
- Parametric modeller and mounting-plate sketch with local export.
- Offline guide and software library.
- PDF-to-DXF beta for the tested vector-PDF cases, with its documented file limits and failure handling.

### Remaining release gates

1. Verify GitHub Pages configuration and the live URL, then run a production deployment through the existing `main` deployment workflow. The development branch has not been published.
2. Test navigation, form entry, downloads and offline behaviour on a physical Android phone.
3. Open representative STL/DXF exports in desktop CAD software and check units, scale and geometry.
4. Test additional real-world vector PDFs and scanned/image-only PDFs. Do not promise vector extraction from scanned pages.
5. Keep the PDF-to-DXF feature labelled beta until broader document and CAD compatibility has been demonstrated.

### Engineering-use warning

Calculator outputs are estimates, not certified design values. In particular, flat-plate mass does not automatically include raised chequer pattern mass. The user-entered profile allowance is only an estimate. Confirm dimensions, material grade, density and supplier data before fabrication, lifting or purchasing.

### Safety and privacy

- PDF conversion and modelling are intended to run locally in the browser. The browser smoke tests check that the tested workflows do not issue unexpected non-GET requests.
- Do not upload confidential project drawings to third-party tools.
- Do not use exported geometry as fabrication approval without checking it in CAD and against the controlling engineering documents.


## Development preview artifact (2026-12-10)

A separate development-only packaging workflow has now been added. It runs on pushes to `development/2026-12-07-parallel` and does not deploy GitHub Pages or touch `main`.

- Preview build: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48487419598
- Result: **success** on commit `dd9a520d940c08a553e8fd6754110372b72776ea`.
- Artifact: `PaiD-Digital-Toolbox-development-preview` (ZIP, 1,200,067 bytes).
- Artifact expires: 2026-12-24.
- SHA-256: `d2db666e1df409da066c6dba0d5349533236e6fb4773f02608b85da8d9d80b56`.

Download the artifact from the workflow run's Artifacts section while signed in to GitHub. This is a development preview, not a public production release. Physical Android and desktop CAD checks remain outstanding.
