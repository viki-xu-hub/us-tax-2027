# Data sources and verification notes

The package is intentionally small. This file records where the numbers come from and what a consumer should not infer from them.

## Federal data

Checked on **2026-12-21** against primary sources:

| Field group | Primary source | Verification note |
| --- | --- | --- |
| `ordinaryBrackets`, `standardDeduction`, `additionalStandardDeductionPerCondition`, `dependentStandardDeduction` | [IRS Revenue Procedure 2026-35](https://www.irs.gov/pub/irs-drop/rp-26-35.pdf) | All four ordinary-income tables, the four standard-deduction amounts, the $1,700/$2,100 age-or-blind additions and the $1,400/$500 dependent rule were compared with the PDF. The test suite checks every bracket base and rate. |
| Plain-language summary | [IR-2026-133, November 5, 2026](https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts) | Used as a second federal source for the standard deduction and bracket thresholds. |
| `fica.socialSecurityWageBase` | [SSA, Contribution and Benefit Base](https://www.ssa.gov/oact/cola/cbb.html) | The 2027 wage base is $192,300 and the employee OASDI rate is 6.2%. |
| `fica.additionalMedicareThresholds` | [IRS Topic No. 560](https://www.irs.gov/taxtopics/tc560) | $250,000 married filing jointly, $125,000 married filing separately, $200,000 for all other taxpayers. The 0.9% rate is in `data/federal-2027.json`. |

Tax brackets apply to **federal taxable income**, after the standard or itemized deduction. They are not payroll withholding tables. State tax is not included in `ordinaryFederalTax2027`.

## State data

The 50 rows in `data/states-2027.json` are a direct structured transformation of the CSV published with the [2027 $100,000 take-home pay report](https://www.paycheckscalculator.org/take-home-pay-100k-by-state):

- Report: <https://www.paycheckscalculator.org/take-home-pay-100k-by-state>
- CSV: <https://www.paycheckscalculator.org/reports/take-home-100k-2027/take-home-pay-100k-by-state-2027.csv>
- Snapshot date in the source: **2026-12-13**
- Retrieved and checked: **2026-12-21**

The report's method is full-year tax owed for a single filer with $100,000 in wages, using the standard deduction, no dependents, no pre-tax benefits and no local income tax. State income tax uses each state's own deductions, exemptions and brackets; employee payroll contributions use the maximum employee share where the law sets a cap. Take-home pay is the salary minus federal income tax, employee FICA, state income tax and those payroll contributions.

Mapping from the source CSV to the JSON:

| CSV column | JSON field |
| --- | --- |
| `rank` | `rank` |
| `state`, `abbr` | `name`, `abbr` |
| `state_income_tax` | `stateIncomeTax` |
| `employee_contributions` | `employeePayrollContributions` |
| `take_home_2027` | `takeHomePay` |
| `monthly`, `biweekly` | `monthlyTakeHome`, `biweeklyTakeHome` |
| `take_home_2026` | `takeHome2026` |
| `change_from_2026` | `takeHomeChangeFrom2026` |
| `state_figures` | `ruleStatus` (`2027` → `2027-rule`; `2026 held` → `2026-held`) |
| `basis`, `source` | `basis`, `sourceUrl` |

Additional fields are calculated directly from those columns: `hasWageIncomeTax` is true when state income tax at this scenario is above zero; `effectiveStateIncomeTaxRatePct` is `stateIncomeTax ÷ $100,000 × 100`, rounded half-up to two decimals; `effectiveStateAndPayrollRatePct` does the same with state income tax plus employee payroll contributions. `payrollContributionLabel` is the human label for the contribution in the report's source table.

### Status is part of the data

- **`2027-rule`** — the state had published its 2027 figures, or the law fixes them without an annual adjustment, as of 2026-12-13.
- **`2026-held`** — at least one 2027 figure was still unpublished at that date, so the 2026 amount is used as a placeholder for the 2027 estimate.

The 18 `2026-held` states are AK, AR, CA, GA, ID, IL, LA, MD, MI, ND, OH, OR, RI, SC, UT, VT, WI and WV. **Do not present a held row as an official 2027 figure.** Some will change after inflation updates or revenue-triggered cuts; the report's methodology section explains the possible direction and range. Always check `basis` and `sourceUrl` before quoting a single state.

The report lists the agency source per row in `sourceUrl`. We did not add a second, independent verification of all 50 state calculations; this package is a transparent redistribution of that sourced snapshot, with tests that guard its internal arithmetic and transformation.

### Scope limits

- No local income taxes (for example Maryland and Indiana counties, New York City and many Ohio cities).
- No credits, itemized deductions, capital gains, net investment income tax, dependents, pre-tax benefits, other income, self-employment tax or underpayment penalties.
- One fixed salary ($100,000) and one filing status (single). State tax at a different salary cannot be computed from this dataset alone.
- `effectiveStateIncomeTaxRatePct` is an effective rate at $100,000, **not** a state's top statutory marginal rate and not a tax rate schedule.
- Not tax, legal or financial advice.

## Refreshing the data

When a state publishes its 2027 figures, update its row in `data/states-2027.json`, change `ruleStatus` to `2027-rule`, update `basis`, `sourceUrl`, amounts and `meta.heldStates`/`meta.statusCounts`/`meta.asOf`, then run:

```bash
npm test
npm run example
```

For a federal change, update `data/federal-2027.json` from the primary source first, then update tests or examples only when the source supports the change. If a new fiscal year is being published, create a new year's file rather than overwriting the existing one. Open an issue for any correction with a link to the official source and its effective date.
