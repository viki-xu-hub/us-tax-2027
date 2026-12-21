# Contributing

Thanks for checking the numbers. Small, sourced corrections are the most useful contributions.

## Reporting a correction

Open an issue with:

1. The tax year, state or federal figure, and field name.
2. What the value should be and why.
3. A link to the official agency page or PDF, plus the effective date and the date you checked it.

For a state still marked `2026-held`, a newly published 2027 source is especially helpful — include the publication date so `asOf` can be updated accurately.

## Making a pull request

- Update the relevant JSON file, keeping field names and formatting stable.
- Do not change a number without citing the official source in the PR description.
- Set `ruleStatus` to `2027-rule` only when the 2027 figure is published or fixed in law. A placeholder stays `2026-held`.
- Update `meta.asOf`, `meta.heldStates` and both `meta.statusCounts` when the snapshot changes.
- Run `npm test` and `npm run example`.
- Keep the change focused; do not reformat unrelated rows.

By contributing you agree that your contribution is licensed under the repository's [MIT License](LICENSE).
