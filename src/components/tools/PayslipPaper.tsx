import type { Row } from "../../lib/tools/document";
import type { PayslipView } from "../../lib/tools/payslip";
import PrintoutMark from "./PrintoutMark";

const LABEL = "text-[11px] font-medium tracking-[0.02em] text-ink-60";

function Column({ title, rows, totalLabel, total }: { title: string; rows: Row[]; totalLabel: string; total: string }) {
  return (
    <div className="min-w-0">
      <p className={`m-0 border-b border-carbon pb-1.5 ${LABEL}`}>{title}</p>
      {rows.length === 0 && <p className="m-0 border-b border-hairline py-2 text-ink-60">None</p>}
      {rows.map((row, index) => (
        <div key={`${row.label}-${index}`} className="flex justify-between gap-4 border-b border-hairline py-2">
          <span className="min-w-0 wrap-anywhere">{row.label}</span>
          <span className="shrink-0 text-right">{row.value}</span>
        </div>
      ))}
      <div className="flex justify-between gap-4 py-2 font-semibold">
        <span>{totalLabel}</span>
        <span className="text-right">{total}</span>
      </div>
    </div>
  );
}

/** The on-screen payslip. Keep in step with lib/tools/pdf/PayslipPdf.tsx. */
export default function PayslipPaper({ view, brand = null }: { view: PayslipView; brand?: string | null }) {
  return (
    <div className="@container">
      <article
        aria-label="Payslip preview"
        className="dw-paper rounded-sm bg-white p-[clamp(20px,5cqw,40px)] font-title text-[13px] leading-normal text-carbon shadow-mock"
      >
        <header className="flex items-start justify-between gap-6 border-b-2 border-carbon pb-5">
          <div className="min-w-0 wrap-anywhere">
            {view.logo && (
              <img src={view.logo} alt="" className="mb-2.5 block max-h-12 max-w-[140px] object-contain" />
            )}
            <p className="m-0 text-base font-semibold">{view.employer.name || "Your business"}</p>
            {view.employer.lines.map((line, index) => (
              <p key={index} className="m-0 text-ink-60">{line}</p>
            ))}
          </div>
          <div className="shrink-0 text-right">
            <p className="m-0 text-[clamp(24px,6cqw,34px)] leading-[1.1] font-semibold">Payslip</p>
            <p className="mt-1 mb-0 text-ink-60">{view.period}</p>
            <p className={`mt-1 mb-0 ${LABEL}`}>Private and confidential</p>
          </div>
        </header>

        <div className="mt-5 mb-6 grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-5">
          <div className="min-w-0 wrap-anywhere">
            <p className={`m-0 mb-1 ${LABEL}`}>Employee</p>
            <p className="m-0 text-base font-semibold">{view.employee.name || "—"}</p>
            {view.employee.details.map((row) => (
              <p key={row.label} className="m-0 text-ink-60">
                {row.label}: {row.value}
              </p>
            ))}
          </div>
          <dl className="m-0 grid content-start gap-2">
            {view.meta.map((row) => (
              <div key={row.label}>
                <dt className={LABEL}>{row.label}</dt>
                <dd className="m-0 font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-x-8 gap-y-4">
          <Column title="Earnings" rows={view.earnings} totalLabel="Total earnings" total={view.totalEarnings} />
          <Column
            title="Deductions"
            rows={view.deductions}
            totalLabel="Total deductions"
            total={view.totalDeductions}
          />
        </div>

        <div className="dw-paper-total mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-sm bg-carbon px-4 py-3 text-white">
          <span className="font-medium">Net pay</span>
          <span className="text-right text-xl font-semibold wrap-anywhere">{view.netPay}</span>
        </div>

        {view.notes && (
          <div className="mt-5 wrap-anywhere">
            <p className={`m-0 mb-1 ${LABEL}`}>Notes</p>
            <p className="m-0 whitespace-pre-line text-ink-60">{view.notes}</p>
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <PrintoutMark brand={brand} />
        </div>
      </article>
    </div>
  );
}
