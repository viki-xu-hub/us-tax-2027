export type FilingStatus = "single" | "married" | "head" | "separate";
export type RuleStatus = "2027-rule" | "2026-held";

export interface FederalBracket {
  from: number;
  ratePct: number;
  baseTaxAtFrom: number;
}

export interface FederalData2027 {
  year: number;
  asOf: string;
  currency: "USD";
  sources: Record<string, { label: string; url: string }>;
  standardDeduction: Record<FilingStatus, number>;
  additionalStandardDeductionPerCondition: Record<FilingStatus, number>;
  dependentStandardDeduction: {
    minimum: number;
    earnedIncomeAddition: number;
    cap: string;
  };
  ordinaryBrackets: Record<FilingStatus, FederalBracket[]>;
  fica: {
    socialSecurityRatePct: number;
    socialSecurityWageBase: number;
    medicareRatePct: number;
    additionalMedicareRatePct: number;
    additionalMedicareThresholds: Record<FilingStatus, number>;
  };
}

export interface StateTaxRow {
  rank: number;
  abbr: string;
  name: string;
  hasWageIncomeTax: boolean;
  stateIncomeTax: number;
  employeePayrollContributions: number;
  payrollContributionLabel: string | null;
  effectiveStateIncomeTaxRatePct: number;
  effectiveStateAndPayrollRatePct: number;
  takeHomePay: number;
  monthlyTakeHome: number;
  biweeklyTakeHome: number;
  takeHome2026: number;
  takeHomeChangeFrom2026: number;
  ruleStatus: RuleStatus;
  basis: string;
  sourceUrl: string;
}

export interface StateMeta2027 {
  title: string;
  taxYear: number;
  asOf: string;
  currency: "USD";
  salary: number;
  filingStatus: "single";
  stateCount: number;
  statusCounts: Record<RuleStatus, number>;
  heldStates: string[];
  federalIncomeTax: number;
  employeeFica: number;
  method: string;
  ruleStatusMeaning: Record<RuleStatus, string>;
  caveats: string[];
  sourceReport: string;
  sourceCsv: string;
}

export interface StateDataset2027 {
  meta: StateMeta2027;
  states: StateTaxRow[];
}

export interface StandardDeductionInput {
  filingStatus?: FilingStatus;
  age65OrOlder?: boolean;
  blind?: boolean;
  spouseAge65OrOlder?: boolean;
  spouseBlind?: boolean;
  dependent?: boolean;
  earnedIncome?: number;
}

export interface StandardDeductionResult {
  base: number;
  additional: number;
  total: number;
  boxes: number;
  perBox: number;
  regular: number;
}

export interface FicaResult {
  socialSecurity: number;
  medicare: number;
  additionalMedicare: number;
  total: number;
}

export interface TakeHomeEstimate {
  abbr: string;
  state: string;
  salary: number;
  federalIncomeTax: number;
  employeeFica: number;
  stateIncomeTax: number;
  employeePayrollContributions: number;
  takeHomePay: number;
  monthlyTakeHome: number;
  biweeklyTakeHome: number;
  takeHomeChangeFrom2026: number;
  ruleStatus: RuleStatus;
  basis: string;
  sourceUrl: string;
}

export const TAX_YEAR: number;
export const FILING_STATUSES: readonly FilingStatus[];
export const federalData2027: FederalData2027;
export const stateData2027: StateDataset2027;

export function ordinaryFederalTax2027(
  taxableIncome: number,
  filingStatus?: FilingStatus,
): number;
export function marginalFederalRate2027(
  taxableIncome: number,
  filingStatus?: FilingStatus,
): number;
export function standardDeduction2027(
  input?: StandardDeductionInput,
): StandardDeductionResult;
export function employeeFicaTax2027(
  grossWages: number,
  filingStatus?: FilingStatus,
): FicaResult;
export function getState2027(abbr: string): StateTaxRow;
export function estimateTakeHome100k2027(abbr: string): TakeHomeEstimate;
