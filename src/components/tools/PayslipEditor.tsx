import { useState } from "react";
import { DownloadSimple, Printer, UserPlus } from "@phosphor-icons/react";
import { PAYSLIP_AMOUNTS_HINT, PAYSLIP_NOTICE } from "../../data/tool-notes";
import { useBrandLogo } from "../../hooks/useBrandLogo";
import { useFieldErrors } from "../../hooks/useFieldErrors";
import { CURRENCIES, type CurrencyCode } from "../../lib/tools/money";
import {
  buildPayslipView,
  createPayslipDraft,
  isPayslipPristine,
  nextEmployee,
  samplePayslipDraft,
  validatePayslip,
  type PayslipDraft,
} from "../../lib/tools/payslip";
import BrandField from "./BrandField";
import LogoField from "./LogoField";
import PayLines from "./PayLines";
import PayslipPaper from "./PayslipPaper";
import ToolActions from "./ToolActions";
import Workbench, { type WorkbenchMode } from "./Workbench";
import { FieldGroup, FieldRow, SelectField, TextAreaField, TextField } from "./fields";

const CURRENCY_OPTIONS = CURRENCIES.map(({ code, label }) => ({ value: code, label }));

export default function PayslipEditor() {
  // Plain state, never session storage: salary details aren't kept anywhere.
  const [draft, setDraft] = useState<PayslipDraft>(createPayslipDraft);
  const [brand, setBrand] = useBrandLogo();
  const [mode, setMode] = useState<WorkbenchMode>("edit");

  const errors = validatePayslip(draft);
  const { errorFor, touch, attempt, reset } = useFieldErrors(errors);

  const pristine = isPayslipPristine(draft);
  // The sample keeps the visitor's own period, so changing it shows straight away.
  const view = buildPayslipView(
    pristine
      ? {
          ...samplePayslipDraft(),
          periodStart: draft.periodStart,
          periodEnd: draft.periodEnd,
          payDate: draft.payDate,
        }
      : draft,
  );
  const realView = buildPayslipView(draft);

  const patch = (changes: Partial<PayslipDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  const requireValid = () => {
    const count = Object.keys(errors).length;
    if (count === 0) return;
    attempt();
    setMode("edit");
    window.setTimeout(() => {
      document.querySelector<HTMLElement>('#workbench [aria-invalid="true"]')?.focus();
    }, 50);
    throw new Error(
      `${count === 1 ? "One thing needs" : `${count} things need`} fixing before this payslip is ready.`,
    );
  };

  const field = (key: keyof PayslipDraft & string) => ({
    onBlur: () => touch(key),
    error: errorFor(key),
  });

  const form = (
    <form noValidate onSubmit={(event) => event.preventDefault()} className="grid gap-8">
      <p className="m-0 text-[13px] text-paper-70">{PAYSLIP_NOTICE}</p>

      <FieldGroup legend="Your business">
        <TextField
          label="Business name"
          value={draft.employerName}
          placeholder="Harmattan Studio"
          autoComplete="organization"
          onChange={(employerName) => patch({ employerName })}
          {...field("employerName")}
        />
        <TextAreaField
          label="Address"
          optional
          rows={2}
          value={draft.employerAddress}
          placeholder="14 Sample Road, Yaba, Lagos"
          onChange={(employerAddress) => patch({ employerAddress })}
        />
        <LogoField value={draft.logo} onChange={(logo) => patch({ logo })} />
      </FieldGroup>

      <FieldGroup legend="The employee">
        <TextField
          label="Full name"
          value={draft.employeeName}
          placeholder="Adaeze Okafor"
          onChange={(employeeName) => patch({ employeeName })}
          {...field("employeeName")}
        />
        <FieldRow>
          <TextField
            label="Job title"
            optional
            value={draft.jobTitle}
            placeholder="Graphic Designer"
            onChange={(jobTitle) => patch({ jobTitle })}
          />
          <TextField
            label="Department"
            optional
            value={draft.department}
            onChange={(department) => patch({ department })}
          />
        </FieldRow>
        <TextField
          label="Employee ID"
          optional
          value={draft.employeeId}
          onChange={(employeeId) => patch({ employeeId })}
        />
      </FieldGroup>

      <FieldGroup legend="Pay period">
        <FieldRow>
          <TextField
            label="From"
            type="date"
            value={draft.periodStart}
            onChange={(periodStart) => patch({ periodStart })}
            {...field("periodStart")}
          />
          <TextField
            label="To"
            type="date"
            value={draft.periodEnd}
            onChange={(periodEnd) => patch({ periodEnd })}
            {...field("periodEnd")}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label="Pay date"
            type="date"
            optional
            value={draft.payDate}
            onChange={(payDate) => patch({ payDate })}
            {...field("payDate")}
          />
          <SelectField
            label="Currency"
            value={draft.currency}
            options={CURRENCY_OPTIONS}
            onChange={(currency) => patch({ currency: currency as CurrencyCode })}
          />
        </FieldRow>
      </FieldGroup>

      <FieldGroup legend="Earnings">
        <p className="m-0 text-[13px] text-paper-70">{PAYSLIP_AMOUNTS_HINT}</p>
        <PayLines
          group="earnings"
          noun="Earning"
          lines={draft.earnings}
          currency={draft.currency}
          onChange={(earnings) => patch({ earnings })}
          errorFor={errorFor}
          onBlurField={touch}
          groupError={errorFor("earnings")}
        />
      </FieldGroup>

      <FieldGroup legend="Deductions">
        <PayLines
          group="deductions"
          noun="Deduction"
          lines={draft.deductions}
          currency={draft.currency}
          onChange={(deductions) => patch({ deductions })}
          errorFor={errorFor}
          onBlurField={touch}
          groupError={errorFor("deductions")}
        />
      </FieldGroup>

      <FieldGroup legend="Notes">
        <TextAreaField
          label="Notes"
          optional
          rows={2}
          value={draft.notes}
          placeholder="Anything the employee should know about this month's pay."
          onChange={(notes) => patch({ notes })}
        />
      </FieldGroup>

      <BrandField value={brand} onChange={setBrand} suggestion={draft.logo} />

      <button
        type="button"
        onClick={() => {
          setMode("preview");
          document.getElementById("workbench")?.scrollIntoView();
        }}
        className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full bg-volt text-[15px] font-medium text-carbon lg:hidden"
      >
        Preview the payslip
      </button>
    </form>
  );

  return (
    <Workbench
      mode={mode}
      onModeChange={setMode}
      form={form}
      preview={<PayslipPaper view={view} brand={brand} />}
      sampleNote={pristine ? "This is a sample. The payslip will replace it as you type." : undefined}
      actions={
        <ToolActions
          primary={{
            label: "Download PDF",
            icon: DownloadSimple,
            busyLabel: "Preparing your PDF",
            run: async () => {
              requireValid();
              const { savePayslipPdf } = await import("../../lib/tools/pdf/render");
              const notice = await savePayslipPdf(realView, brand);
              return `${realView.employee.name}'s payslip is downloading.${notice}`;
            },
          }}
          secondary={[
            {
              label: "Print",
              icon: Printer,
              run: () => {
                requireValid();
                window.print();
                return "";
              },
            },
            {
              label: "Next employee",
              icon: UserPlus,
              run: () => {
                setDraft(nextEmployee(draft));
                reset();
                setMode("edit");
                return "Ready for the next person. Your business, the period and the line names are kept.";
              },
            },
          ]}
          onClear={() => {
            setDraft(createPayslipDraft());
            reset();
          }}
        />
      }
    />
  );
}
