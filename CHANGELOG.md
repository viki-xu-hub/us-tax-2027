# Changelog

All notable changes to the data or the JavaScript API are recorded here.

## 1.0.0 — 2026-12-21

- Initial release.
- Federal 2027 ordinary brackets, standard deduction rules, FICA wage base and Additional Medicare thresholds.
- 50-state `$100,000` single-filer snapshot: state income tax, employee payroll contributions and take-home pay.
- Each state row carries `ruleStatus`, `basis` and `sourceUrl`; 18 rows are explicitly marked `2026-held` as of 2026-12-13.
- Zero-dependency ESM API with Node's built-in test runner and a runnable example.
