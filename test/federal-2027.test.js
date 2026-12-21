import assert from "node:assert/strict";
import test from "node:test";

import {
  TAX_YEAR,
  employeeFicaTax2027,
  federalData2027,
  marginalFederalRate2027,
  ordinaryFederalTax2027,
  standardDeduction2027,
} from "../src/index.js";

const cents = (value) => Math.round(value * 100) / 100;

test("federal data contains complete, ordered 2027 schedules for four filing statuses", () => {
  assert.equal(TAX_YEAR, 2027);
  assert.deepEqual(Object.keys(federalData2027.ordinaryBrackets).sort(), [
    "head",
    "married",
    "separate",
    "single",
  ]);

  for (const [status, brackets] of Object.entries(federalData2027.ordinaryBrackets)) {
    assert.equal(brackets.length, 7, status);
    assert.equal(brackets[0].from, 0, status);
    assert.deepEqual(
      brackets.map((bracket) => bracket.ratePct),
      [10, 12, 22, 24, 32, 35, 37],
      status,
    );
    for (let index = 1; index < brackets.length; index += 1) {
      assert.ok(brackets[index].from > brackets[index - 1].from, status);
      assert.ok(brackets[index].ratePct > brackets[index - 1].ratePct, status);
    }
  }

  assert.deepEqual(federalData2027.standardDeduction, {
    single: 16600,
    married: 33200,
    head: 24925,
    separate: 16600,
  });
  assert.equal(federalData2027.fica.socialSecurityWageBase, 192300);
});

test("ordinary tax at bracket bases matches the published IRS tables", () => {
  const expectedBases = {
    single: [0, 1280, 5987, 18549, 42357, 60349, 199237.75],
    married: [0, 2560, 11974, 37098, 84714, 120698, 213290.5],
    head: [0, 1825, 7993, 16672, 40480, 58480, 197360],
    separate: [0, 1280, 5987, 18549, 42357, 60349, 106645.25],
  };

  for (const [status, expected] of Object.entries(expectedBases)) {
    const brackets = federalData2027.ordinaryBrackets[status];
    brackets.forEach((bracket, index) => {
      assert.equal(bracket.baseTaxAtFrom, expected[index], `${status} bracket ${index}`);
      assert.equal(
        ordinaryFederalTax2027(bracket.from, status),
        expected[index],
        `${status} at ${bracket.from}`,
      );
    });
  }
});

test("ordinary tax handles examples above the first bracket and high incomes", () => {
  const base = 100000 - federalData2027.standardDeduction.single;
  assert.equal(base, 83400);
  assert.equal(ordinaryFederalTax2027(base, "single"), 12889.5);
  assert.equal(ordinaryFederalTax2027(25000, "single"), 2744);
  assert.equal(ordinaryFederalTax2027(33200, "married"), 3472);
  assert.equal(ordinaryFederalTax2027(69650, "head"), 7993);
  assert.equal(ordinaryFederalTax2027(1000000, "single"), 324529);
  assert.equal(ordinaryFederalTax2027(-500, "single"), 0);
});

test("marginal rate is the rate on the last dollar of taxable income", () => {
  assert.equal(marginalFederalRate2027(0), 10);
  assert.equal(marginalFederalRate2027(12800), 10);
  assert.equal(marginalFederalRate2027(12801), 12);
  assert.equal(marginalFederalRate2027(83400), 22);
  assert.equal(marginalFederalRate2027(1000000), 37);
  assert.equal(marginalFederalRate2027(1000000, "head"), 37);
  assert.equal(marginalFederalRate2027(-1, "married"), 10);
});

