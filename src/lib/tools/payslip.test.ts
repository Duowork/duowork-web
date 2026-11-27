import { describe, expect, it } from "vitest";
import {
  buildPayslipView,
  createPayslipDraft,
  formatPeriod,
  isPayslipPristine,
  monthBounds,
  nextEmployee,
  payslipFileName,
  payslipTotals,
  samplePayslipDraft,
  validatePayslip,
  type PayslipDraft,
} from "./payslip";

const sample = (overrides: Partial<PayslipDraft> = {}): PayslipDraft => ({
  ...samplePayslipDraft(),
  periodStart: "2026-11-01",
  periodEnd: "2026-11-30",
  payDate: "2026-11-28",
  ...overrides,
});

describe("totals", () => {
  it("adds earnings and deductions exactly", () => {
    // 250,000 + 60,000 + 40,000 = 350,000; 20,000 + 25,000 = 45,000.
    expect(payslipTotals(sample())).toEqual({ earnings: 35000000, deductions: 4500000, net: 30500000 });
  });

  it("ignores lines without an amount", () => {
    const draft = sample();
    draft.earnings[2] = { ...draft.earnings[2], amount: "" };
    expect(buildPayslipView(draft).earnings.map((row) => row.label)).toEqual([
      "Basic salary",
      "Housing allowance",
    ]);
  });
});

describe("periods", () => {
  it("names a whole month, and spells out anything else", () => {
    expect(monthBounds("2028-02-10")).toEqual(["2028-02-01", "2028-02-29"]);
    expect(formatPeriod("2026-11-01", "2026-11-30")).toBe("November 2026");
    expect(formatPeriod("2026-11-15", "2026-12-14")).toBe("15 November 2026 to 14 December 2026");
    expect(formatPeriod("bad", "2026-11-30")).toBe("");
  });
});

describe("buildPayslipView", () => {
  it("shows only the employee details given", () => {
    const view = buildPayslipView(sample({ department: "", employeeId: "" }));
    expect(view.employee.details).toEqual([{ label: "Job title", value: "Graphic Designer" }]);
    expect(view.meta).toEqual([
      { label: "Pay period", value: "November 2026" },
      { label: "Pay date", value: "28 November 2026" },
    ]);
    expect(view.netPay).toBe("₦305,000.00");
  });

  it("makes a tidy file name", () => {
    expect(payslipFileName(buildPayslipView(sample()))).toBe("payslip-adaeze-okafor-november-2026.pdf");
  });
});

describe("validatePayslip", () => {
  it("passes the sample", () => {
    expect(validatePayslip(sample())).toEqual({});
  });

  it("asks for the essentials", () => {
    expect(Object.keys(validatePayslip(createPayslipDraft())).sort()).toEqual([
      "earnings",
      "employeeName",
      "employerName",
    ]);
  });

  it("catches unlabelled, malformed and impossible amounts", () => {
    const draft = sample({ periodEnd: "2026-10-01" });
    draft.earnings[0] = { ...draft.earnings[0], label: "" };
    draft.deductions[0] = { ...draft.deductions[0], amount: "abc" };
    const errors = validatePayslip(draft);
    expect(errors[`earnings.${draft.earnings[0].id}.label`]).toBeTruthy();
    expect(errors[`deductions.${draft.deductions[0].id}.amount`]).toBeTruthy();
    expect(errors.periodEnd).toMatch(/before it starts/);
  });

  it("refuses deductions larger than earnings", () => {
    const draft = sample();
    draft.deductions[0] = { ...draft.deductions[0], amount: "400,000" };
    expect(validatePayslip(draft).deductions).toMatch(/more than earnings/);
  });
});

describe("moving through a team", () => {
  it("keeps the employer, period and labels, and clears the person", () => {
    const next = nextEmployee(sample({ notes: "Bonus paid separately" }));
    expect(next.employerName).toBe("Harmattan Studio");
    expect(next.periodStart).toBe("2026-11-01");
    expect(next.employeeName).toBe("");
    expect(next.notes).toBe("");
    expect(next.earnings.map((line) => line.label)).toEqual([
      "Basic salary",
      "Housing allowance",
      "Transport allowance",
    ]);
    expect(next.earnings.every((line) => line.amount === "")).toBe(true);
  });

  it("treats a fresh form as untouched despite its labels", () => {
    expect(isPayslipPristine(createPayslipDraft())).toBe(true);
    expect(isPayslipPristine(sample())).toBe(false);
  });
});
