import {
  employeeFicaTax2027,
  estimateTakeHome100k2027,
  ordinaryFederalTax2027,
  standardDeduction2027,
  stateData2027,
} from "../src/index.js";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usd2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const { meta } = stateData2027;
console.log(`${meta.title} — as of ${meta.asOf}`);
console.log("Single filer, $100,000 wages, standard deduction only\n");

for (const abbr of ["TX", "FL", "CA", "OR"]) {
  const estimate = estimateTakeHome100k2027(abbr);
  console.log(
    [
      estimate.abbr.padEnd(2),
      `${usd.format(estimate.takeHomePay).padStart(8)} take-home`,
      `state tax ${usd2.format(estimate.stateIncomeTax).padStart(10)}`,
      `payroll ${usd2.format(estimate.employeePayrollContributions).padStart(8)}`,
      estimate.ruleStatus,
    ].join(" | "),
  );
}

const deduction = standardDeduction2027({ filingStatus: "single" });
const federalTax = ordinaryFederalTax2027(
  100000 - deduction.total,
  "single",
);
const fica = employeeFicaTax2027(100000, "single");

console.log("\nFederal check:");
console.log(`  standard deduction: ${usd.format(deduction.total)}`);
console.log(`  ordinary income tax: ${federalTax.toFixed(2)}`);
console.log(`  employee FICA: ${fica.total.toFixed(2)}`);
console.log(
  `  Texas take-home: ${(100000 - federalTax - fica.total).toFixed(2)} before rounding`,
);
