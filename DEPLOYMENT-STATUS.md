# Deployment status

The site source is in the `main` branch. A GitHub Actions workflow is configured at `.github/workflows/deploy-pages.yml` to deploy the root directory to GitHub Pages.

The deployment is not considered complete until a successful Actions run and a live Pages URL have both been verified. The PDF-to-DXF converter is temporarily unavailable because the required bundled converter file was not retrievable.


## Development verification update (2026-12-09)

- Development-branch workflow #48391321348 passed calculator tests, parametric modeller browser smoke tests, mounting-plate DXF browser smoke tests, offline service-worker behavior, syntax checks, and whitespace checks: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48391321348
- The service-worker install now tolerates an unavailable optional cache asset rather than failing the entire install, and the cache version was advanced to v7.
- This verifies the tested development snapshot only. It does not deploy the site, prove a live GitHub Pages URL, or verify behavior on the user's Android phone or desktop CAD software.
- The PDF-to-DXF converter remains unavailable until its required bundled converter asset is restored and verified.


## Profile allowance and latest development CI (2026-12-09)

- Added an optional 0–100% user-entered profile / chequer-pattern allowance to the steel plate calculator. Flat theoretical mass remains separately visible; adjusted per-plate and batch estimates are additional outputs.
- The allowance is explicitly an estimate entered by the user, not a standardized correction factor or a substitute for manufacturer data.
- The first new test run exposed an invalid overflow-test input. The test was corrected in commit `4b96460a1ac8b66c68a08085541c863f754981ed`.
- Workflow #48393310273 passed calculator tests, browser smoke tests for the parametric modeller and mounting plate DXF, offline service-worker tests, syntax checks, and whitespace checks: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48393310273
- This is development-branch verification only. GitHub Pages deployment, actual Android-device testing, desktop CAD compatibility, and restoration of the PDF-to-DXF converter asset remain outstanding.

## Expanded engineering-tool delivery gates (2026-12-09)

### Gate A: PDF-to-DXF converter restoration

The converter must not be represented as available until its exact bundled asset and licence/provenance are verified. Restoration work must establish:
- the expected asset filename, version, source and integrity hash;
- licence terms permitting the intended browser-side use and redistribution;
- whether conversion runs fully locally/offline or sends document data to a remote service;
- explicit file-size/page-count limits and clear failure messages;
- no silent upload of user drawings or documents;
- valid DXF output that opens in at least two independent CAD viewers.

If the original asset cannot be verified or lawfully redistributed, keep the converter visibly unavailable rather than substituting an unreviewed binary or claiming PDF vector conversion is complete.

### Gate B: engineering calculator quality

For each engineering calculator, maintain separate tests for dimensional correctness, unit conversion, numeric boundaries, invalid input, and output labelling. Engineering estimates must identify assumptions and must not be presented as certified design values. In particular:
- distinguish theoretical flat-plate mass from user-adjusted chequer/profile estimates;
- test density and dimensions with known reference cases;
- test zero, negative, fractional, extremely large and non-finite inputs;
- make rounding and unit basis explicit;
- retain original input values alongside calculated outputs.

Release remains blocked until the live Pages URL is checked, Android layout/input behaviour is tested on a physical device, and generated DXF files are opened in desktop CAD software. CI success alone is not a deployment or field-compatibility sign-off.
