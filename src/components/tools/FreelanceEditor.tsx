import { Copy, Printer } from "@phosphor-icons/react";
import { FREELANCE_NOTES } from "../../data/tool-notes";
import { DRAFT_NOTICE } from "../../data/tools";
import { useDraft } from "../../hooks/useDraft";
import { useBrandLogo } from "../../hooks/useBrandLogo";
import { useFieldErrors } from "../../hooks/useFieldErrors";
import { copyText } from "../../lib/tools/files";
import {
  computeFreelance,
  createFreelanceDraft,
  freelanceSummary,
  isFreelancePristine,
  SAMPLE_FREELANCE,
  validateFreelance,
  type FreelanceDraft,
  type FreelanceResult,
} from "../../lib/tools/freelance";
import { CURRENCIES, formatMoney, formatScaled, type CurrencyCode } from "../../lib/tools/money";
import BrandField from "./BrandField";
import PrintoutMark from "./PrintoutMark";
import ToolActions from "./ToolActions";
import Workbench from "./Workbench";
import { FieldGroup, FieldRow, SelectField, TextField } from "./fields";

const CURRENCY_OPTIONS = CURRENCIES.map(({ code, label }) => ({ value: code, label }));

const LABEL = "text-[11px] font-medium tracking-[0.02em] text-ink-60";

function RatePanel({
  result,
  draft,
  brand,
}: {
  result: FreelanceResult;
  draft: FreelanceDraft;
  brand: string | null;
}) {
  const money = (minor: number) => formatMoney(minor, draft.currency);
  const hours = (thousandths: number) => formatScaled(thousandths);

  const rates = [
    { label: "Day rate", value: money(result.daily), note: `${draft.hoursPerDay.trim()} billable hours` },
    { label: "Monthly rate", value: money(result.monthly), note: `All ${hours(result.billableHours)} billable hours` },
    ...(result.project !== null
      ? [{ label: "Project rate", value: money(result.project), note: `${draft.projectHours.trim()} hours of work` }]
      : []),
  ];

  /** Subtotals are marked strong; the optional rows come and go. */
  const steps: { label: string; value: string; strong?: boolean }[] = [
    { label: "Income you want to take home", value: money(result.income) },
    { label: "Plus your business costs", value: money(result.expenses) },
    ...(result.buffer > 0
      ? [{ label: `Plus a ${draft.savings.trim()}% buffer`, value: money(result.buffer) }]
      : []),
    ...(result.tax > 0
      ? [{ label: `Plus tax set aside (${draft.taxAllowance.trim()}% of revenue)`, value: money(result.tax) }]
      : []),
    { label: "What you need to bring in each month", value: money(result.revenueTarget), strong: true },
    {
      label: `Working time: ${draft.daysPerMonth.trim()} days × ${draft.hoursPerDay.trim()} hours`,
      value: `${hours(result.availableHours)} hours`,
    },
    { label: `Of which billable, at ${draft.utilisation.trim()}%`, value: `${hours(result.billableHours)} hours` },
    {
      label: `${money(result.revenueTarget)} ÷ ${hours(result.billableHours)} hours, rounded up`,
      value: `${money(result.hourly)} an hour`,
      strong: true,
    },
  ];

  return (
    <article
      aria-label="Your results"
      className="dw-paper rounded-sm bg-white p-[clamp(20px,4vw,36px)] text-carbon shadow-mock"
    >
      <p className={`m-0 ${LABEL}`}>Charge at least</p>
      <p className="m-0 font-title text-[clamp(40px,6.5vw,60px)] leading-[1.05] font-semibold tracking-[-0.02em] wrap-anywhere">
        {money(result.hourly)}
      </p>
      <p className="mt-1 mb-0 text-[15px] text-ink-80">an hour, to bring in {money(result.revenueTarget)} a month.</p>

      <dl className="mt-6 mb-0 grid grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-x-6 gap-y-4 border-t border-hairline-strong pt-5">
        {rates.map((rate) => (
          <div key={rate.label}>
            <dt className={LABEL}>{rate.label}</dt>
            <dd className="m-0 font-title text-lg font-semibold wrap-anywhere">{rate.value}</dd>
            <dd className="m-0 text-[13px] text-ink-60">{rate.note}</dd>
          </div>
        ))}
      </dl>

      {result.shortfall > 0 && (
        <div className="mt-6 rounded-xl bg-volt-tint p-4 text-[14px] text-ink-80">
          <p className="m-0 mb-1 font-title font-semibold text-carbon">Why not divide by every working hour?</p>
          <p className="m-0">
            Pricing every working hour as billable gives {money(result.naiveHourly)} an hour. But only{" "}
            {hours(result.billableHours)} of your {hours(result.availableHours)} hours get paid for, so that rate
            brings in {money(result.revenueTarget - result.shortfall)} a month: {money(result.shortfall)} short of
            what you need.
          </p>
        </div>
      )}

      <h3 className="mt-7 mb-2 font-title text-base font-semibold">How we got there</h3>
      <ol className="m-0 grid list-none gap-0 p-0 text-[14px]">
        {steps.map(({ label, value, strong }) => (
          <li
            key={label}
            className={`flex justify-between gap-4 border-b border-hairline-strong py-2 ${strong ? "font-semibold" : ""}`}
          >
            <span className={strong ? "" : "text-ink-80"}>{label}</span>
            <span className="shrink-0 text-right font-title">{value}</span>
          </li>
        ))}
      </ol>

      <p className="mt-5 mb-0 text-[13px] text-ink-60">{FREELANCE_NOTES.disclaimer}</p>

      <div className="mt-8 flex justify-end">
        <PrintoutMark brand={brand} />
      </div>
    </article>
  );
}

