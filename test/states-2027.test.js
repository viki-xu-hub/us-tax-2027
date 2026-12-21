import assert from "node:assert/strict";
import test from "node:test";

import {
  estimateTakeHome100k2027,
  getState2027,
  stateData2027,
} from "../src/index.js";

const { meta, states } = stateData2027;
const row = (abbr) => getState2027(abbr);
const cents = (value) => Math.round(value * 100) / 100;
const expectedHeld = [
  "AK",
  "AR",
  "CA",
  "GA",
  "ID",
  "IL",
  "LA",
  "MD",
  "MI",
  "ND",
  "OH",
  "OR",
  "RI",
  "SC",
  "UT",
  "VT",
  "WI",
  "WV",
];

test("the dataset covers 50 unique states with the documented snapshot metadata", () => {
  assert.equal(states.length, 50);
  assert.equal(new Set(states.map((state) => state.abbr)).size, 50);
  assert.equal(new Set(states.map((state) => state.name)).size, 50);
  assert.ok(!states.some((state) => ["DC", "NYC"].includes(state.abbr)));
  assert.equal(meta.taxYear, 2027);
  assert.equal(meta.asOf, "2026-12-13");
  assert.equal(meta.salary, 100000);
  assert.equal(meta.filingStatus, "single");
  assert.equal(meta.stateCount, 50);
  assert.equal(meta.federalIncomeTax, 12889.5);
  assert.equal(meta.employeeFica, 7650);
  assert.equal(meta.statusCounts["2027-rule"], 32);
  assert.equal(meta.statusCounts["2026-held"], 18);
  assert.deepEqual(meta.heldStates, expectedHeld);
  assert.ok(meta.sourceReport.startsWith("https://"));
  assert.ok(meta.sourceCsv.startsWith("https://"));
});

test("rule status and source fields are complete and consistent", () => {
  for (const state of states) {
    assert.ok(["2027-rule", "2026-held"].includes(state.ruleStatus), state.abbr);
    assert.ok(state.basis.length > 5, state.abbr);
    assert.match(state.sourceUrl, /^https?:\/\//, state.abbr);
    assert.equal(
      state.ruleStatus === "2026-held",
      expectedHeld.includes(state.abbr),
      state.abbr,
    );
  }
  assert.equal(
    states.filter((state) => state.ruleStatus === "2026-held").length,
    meta.statusCounts["2026-held"],
  );
  assert.equal(
    states.filter((state) => state.ruleStatus === "2027-rule").length,
    meta.statusCounts["2027-rule"],
  );
});

test("every row reconciles to the fixed-gross take-home formula", () => {
  for (const state of states) {
    assert.equal(
      state.takeHomePay,
      Math.round(
        100000 - meta.federalIncomeTax - meta.employeeFica - state.stateIncomeTax -
          state.employeePayrollContributions,
      ),
      state.abbr,
    );
    assert.equal(state.monthlyTakeHome, cents(state.takeHomePay / 12), state.abbr);
    assert.equal(state.biweeklyTakeHome, cents(state.takeHomePay / 26), state.abbr);
    assert.equal(
      state.effectiveStateIncomeTaxRatePct,
      cents((state.stateIncomeTax / 100000) * 100),
      state.abbr,
    );
    assert.equal(
      state.effectiveStateAndPayrollRatePct,
      cents(
        ((state.stateIncomeTax + state.employeePayrollContributions) / 100000) * 100,
      ),
      state.abbr,
    );
    assert.equal(state.hasWageIncomeTax, state.stateIncomeTax > 0, state.abbr);
    assert.equal(
      state.takeHome2026 + state.takeHomeChangeFrom2026,
      state.takeHomePay,
      state.abbr,
    );
    if (state.employeePayrollContributions > 0) {
      assert.equal(typeof state.payrollContributionLabel, "string", state.abbr);
      assert.ok(state.payrollContributionLabel.length > 0, state.abbr);
    }
  }
});

test("states without a wage income tax and the highest-tax states match the report", () => {
  assert.deepEqual(
    states
      .filter((state) => !state.hasWageIncomeTax)
      .map((state) => state.abbr)
      .sort(),
    ["AK", "FL", "NH", "NV", "SD", "TN", "TX", "WA", "WY"],
  );
  assert.deepEqual(
    states
      .filter((state) => state.takeHomePay === 79461)
      .map((state) => state.abbr)
      .sort(),
    ["FL", "NH", "NV", "SD", "TN", "TX", "WY"],
  );
  assert.ok(states.slice(0, 7).every((state) => state.rank === 1));
  assert.equal(row("AK").rank, 8);
  assert.equal(row("AK").employeePayrollContributions, 271);
  assert.equal(row("OR").rank, 50);
  assert.equal(row("OR").takeHomePay, 71609);
  assert.equal(row("CA").takeHomePay, 73150);
  assert.equal(row("CA").ruleStatus, "2026-held");
  assert.equal(row("OR").ruleStatus, "2026-held");
});

test("hand-calculated state examples match the snapshot", () => {
  const base = 100000 - 12889.5 - 7650;
  assert.equal(row("TX").takeHomePay, Math.round(base));
  assert.equal(row("NC").takeHomePay, Math.round(base - 87250 * 0.0349));
  assert.equal(row("KY").takeHomePay, Math.round(base - 96530 * 0.035));
  assert.equal(row("IN").takeHomePay, Math.round(base - 99000 * 0.029));
  assert.equal(row("PA").takeHomePay, Math.round(base - 3070 - 70));
  assert.equal(row("MS").takeHomePay, Math.round(base - 81700 * 0.0375));
  assert.equal(row("NC").ruleStatus, "2027-rule");
  assert.equal(row("IN").ruleStatus, "2027-rule");
  assert.equal(row("MS").ruleStatus, "2027-rule");
});

test("lookup helpers return rows and estimate objects without leaking mutable source data", () => {
  const northCarolina = getState2027(" nc ");
  assert.equal(northCarolina.abbr, "NC");
  assert.equal(northCarolina.name, "North Carolina");
  assert.notEqual(northCarolina, states.find((state) => state.abbr === "NC"));

  const estimate = estimateTakeHome100k2027("tx");
  assert.deepEqual(estimate, {
    abbr: "TX",
    state: "Texas",
    salary: 100000,
    federalIncomeTax: 12889.5,
    employeeFica: 7650,
    stateIncomeTax: 0,
    employeePayrollContributions: 0,
    takeHomePay: 79461,
    monthlyTakeHome: 6621.75,
    biweeklyTakeHome: 3056.19,
    takeHomeChangeFrom2026: 281,
    ruleStatus: "2027-rule",
    basis: "No state income tax on wages",
    sourceUrl: "https://comptroller.texas.gov/taxes/",
  });

  assert.throws(() => getState2027("ZZ"), RangeError);
  assert.throws(() => getState2027(undefined), TypeError);
  assert.throws(() => estimateTakeHome100k2027(""), RangeError);
});
