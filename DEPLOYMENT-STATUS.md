# Deployment status

The site source is in the `main` branch. A GitHub Actions workflow is configured at `.github/workflows/deploy-pages.yml` to deploy the root directory to GitHub Pages.

The deployment is not considered complete until a successful Actions run and a live Pages URL have both been verified. The PDF-to-DXF converter is temporarily unavailable because the required bundled converter file was not retrievable.


## Development verification update (2026-12-09)

- Development-branch workflow #48391321348 passed calculator tests, parametric modeller browser smoke tests, mounting-plate DXF browser smoke tests, offline service-worker behavior, syntax checks, and whitespace checks: https://github.com/willysmith242-hub/PaiD-Digital-Toolbox-Site/actions/runs/48391321348
- The service-worker install now tolerates an unavailable optional cache asset rather than failing the entire install, and the cache version was advanced to v7.
- This verifies the tested development snapshot only. It does not deploy the site, prove a live GitHub Pages URL, or verify behavior on the user's Android phone or desktop CAD software.
- The PDF-to-DXF converter remains unavailable until its required bundled converter asset is restored and verified.