export default function FreelanceEditor() {
  const [draft, setDraft] = useDraft<FreelanceDraft>("duowork-tools:freelance:v1", createFreelanceDraft);
  const [brand, setBrand] = useBrandLogo();

  const errors = validateFreelance(draft);
  const { errorFor, touch, attempt, reset } = useFieldErrors(errors);

  const pristine = isFreelancePristine(draft);
  const shown = pristine ? { ...draft, ...SAMPLE_FREELANCE } : draft;
  const result = computeFreelance(shown);

  const patch = (changes: Partial<FreelanceDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  const requireValid = () => {
    const count = Object.keys(errors).length;
    if (count === 0) return computeFreelance(draft)!;
    attempt();
    window.setTimeout(() => {
      document.querySelector<HTMLElement>('#workbench [aria-invalid="true"]')?.focus();
    }, 50);
    throw new Error(
      `${count === 1 ? "One thing needs" : `${count} things need`} fixing before your rates are ready.`,
    );
  };

  const field = (key: keyof FreelanceDraft & string) => ({
    onBlur: () => touch(key),
    error: errorFor(key),
  });

  const form = (
    <form noValidate onSubmit={(event) => event.preventDefault()} className="grid gap-8">
      <p className="m-0 text-[13px] text-paper-70">{DRAFT_NOTICE}</p>

      <FieldGroup legend="What you need each month">
        <FieldRow>
          <TextField
            label="Income to take home"
            inputMode="decimal"
            value={draft.income}
            placeholder={SAMPLE_FREELANCE.income}
            onChange={(income) => patch({ income })}
            {...field("income")}
          />
          <SelectField
            label="Currency"
            value={draft.currency}
            options={CURRENCY_OPTIONS}
            onChange={(currency) => patch({ currency: currency as CurrencyCode })}
          />
        </FieldRow>
        <TextField
          label="Business costs"
          optional
          inputMode="decimal"
          value={draft.expenses}
          placeholder={SAMPLE_FREELANCE.expenses}
          hint="Software, data, equipment, workspace: what it costs to run your business."
          onChange={(expenses) => patch({ expenses })}
          {...field("expenses")}
        />
        <FieldRow>
          <TextField
            label="Buffer (%)"
            optional
            inputMode="decimal"
            value={draft.savings}
            placeholder={SAMPLE_FREELANCE.savings}
            hint={FREELANCE_NOTES.savingsHint}
            onChange={(savings) => patch({ savings })}
            {...field("savings")}
          />
          <TextField
            label="Tax set aside (%)"
            optional
            inputMode="decimal"
            value={draft.taxAllowance}
            placeholder="0"
            hint={FREELANCE_NOTES.taxHint}
            onChange={(taxAllowance) => patch({ taxAllowance })}
            {...field("taxAllowance")}
          />
        </FieldRow>
      </FieldGroup>

      <FieldGroup legend="How you work">
        <FieldRow>
          <TextField
            label="Working days a month"
            inputMode="decimal"
            value={draft.daysPerMonth}
            onChange={(daysPerMonth) => patch({ daysPerMonth })}
            {...field("daysPerMonth")}
          />
          <TextField
            label="Working hours a day"
            inputMode="decimal"
            value={draft.hoursPerDay}
            onChange={(hoursPerDay) => patch({ hoursPerDay })}
            {...field("hoursPerDay")}
          />
        </FieldRow>
        <TextField
          label="Billable time (%)"
          inputMode="decimal"
          value={draft.utilisation}
          hint={FREELANCE_NOTES.utilisationHint}
          onChange={(utilisation) => patch({ utilisation })}
          {...field("utilisation")}
        />
      </FieldGroup>

      <FieldGroup legend="A typical project">
        <TextField
          label="Hours it takes"
          optional
          inputMode="decimal"
          value={draft.projectHours}
          placeholder={SAMPLE_FREELANCE.projectHours}
          hint="Add this to see a price for a whole project."
          onChange={(projectHours) => patch({ projectHours })}
          {...field("projectHours")}
        />
      </FieldGroup>

      <BrandField value={brand} onChange={setBrand} />
    </form>
  );

  return (
    <Workbench
      form={form}
      sampleNote={pristine ? "An example using the figures in grey. Yours replace them as you type." : undefined}
      preview={
        result ? (
          <RatePanel result={result} draft={shown} brand={brand} />
        ) : (
          <p className="dw-no-print m-0 rounded-sm border border-dashed border-paper-40 p-6 text-[15px] text-paper-70">
            Add the income you want and how you work, and your rates appear here.
          </p>
        )
      }
      actions={
        <ToolActions
          primary={{
            label: "Copy rates",
            icon: Copy,
            run: async () => {
              if (!(await copyText(freelanceSummary(requireValid(), draft.currency)))) {
                throw new Error("We couldn't reach your clipboard. Select the figures and copy them instead.");
              }
              return "Rates copied.";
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
          ]}
          onClear={() => {
            setDraft(createFreelanceDraft());
            reset();
          }}
        />
      }
    />
  );
}
