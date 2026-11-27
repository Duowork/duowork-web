import { formatDate, isValidISODate, todayISO } from "./dates";
import { DEFAULT_CURRENCY, formatMoney, parseAmount, type CurrencyCode } from "./money";
import type { Row } from "./document";

/**
 * The payslip generator. Amounts are typed in, never worked out: tax and
 * pension depend on each person's circumstances, so the tool adds up what the
 * employer has calculated rather than pretending to know the rules.
 */

export type PayLine = { id: string; label: string; amount: string };

export type PayslipDraft = {
  currency: CurrencyCode;
  employerName: string;
  employerAddress: string;
  logo: string | null;
  employeeName: string;
  employeeId: string;
  jobTitle: string;
  department: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  earnings: PayLine[];
  deductions: PayLine[];
  notes: string;
};

export type PayslipView = {
  employer: { name: string; lines: string[] };
  logo: string | null;
  employee: { name: string; details: Row[] };
  period: string;
  meta: Row[];
  earnings: Row[];
  deductions: Row[];
  totalEarnings: string;
  totalDeductions: string;
  netPay: string;
  notes: string;
};

export type PayslipErrors = Record<string, string>;

let lineCounter = 0;

export function newPayLine(label = ""): PayLine {
  lineCounter += 1;
  return { id: `pay-${Date.now()}-${lineCounter}`, label, amount: "" };
}

/** The first and last day of the month that `iso` falls in. */
export function monthBounds(iso: string): [string, string] {
  const [year, month] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const pad = (value: number) => String(value).padStart(2, "0");
  return [`${year}-${pad(month)}-01`, `${year}-${pad(month)}-${pad(last)}`];
}

export function createPayslipDraft(): PayslipDraft {
  const [periodStart, periodEnd] = monthBounds(todayISO());
  return {
    currency: DEFAULT_CURRENCY,
    employerName: "",
    employerAddress: "",
    logo: null,
    employeeName: "",
    employeeId: "",
    jobTitle: "",
    department: "",
    periodStart,
    periodEnd,
    payDate: periodEnd,
    earnings: [newPayLine("Basic salary"), newPayLine("Housing allowance"), newPayLine("Transport allowance")],
    deductions: [newPayLine("Income tax (PAYE)"), newPayLine("Pension contribution")],
    notes: "",
  };
}

/**
 * Keeps the employer, period and line labels, and clears everything about the
 * last person. For working through a team one payslip at a time.
 */
export function nextEmployee(draft: PayslipDraft): PayslipDraft {
  const blank = (lines: PayLine[]) => lines.map((line) => ({ ...line, amount: "" }));
  return {
    ...draft,
    employeeName: "",
    employeeId: "",
    jobTitle: "",
    department: "",
    earnings: blank(draft.earnings),
    deductions: blank(draft.deductions),
    notes: "",
  };
}

const hasText = (value: string) => value.trim() !== "";

const hasAmount = (line: PayLine) => hasText(line.amount);

export function isPayslipPristine(draft: PayslipDraft): boolean {
  return (
    !draft.logo &&
    ![
      draft.employerName,
      draft.employerAddress,
      draft.employeeName,
      draft.employeeId,
      draft.jobTitle,
      draft.department,
      draft.notes,
    ].some(hasText) &&
    !draft.earnings.some(hasAmount) &&
    !draft.deductions.some(hasAmount)
  );
}

const sum = (lines: PayLine[]) =>
  lines.reduce((total, line) => total + (parseAmount(line.amount) ?? 0), 0);

export function payslipTotals(draft: PayslipDraft) {
  const earnings = sum(draft.earnings);
  const deductions = sum(draft.deductions);
  return { earnings, deductions, net: earnings - deductions };
}

/** "November 2026" for a whole calendar month, otherwise the two dates. */
export function formatPeriod(start: string, end: string): string {
  if (!isValidISODate(start) || !isValidISODate(end)) return "";
  const [first, last] = monthBounds(start);
  if (start === first && end === last) {
    const [year, month] = start.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(Date.UTC(year, month - 1, 1)),
    );
  }
  return `${formatDate(start)} to ${formatDate(end)}`;
}

