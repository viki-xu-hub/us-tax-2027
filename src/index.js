import federal from "../data/federal-2027.json" with { type: "json" };
import stateDataset from "../data/states-2027.json" with { type: "json" };

/** @typedef {"single" | "married" | "head" | "separate"} FilingStatus */
/** @typedef {"2027-rule" | "2026-held"} RuleStatus */

export const TAX_YEAR = federal.year;
export const FILING_STATUSES = Object.freeze(["single", "married", "head", "separate"]);

/** Raw federal JSON, kept available for data-only consumers. */
export const federalData2027 = federal;

/** Raw state dataset. Its rows are under `states` and its scope is under `meta`. */
export const stateData2027 = stateDataset;

const FILING_STATUS_SET = new Set(FILING_STATUSES);

function assertFilingStatus(filingStatus) {
  if (!FILING_STATUS_SET.has(filingStatus)) {
    throw new TypeError(
      `Unknown filing status "${String(filingStatus)}". Use one of: ${FILING_STATUSES.join(", ")}.`,
    );
  }
  return filingStatus;
}

function nonNegativeNumber(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
  return Math.max(0, value);
}

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function bracketFor(taxableIncome, filingStatus) {
  const brackets = federal.ordinaryBrackets[filingStatus];
  let chosen = brackets[0];
  for (const bracket of brackets) {
    if (taxableIncome > bracket.from) chosen = bracket;
  }
  return chosen;
}

/**
 * Federal ordinary-income tax for tax year 2027 on a taxable-income amount.
 * Inputs are annual dollars; the result is rounded to cents.
 *
 * @param {number} taxableIncome Income after the standard or itemized deduction.
 * @param {FilingStatus} [filingStatus="single"]
 * @returns {number}
 */
export function ordinaryFederalTax2027(taxableIncome, filingStatus = "single") {
  assertFilingStatus(filingStatus);
  const income = nonNegativeNumber(taxableIncome, "taxableIncome");
  const bracket = bracketFor(income, filingStatus);
  const tax = bracket.baseTaxAtFrom + ((income - bracket.from) * bracket.ratePct) / 100;
  return roundMoney(tax);
}

/**
 * Marginal ordinary-income rate, in percent, on the last dollar of taxable income.
 * At an exact bracket boundary this is the rate that applied to the last dollar,
 * matching the rate schedule.
 *
 * @param {number} taxableIncome Income after the standard or itemized deduction.
 * @param {FilingStatus} [filingStatus="single"]
 * @returns {number} 10, 12, 22, 24, 32, 35, or 37
 */
export function marginalFederalRate2027(taxableIncome, filingStatus = "single") {
  assertFilingStatus(filingStatus);
  const income = nonNegativeNumber(taxableIncome, "taxableIncome");
  return bracketFor(income, filingStatus).ratePct;
}

/**
 * 2027 standard deduction, including the age/blind additions and the dependent rule.
 * Each true age/blind condition counts as one box. Spouse boxes are accepted only
 * for married filing jointly.
 *
 * @param {object} [input]
 * @param {FilingStatus} [input.filingStatus="single"]
 * @param {boolean} [input.age65OrOlder=false]
 * @param {boolean} [input.blind=false]
 * @param {boolean} [input.spouseAge65OrOlder=false]
 * @param {boolean} [input.spouseBlind=false]
 * @param {boolean} [input.dependent=false]
 * @param {number} [input.earnedIncome=0]
 * @returns {{base: number, additional: number, total: number, boxes: number, perBox: number, regular: number}}
 */
