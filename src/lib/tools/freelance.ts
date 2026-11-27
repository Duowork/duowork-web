import {
  DEFAULT_CURRENCY,
  formatMoney,
  formatScaled,
  parseAmount,
  parsePercent,
  parseQuantity,
  type CurrencyCode,
} from "./money";

/**
 * The freelance rate calculator. Every step is a plain sum the page shows, so
 * the result is explainable rather than a market rate pulled from nowhere.
 * Money is in minor units, hours and days in thousandths, percentages in
 * thousandths of a percent. Rates round up, so they never fall short.
 */

export type FreelanceDraft = {
  currency: CurrencyCode;
  income: string;
  expenses: string;
  /** A share of revenue set aside for tax, as the visitor estimates it. */
  taxAllowance: string;
  /** A buffer on top of income and expenses, for savings and quiet months. */
  savings: string;
  daysPerMonth: string;
  hoursPerDay: string;
  utilisation: string;
  projectHours: string;
};

export type FreelanceResult = {
  income: number;
  expenses: number;
  buffer: number;
  beforeTax: number;
  tax: number;
  revenueTarget: number;
  /** Thousandths of an hour. */
  availableHours: number;
  billableHours: number;
  hourly: number;
  daily: number;
  monthly: number;
  project: number | null;
  /** What charging for every working hour would give, and the shortfall. */
  naiveHourly: number;
  shortfall: number;
};

export type FreelanceErrors = Record<string, string>;

export const createFreelanceDraft = (): FreelanceDraft => ({
  currency: DEFAULT_CURRENCY,
  income: "",
  expenses: "",
  taxAllowance: "",
  savings: "",
  daysPerMonth: "20",
  hoursPerDay: "8",
  utilisation: "60",
  projectHours: "",
});

export const SAMPLE_FREELANCE: Partial<FreelanceDraft> = {
  income: "600,000",
  expenses: "100,000",
  savings: "10",
  projectHours: "30",
};

const hasText = (value: string) => value.trim() !== "";

export const isFreelancePristine = (draft: FreelanceDraft) =>
  ![draft.income, draft.expenses, draft.taxAllowance, draft.savings, draft.projectHours].some(hasText);

const ceilDiv = (top: bigint, bottom: bigint) => (top + bottom - 1n) / bottom;
const roundDiv = (top: bigint, bottom: bigint) => (top * 2n + bottom) / (bottom * 2n);

const optional = (value: string, parse: (text: string) => number | null) =>
  hasText(value) ? parse(value) : 0;

export function computeFreelance(draft: FreelanceDraft): FreelanceResult | null {
  const income = parseAmount(draft.income);
  const expenses = optional(draft.expenses, parseAmount);
  const tax = optional(draft.taxAllowance, parsePercent);
  const savings = optional(draft.savings, parsePercent);
  const days = parseQuantity(draft.daysPerMonth);
  const hours = parseQuantity(draft.hoursPerDay);
  const utilisation = parsePercent(draft.utilisation);
  const projectHours = hasText(draft.projectHours) ? parseQuantity(draft.projectHours) : null;

  if (
    income === null || income === 0 || expenses === null || tax === null || savings === null ||
    !days || !hours || !utilisation || utilisation > 100000 || tax >= 100000 ||
    projectHours === 0 || (hasText(draft.projectHours) && projectHours === null)
  ) {
    return null;
  }

  const base = BigInt(income + expenses);
  const buffer = roundDiv(base * BigInt(savings), 100000n);
  const beforeTax = base + buffer;
  // Set aside t% of revenue for tax: revenue × (1 − t) = what's needed.
  const revenueTarget = ceilDiv(beforeTax * 100000n, 100000n - BigInt(tax));

  const availableHours = roundDiv(BigInt(days) * BigInt(hours), 1000n);
  const billableHours = roundDiv(availableHours * BigInt(utilisation), 100000n);
  if (billableHours === 0n) return null;

  const hourly = ceilDiv(revenueTarget * 1000n, billableHours);
  const naiveHourly = ceilDiv(revenueTarget * 1000n, availableHours);
  const naiveMonthly = roundDiv(naiveHourly * billableHours, 1000n);

  const result = {
    income,
    expenses,
    buffer: Number(buffer),
    beforeTax: Number(beforeTax),
    tax: Number(revenueTarget - beforeTax),
    revenueTarget: Number(revenueTarget),
    availableHours: Number(availableHours),
    billableHours: Number(billableHours),
    hourly: Number(hourly),
    daily: Number(roundDiv(hourly * BigInt(hours), 1000n)),
    monthly: Number(roundDiv(hourly * billableHours, 1000n)),
    project: projectHours === null ? null : Number(roundDiv(hourly * BigInt(projectHours), 1000n)),
    naiveHourly: Number(naiveHourly),
    shortfall: Number(revenueTarget - naiveMonthly),
  };

  return Object.values(result).every((value) => value === null || Number.isSafeInteger(value))
    ? result
    : null;
}

export function validateFreelance(draft: FreelanceDraft): FreelanceErrors {
  const errors: FreelanceErrors = {};
  const percent = (value: string, max: number) => {
    const parsed = parsePercent(value);
    return parsed !== null && parsed <= max;
  };

  const income = parseAmount(draft.income);
  if (income === null || income === 0) {
    errors.income = "Enter the monthly income you want to take home, like 600,000.";
  }
  if (hasText(draft.expenses) && parseAmount(draft.expenses) === null) {
    errors.expenses = "Enter your monthly costs using numbers only, or leave this empty.";
  }
  if (hasText(draft.taxAllowance) && !percent(draft.taxAllowance, 90000)) {
    errors.taxAllowance = "Enter a percentage between 0 and 90, or leave this empty.";
  }
  if (hasText(draft.savings) && !percent(draft.savings, 100000)) {
    errors.savings = "Enter a percentage between 0 and 100, or leave this empty.";
  }
  const days = parseQuantity(draft.daysPerMonth);
  if (days === null || days === 0 || days > 31000) {
    errors.daysPerMonth = "Enter the days you work in a month, between 1 and 31.";
  }
  const hours = parseQuantity(draft.hoursPerDay);
  if (hours === null || hours === 0 || hours > 24000) {
    errors.hoursPerDay = "Enter the hours you work in a day, between 1 and 24.";
  }
  const utilisation = parsePercent(draft.utilisation);
  if (utilisation === null || utilisation === 0 || utilisation > 100000) {
    errors.utilisation = "Enter a percentage between 1 and 100.";
  }
  if (hasText(draft.projectHours)) {
    const projectHours = parseQuantity(draft.projectHours);
    if (projectHours === null || projectHours === 0) {
      errors.projectHours = "Enter the hours a typical project takes, or leave this empty.";
    }
  }

  if (Object.keys(errors).length === 0 && computeFreelance(draft) === null) {
    errors.income = "Those figures are too large or small to work out. Check the hours and percentages.";
  }

  return errors;
}

export function freelanceSummary(result: FreelanceResult, currency: CurrencyCode): string {
  const money = (minor: number) => formatMoney(minor, currency);
  return [
    `Hourly rate: ${money(result.hourly)}`,
    `Day rate: ${money(result.daily)}`,
    `Monthly rate: ${money(result.monthly)}`,
    result.project !== null && `Project rate: ${money(result.project)}`,
    `Based on ${formatScaled(result.billableHours)} billable hours and a ${money(result.revenueTarget)} monthly revenue target.`,
  ]
    .filter(Boolean)
    .join("\n");
}
