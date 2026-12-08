# Engineering Calculator Acceptance Criteria

- Document each formula, assumption, input unit and output unit.
- Test an independently calculated reference case and meaningful boundary cases.
- Reject missing, malformed, non-finite and overflow inputs.
- Keep rounding to display formatting rather than intermediate calculations.
- Make controls keyboard-accessible and usable on narrow mobile screens.
- State whether outputs are geometric estimates or validated design results.
- Never imply code compliance, structural adequacy, pressure rating or fabrication suitability without separate validation.
- Run automated tests in CI and record real-browser and offline-device checks separately.
- Do not claim offline support until a cached page has been reloaded successfully with the device offline.

A passing unit-test suite does not prove browser compatibility, engineering suitability or offline behavior.