export function standardDeduction2027({
  filingStatus = "single",
  age65OrOlder = false,
  blind = false,
  spouseAge65OrOlder = false,
  spouseBlind = false,
  dependent = false,
  earnedIncome = 0,
} = {}) {
  assertFilingStatus(filingStatus);

  if (filingStatus !== "married" && (spouseAge65OrOlder || spouseBlind)) {
    throw new TypeError("Spouse age/blind conditions apply only to married filing jointly.");
  }

  const boxes = [age65OrOlder, blind, spouseAge65OrOlder, spouseBlind].filter(Boolean).length;
  const perBox = federal.additionalStandardDeductionPerCondition[filingStatus];
  const regular = federal.standardDeduction[filingStatus];
  const income = nonNegativeNumber(earnedIncome, "earnedIncome");

  const base = dependent
    ? Math.min(
        regular,
        Math.max(
          federal.dependentStandardDeduction.minimum,
          income + federal.dependentStandardDeduction.earnedIncomeAddition,
        ),
      )
    : regular;
  const additional = boxes * perBox;

  return {
    base: roundMoney(base),
    additional: roundMoney(additional),
    total: roundMoney(base + additional),
    boxes,
    perBox,
    regular,
  };
}

/**
 * Employee-side FICA for annual wages under 2027 rules. This is the annual tax
 * liability by filing status: 6.2% Social Security up to $192,300, 1.45%
 * Medicare on all wages, and 0.9% Additional Medicare above the status threshold.
 * Employer payroll withholding can use a different Additional Medicare threshold.
 *
 * @param {number} grossWages Annual Medicare wages.
 * @param {FilingStatus} [filingStatus="single"]
 * @returns {{socialSecurity: number, medicare: number, additionalMedicare: number, total: number}}
 */
export function employeeFicaTax2027(grossWages, filingStatus = "single") {
  assertFilingStatus(filingStatus);
  const wages = nonNegativeNumber(grossWages, "grossWages");
  const fica = federal.fica;
  const socialSecurity =
    (Math.min(wages, fica.socialSecurityWageBase) * fica.socialSecurityRatePct) / 100;
  const medicare = (wages * fica.medicareRatePct) / 100;
  const additionalMedicare =
    (Math.max(0, wages - fica.additionalMedicareThresholds[filingStatus]) *
      fica.additionalMedicareRatePct) /
    100;

  return {
    socialSecurity: roundMoney(socialSecurity),
    medicare: roundMoney(medicare),
    additionalMedicare: roundMoney(additionalMedicare),
    total: roundMoney(socialSecurity + medicare + additionalMedicare),
  };
}

/**
 * One state row from the 2027 snapshot. Accepts lower-case abbreviations.
 *
 * @param {string} abbr Two-letter state postal abbreviation.
 * @returns {object}
 */
export function getState2027(abbr) {
  if (typeof abbr !== "string") throw new TypeError("abbr must be a string.");
  const key = abbr.trim().toUpperCase();
  const state = stateDataset.states.find((row) => row.abbr === key);
  if (!state) {
    throw new RangeError(
      `Unknown state abbreviation "${abbr}". Use one of: ${stateDataset.states.map((row) => row.abbr).join(", ")}.`,
    );
  }
  return { ...state };
}

/**
 * The published $100,000 single-filer estimate for one state, with its components.
 *
 * @param {string} abbr Two-letter state postal abbreviation.
 * @returns {{abbr: string, state: string, salary: number, federalIncomeTax: number, employeeFica: number, stateIncomeTax: number, employeePayrollContributions: number, takeHomePay: number, monthlyTakeHome: number, biweeklyTakeHome: number, takeHomeChangeFrom2026: number, ruleStatus: RuleStatus, basis: string, sourceUrl: string}}
 */
export function estimateTakeHome100k2027(abbr) {
  const state = getState2027(abbr);
  return {
    abbr: state.abbr,
    state: state.name,
    salary: stateDataset.meta.salary,
    federalIncomeTax: stateDataset.meta.federalIncomeTax,
    employeeFica: stateDataset.meta.employeeFica,
    stateIncomeTax: state.stateIncomeTax,
    employeePayrollContributions: state.employeePayrollContributions,
    takeHomePay: state.takeHomePay,
    monthlyTakeHome: state.monthlyTakeHome,
    biweeklyTakeHome: state.biweeklyTakeHome,
    takeHomeChangeFrom2026: state.takeHomeChangeFrom2026,
    ruleStatus: state.ruleStatus,
    basis: state.basis,
    sourceUrl: state.sourceUrl,
  };
}