export function buildPayslipView(draft: PayslipDraft): PayslipView {
  const money = (minor: number) => formatMoney(minor, draft.currency);
  const totals = payslipTotals(draft);
  const rows = (lines: PayLine[]) =>
    lines
      .filter(hasAmount)
      .map((line) => ({ label: line.label.trim(), value: money(parseAmount(line.amount) ?? 0) }));

  const details: Row[] = [
    { label: "Job title", value: draft.jobTitle.trim() },
    { label: "Department", value: draft.department.trim() },
    { label: "Employee ID", value: draft.employeeId.trim() },
  ].filter((row) => row.value !== "");

  return {
    employer: {
      name: draft.employerName.trim(),
      lines: hasText(draft.employerAddress) ? draft.employerAddress.trim().split("\n") : [],
    },
    logo: draft.logo,
    employee: { name: draft.employeeName.trim(), details },
    period: formatPeriod(draft.periodStart, draft.periodEnd),
    meta: [
      { label: "Pay period", value: formatPeriod(draft.periodStart, draft.periodEnd) },
      { label: "Pay date", value: formatDate(draft.payDate) },
    ].filter((row) => row.value !== ""),
    earnings: rows(draft.earnings),
    deductions: rows(draft.deductions),
    totalEarnings: money(totals.earnings),
    totalDeductions: money(totals.deductions),
    netPay: money(totals.net),
    notes: draft.notes.trim(),
  };
}

export function validatePayslip(draft: PayslipDraft): PayslipErrors {
  const errors: PayslipErrors = {};

  if (!hasText(draft.employerName)) {
    errors.employerName = "Add your business name, as it should appear on the payslip.";
  }
  if (!hasText(draft.employeeName)) {
    errors.employeeName = "Add the employee's name.";
  }
  if (!isValidISODate(draft.periodStart)) {
    errors.periodStart = "Choose the first day of the pay period.";
  }
  if (!isValidISODate(draft.periodEnd)) {
    errors.periodEnd = "Choose the last day of the pay period.";
  } else if (isValidISODate(draft.periodStart) && draft.periodEnd < draft.periodStart) {
    errors.periodEnd = "The period can't end before it starts.";
  }
  if (hasText(draft.payDate) && !isValidISODate(draft.payDate)) {
    errors.payDate = "Choose a valid pay date, or leave it empty.";
  }

  for (const [group, lines] of [
    ["earnings", draft.earnings],
    ["deductions", draft.deductions],
  ] as const) {
    for (const line of lines.filter(hasAmount)) {
      if (parseAmount(line.amount) === null) {
        errors[`${group}.${line.id}.amount`] = "Enter an amount using numbers only, like 150,000.";
      }
      if (!hasText(line.label)) {
        errors[`${group}.${line.id}.label`] = "Say what this amount is for.";
      }
    }
  }

  const totals = payslipTotals(draft);
  if (totals.earnings === 0 && !Object.keys(errors).some((key) => key.startsWith("earnings."))) {
    errors.earnings = "Add at least one earning, such as the basic salary.";
  } else if (totals.net < 0) {
    errors.deductions = "Deductions add up to more than earnings. Check the amounts.";
  }

  return errors;
}

export function payslipFileName(view: PayslipView): string {
  const slug = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return ["payslip", slug(view.employee.name), slug(view.period)].filter(Boolean).join("-") + ".pdf";
}

export function samplePayslipDraft(): PayslipDraft {
  const draft = createPayslipDraft();
  const amounts = (lines: PayLine[], values: string[]) =>
    lines.map((line, index) => ({ ...line, amount: values[index] ?? "" }));

  return {
    ...draft,
    employerName: "Harmattan Studio",
    employerAddress: "14 Sample Road\nYaba, Lagos",
    employeeName: "Adaeze Okafor",
    employeeId: "HS-014",
    jobTitle: "Graphic Designer",
    department: "Design",
    earnings: amounts(draft.earnings, ["250,000", "60,000", "40,000"]),
    deductions: amounts(draft.deductions, ["20,000", "25,000"]),
  };
}
