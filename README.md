# 2027 US Tax Data & Formulas

**2027 federal income-tax formulas and a sourced 50-state take-home pay snapshot — zero dependencies, plain ESM and JSON.**

`us-tax-2027` is a small JavaScript library and data package for developers, writers and finance bloggers who need reproducible 2027 numbers without an API call. It covers:

- 2027 federal ordinary-income brackets for all four filing statuses
- 2027 standard-deduction rules, including age/blind additions and the dependent rule
- Employee Social Security and Medicare for 2027, including Additional Medicare
- A 50-state snapshot (not DC) of state income tax, employee payroll contributions and take-home pay on a $100,000 single-filer salary

**Data status:** in the 2026-12-13 state snapshot, 32 states had 2027 figures published or fixed in law, while 18 were still using 2026 figures as placeholders pending 2027 publication. Every state row carries `ruleStatus`, `basis` and `sourceUrl`, so you can filter or label it honestly.

This package is maintained alongside [Paycheck Calculator](https://www.paycheckscalculator.org/). The state snapshot comes from its [2027 $100,000 take-home pay report](https://www.paycheckscalculator.org/take-home-pay-100k-by-state), and each row links to the agency source used for that state.

## Quick start

Requires Node.js 20.10 or newer. There is nothing to install.

```bash
cd us-tax-2027
node examples/take-home-100k.mjs
npm test
```

```js
import {
  ordinaryFederalTax2027,
  standardDeduction2027,
  employeeFicaTax2027,
  estimateTakeHome100k2027,
} from "./src/index.js";

const deduction = standardDeduction2027({ filingStatus: "single" });
const federalTax = ordinaryFederalTax2027(100000 - deduction.total, "single");
const fica = employeeFicaTax2027(100000, "single");

console.log(federalTax); // 12889.5
console.log(fica.total); // 7650
console.log(estimateTakeHome100k2027("TX").takeHomePay); // 79461
console.log(estimateTakeHome100k2027("CA").ruleStatus); // "2026-held"
```

The example prints:

```text
2027 US 50-State Income Tax and Take-Home Pay Dataset — as of 2026-12-13
Single filer, $100,000 wages, standard deduction only

TX |  $79,461 take-home | state tax      $0.00 | payroll    $0.00 | 2027-rule
FL |  $79,461 take-home | state tax      $0.00 | payroll    $0.00 | 2027-rule
CA |  $73,150 take-home | state tax  $4,910.86 | payroll $1,400.00 | 2026-held
OR |  $71,609 take-home | state tax  $7,151.63 | payroll  $700.00 | 2026-held
```

To use it from another project, install this repository as a git dependency with `npm install github:viki-xu-hub/us-tax-2027`, or copy `src/` and `data/` into your project. TypeScript declarations ship in [`src/index.d.ts`](src/index.d.ts).

## What is in the box

| Path | What it contains |
| --- | --- |
| [`data/federal-2027.json`](data/federal-2027.json) | IRS 2027 brackets, standard-deduction amounts and FICA constants, with source URLs |
| [`data/states-2027.json`](data/states-2027.json) | 50 ranked state rows plus snapshot metadata, assumptions and status counts |
| [`src/index.js`](src/index.js) | Zero-dependency ESM helpers over the JSON |
| [`src/index.d.ts`](src/index.d.ts) | TypeScript types for the helpers and data |
| [`examples/take-home-100k.mjs`](examples/take-home-100k.mjs) | Small runnable example |
| [`DATA_SOURCES.md`](DATA_SOURCES.md) | Where every field comes from, what was verified, and the limits |
| [`test/`](test) | Node's built-in test suite (`npm test`) |

The package exports both `federalData2027` and `stateData2027`. The latter has `stateData2027.states` (the 50 rows) and `stateData2027.meta` (salary, filing status, counts, caveats and source links).

## API

| Function | Returns |
| --- | --- |
| `ordinaryFederalTax2027(taxableIncome, filingStatus?)` | Federal ordinary-income tax in dollars, rounded to cents. `filingStatus` defaults to `"single"`. |
| `marginalFederalRate2027(taxableIncome, filingStatus?)` | Marginal rate in percent on the last dollar of taxable income. |
| `standardDeduction2027(input?)` | `{ base, additional, total, boxes, perBox, regular }`. Supports age 65+, blindness and the dependent rule. |
| `employeeFicaTax2027(grossWages, filingStatus?)` | `{ socialSecurity, medicare, additionalMedicare, total }` in dollars. |
| `getState2027(abbr)` | A copy of one state row. Accepts lower-case or padded abbreviations. |
| `estimateTakeHome100k2027(abbr)` | The $100,000 estimate with its federal, FICA, state and payroll components. |

Filing statuses are `"single"`, `"married"` (joint), `"head"` (head of household) and `"separate"` (married filing separately). Invalid inputs throw a `TypeError` or `RangeError`.

### Federal examples

```js
import {
  employeeFicaTax2027,
  marginalFederalRate2027,
  ordinaryFederalTax2027,
  standardDeduction2027,
} from "./src/index.js";

ordinaryFederalTax2027(83400, "single"); // 12889.5
marginalFederalRate2027(83400, "single"); // 22
employeeFicaTax2027(300000, "single");
// { socialSecurity: 11922.6, medicare: 4350, additionalMedicare: 900, total: 17172.6 }

standardDeduction2027({
  filingStatus: "married",
  age65OrOlder: true,
  spouseAge65OrOlder: true,
}).total; // 36600

standardDeduction2027({ dependent: true, earnedIncome: 1000 }).total; // 1500
```

The standard-deduction additions are per checkbox: age 65+ and blindness each count once for the filer, and for a spouse on a joint return. A dependent's base deduction is the greater of `$1,400` or earned income plus `$500`, capped at the regular standard deduction. The age/blind additions are then added.

### State examples

```js
import { getState2027, stateData2027 } from "./src/index.js";

getState2027("TX");
// { abbr: "TX", stateIncomeTax: 0, takeHomePay: 79461, ruleStatus: "2027-rule", ... }

const pending2027 = stateData2027.states
  .filter((state) => state.ruleStatus === "2026-held")
  .map((state) => state.abbr);
// ["AK", "AR", "CA", "GA", "ID", "IL", "LA", "MD", "MI", "ND", "OH", "OR", "RI", "SC", "UT", "VT", "WI", "WV"]
```

### What `states-2027.json` measures

Every row uses the same controlled scenario: one filer, **$100,000 in wages**, single, standard deduction only, no dependents, no pre-tax benefits and no local income tax. Take-home pay is:

```text
$100,000
  − $12,889.50 federal income tax
  −  $7,650.00 employee Social Security and Medicare
  − state income tax for the state
  − employee state payroll contributions for the state
= take-home pay for the year
```

The snapshot rounds take-home pay to the nearest dollar; the tax and contribution components are stored in dollars and cents. `monthlyTakeHome` and `biweeklyTakeHome` are the rounded annual take-home figure divided by 12 and 26.

Each row includes:

- `rank` — 1 is the highest take-home pay; tied states share a rank
- `abbr`, `name`, `hasWageIncomeTax`
- `stateIncomeTax`, `employeePayrollContributions` and `payrollContributionLabel`
- `effectiveStateIncomeTaxRatePct` — state income tax divided by the $100,000 salary
- `effectiveStateAndPayrollRatePct` — state income tax plus employee payroll contributions, divided by salary
- `takeHomePay`, `monthlyTakeHome`, `biweeklyTakeHome`
- `takeHome2026`, `takeHomeChangeFrom2026`
- `ruleStatus`, `basis`, `sourceUrl`

`effectiveStateIncomeTaxRatePct` is an **effective rate at this one salary**, not a statutory top marginal rate. A flat state with a large deduction can show a lower effective rate than a graduated state's top rate.

`ruleStatus` has two values:

- **`2027-rule`** — the state had published its 2027 figures, or state law fixes them without an annual adjustment, as of 2026-12-13.
- **`2026-held`** — at least one 2027 figure was still unpublished, so the 2026 amount stands in. These are placeholders, not official 2027 figures. The **18** states were AK, AR, CA, GA, ID, IL, LA, MD, MI, ND, OH, OR, RI, SC, UT, VT, WI and WV.

Some 2027 numbers will move when states publish inflation-adjusted brackets or revenue-triggered cuts. Check `ruleStatus` and `sourceUrl` before quoting a row as final 2027 law.

### What is not included

These are estimates for software and data work, **not tax advice**. The package does not handle local income taxes (for example, Maryland counties, Indiana counties, New York City and many Ohio cities), credits, itemized deductions, capital gains, the net investment income tax, pre-tax retirement or HSA contributions, dependents, self-employment tax, other income, or underpayment penalties. It also does not reproduce payroll withholding tables. For a full estimate on your own inputs, use a calculator that handles those details.

## Sources and verification

- Federal brackets: [IRS Revenue Procedure 2026-35](https://www.irs.gov/pub/irs-drop/rp-26-35.pdf), released with [IR-2026-133](https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts) on November 5, 2026. The test suite checks every bracket base against the published tables.
- 2027 Social Security wage base: [$192,300 according to the SSA](https://www.ssa.gov/oact/cola/cbb.html).
- Additional Medicare thresholds: [IRS Topic No. 560](https://www.irs.gov/taxtopics/tc560).
- State snapshot: the [published report](https://www.paycheckscalculator.org/take-home-pay-100k-by-state) and its [2027 CSV](https://www.paycheckscalculator.org/reports/take-home-100k-2027/take-home-pay-100k-by-state-2027.csv), retrieved December 21, 2026 and dated December 13, 2026. Each row's `sourceUrl` is the agency page cited by the report.

See [`DATA_SOURCES.md`](DATA_SOURCES.md) for the field mapping, verification notes and refresh checklist. Found a rate that has changed? Open an issue with the official source and effective date.

## More 2027 tax tools

The [2027 take-home pay report](https://www.paycheckscalculator.org/take-home-pay-100k-by-state) has the ranking charts, per-state notes and the original CSV behind the state rows. For a different salary, filing status or state, use the free [paycheck calculator](https://www.paycheckscalculator.org/) or read the [2027 federal tax brackets](https://www.paycheckscalculator.org/2027-tax-brackets) and [2027 standard deduction](https://www.paycheckscalculator.org/2027-standard-deduction) guides.

If you use this dataset in an article, chart or project, a link back is appreciated but not required. Corrections and focused pull requests are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

[MIT](LICENSE)