test("standard deduction applies the 2027 base amounts and age or blindness additions", () => {
  assert.deepEqual(standardDeduction2027({ filingStatus: "single" }), {
    base: 16600,
    additional: 0,
    total: 16600,
    boxes: 0,
    perBox: 2100,
    regular: 16600,
  });
  assert.equal(
    standardDeduction2027({ filingStatus: "single", age65OrOlder: true }).total,
    18700,
  );
  assert.equal(
    standardDeduction2027({
      filingStatus: "single",
      age65OrOlder: true,
      blind: true,
    }).total,
    20800,
  );
  assert.deepEqual(
    standardDeduction2027({
      filingStatus: "married",
      age65OrOlder: true,
      blind: true,
      spouseAge65OrOlder: true,
      spouseBlind: true,
    }),
    {
      base: 33200,
      additional: 6800,
      total: 40000,
      boxes: 4,
      perBox: 1700,
      regular: 33200,
    },
  );
  assert.equal(
    standardDeduction2027({ filingStatus: "separate", age65OrOlder: true }).total,
    18300,
  );
  assert.equal(
    standardDeduction2027({ filingStatus: "head", blind: true }).total,
    27025,
  );
});

test("standard deduction applies the dependent rule and caps at the regular amount", () => {
  assert.equal(
    standardDeduction2027({ dependent: true, earnedIncome: 0 }).total,
    1400,
  );
  assert.equal(
    standardDeduction2027({ dependent: true, earnedIncome: 1000 }).total,
    1500,
  );
  assert.equal(
    standardDeduction2027({ dependent: true, earnedIncome: 20000 }).total,
    16600,
  );
  assert.equal(
    standardDeduction2027({
      filingStatus: "married",
      dependent: true,
      earnedIncome: 40000,
    }).total,
    33200,
  );
  assert.equal(
    standardDeduction2027({ dependent: true, earnedIncome: -100 }).total,
    1400,
  );
});

test("standard deduction rejects invalid arguments", () => {
  assert.throws(() => standardDeduction2027({ filingStatus: "joint" }), TypeError);
  assert.throws(
    () => standardDeduction2027({ filingStatus: "single", spouseBlind: true }),
    /married filing jointly/,
  );
  assert.throws(
    () => standardDeduction2027({ dependent: true, earnedIncome: "1000" }),
    TypeError,
  );
});

test("employee FICA applies the 2027 wage base and Additional Medicare thresholds", () => {
  assert.deepEqual(employeeFicaTax2027(100000, "single"), {
    socialSecurity: 6200,
    medicare: 1450,
    additionalMedicare: 0,
    total: 7650,
  });
  assert.deepEqual(employeeFicaTax2027(300000, "single"), {
    socialSecurity: 11922.6,
    medicare: 4350,
    additionalMedicare: 900,
    total: 17172.6,
  });
  assert.equal(employeeFicaTax2027(300000, "married").additionalMedicare, 450);
  assert.equal(employeeFicaTax2027(300000, "head").additionalMedicare, 900);
  assert.equal(employeeFicaTax2027(300000, "separate").additionalMedicare, 1575);
  assert.equal(employeeFicaTax2027(1000000, "married").socialSecurity, 11922.6);
  assert.equal(employeeFicaTax2027(0, "single").total, 0);
  assert.equal(employeeFicaTax2027(-10, "single").total, 0);
  assert.throws(() => employeeFicaTax2027(Number.NaN), TypeError);
  assert.throws(() => employeeFicaTax2027(100000, "joint"), TypeError);
});

test("invalid taxable income and filing statuses fail clearly", () => {
  assert.throws(() => ordinaryFederalTax2027(1000, "joint"), /Unknown filing status/);
  assert.throws(() => ordinaryFederalTax2027("1000"), TypeError);
  assert.throws(() => marginalFederalRate2027(Number.POSITIVE_INFINITY), TypeError);
});

test("the $100,000 worked example is internally consistent", () => {
  const deduction = standardDeduction2027({ filingStatus: "single" });
  const taxableIncome = 100000 - deduction.total;
  const tax = ordinaryFederalTax2027(taxableIncome, "single");
  const fica = employeeFicaTax2027(100000, "single");
  assert.equal(tax, 12889.5);
  assert.equal(fica.total, 7650);
  assert.equal(cents(100000 - tax - fica.total), 79460.5);
});
