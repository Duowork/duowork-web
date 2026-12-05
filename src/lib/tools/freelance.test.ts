import { describe, expect, it } from "vitest";
import {
  computeFreelance,
  createFreelanceDraft,
  freelanceSummary,
  isFreelancePristine,
  SAMPLE_FREELANCE,
  validateFreelance,
  type FreelanceDraft,
} from "./freelance";

const draftWith = (overrides: Partial<FreelanceDraft>): FreelanceDraft => ({
  ...createFreelanceDraft(),
  ...SAMPLE_FREELANCE,
  ...overrides,
});

describe("computeFreelance", () => {
  it("works the sample through step by step", () => {
    // 600,000 + 100,000 = 700,000; plus a 10% buffer = 770,000 to earn.
    // 20 days × 8 hours = 160 hours, 60% billable = 96 hours.
    // 770,000 ÷ 96 = 8,020.833…, rounded up to 8,020.84 an hour.
    expect(computeFreelance(draftWith({}))).toEqual({
      income: 60000000,
      expenses: 10000000,
      buffer: 7000000,
      beforeTax: 77000000,
      tax: 0,
      revenueTarget: 77000000,
      availableHours: 160000,
      billableHours: 96000,
      hourly: 802084,
      daily: 6416672, // 8 hours
      monthly: 77000064, // 96 hours, never below the target
      project: 24062520, // 30 hours
      naiveHourly: 481250, // 770,000 ÷ all 160 hours
      shortfall: 30800000, // 4,812.50 × 96 = 462,000, which is 308,000 short
    });
  });

  it("sets tax aside as a share of revenue", () => {
    // 770,000 is 80% of 962,500, so 20% set aside is 192,500.
    const result = computeFreelance(draftWith({ taxAllowance: "20" }))!;
    expect(result.revenueTarget).toBe(96250000);
    expect(result.tax).toBe(19250000);
  });

  it("never lets the monthly rate fall below the target", () => {
    for (const utilisation of ["33", "47.5", "71", "100"]) {
      const result = computeFreelance(draftWith({ utilisation, taxAllowance: "7.5" }))!;
      expect(result.monthly).toBeGreaterThanOrEqual(result.revenueTarget);
    }
  });

  it("handles part days and leaves out the project rate without hours", () => {
    const result = computeFreelance(draftWith({ hoursPerDay: "7.5", projectHours: "" }))!;
    expect(result.availableHours).toBe(150000);
    expect(result.project).toBeNull();
  });

  it("waits for usable figures", () => {
    expect(computeFreelance(draftWith({ income: "" }))).toBeNull();
    expect(computeFreelance(draftWith({ utilisation: "0" }))).toBeNull();
    expect(computeFreelance(draftWith({ taxAllowance: "100" }))).toBeNull();
  });
});

describe("validateFreelance", () => {
  it("passes good figures and explains bad ones", () => {
    expect(validateFreelance(draftWith({}))).toEqual({});
    const errors = validateFreelance(
      draftWith({
        income: "",
        taxAllowance: "95",
        daysPerMonth: "40",
        hoursPerDay: "0",
        utilisation: "120",
        projectHours: "x",
      }),
    );
    expect(Object.keys(errors).sort()).toEqual([
      "daysPerMonth",
      "hoursPerDay",
      "income",
      "projectHours",
      "taxAllowance",
      "utilisation",
    ]);
  });
});

describe("helpers", () => {
  it("treats the working-pattern defaults as untouched", () => {
    expect(isFreelancePristine(createFreelanceDraft())).toBe(true);
    expect(isFreelancePristine({ ...createFreelanceDraft(), income: "1" })).toBe(false);
  });

  it("writes a summary", () => {
    expect(freelanceSummary(computeFreelance(draftWith({}))!, "NGN")).toBe(
      [
        "Hourly rate: ₦8,020.84",
        "Day rate: ₦64,166.72",
        "Monthly rate: ₦770,000.64",
        "Project rate: ₦240,625.20",
        "Based on 96 billable hours and a ₦770,000.00 monthly revenue target.",
      ].join("\n"),
    );
  });
});
