import { useEffect, useRef, useState } from "react";
import { Plus, Trash } from "@phosphor-icons/react";
import { formatMoney, parseAmount, type CurrencyCode } from "../../lib/tools/money";
import { newPayLine, type PayLine } from "../../lib/tools/payslip";
import { TextField } from "./fields";

type PayLinesProps = {
  /** "earnings" or "deductions": the prefix of each line's error keys. */
  group: "earnings" | "deductions";
  /** One item of the group, for labels: "Earning", "Deduction". */
  noun: string;
  lines: PayLine[];
  currency: CurrencyCode;
  onChange: (lines: PayLine[]) => void;
  errorFor: (key: string) => string | undefined;
  onBlurField: (key: string) => void;
  /** A problem with the group as a whole, shown on its first amount. */
  groupError?: string;
};

/** Named amounts that add up: earnings or deductions on a payslip. */
export default function PayLines({
  group,
  noun,
  lines,
  currency,
  onChange,
  errorFor,
  onBlurField,
  groupError,
}: PayLinesProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [focusLast, setFocusLast] = useState(0);

  // Move focus into the row just added, once it exists.
  useEffect(() => {
    if (focusLast === 0) return;
    listRef.current?.querySelector<HTMLLIElement>("li:last-child")?.querySelector("input")?.focus();
  }, [focusLast]);

  const update = (id: string, patch: Partial<PayLine>) =>
    onChange(lines.map((line) => (line.id === id ? { ...line, ...patch } : line)));

  const total = lines.reduce((sum, line) => sum + (parseAmount(line.amount) ?? 0), 0);

  return (
    <div className="grid gap-3">
      <ol ref={listRef} className="m-0 grid list-none gap-3 p-0">
        {lines.map((line, index) => (
          <li
            key={line.id}
            role="group"
            aria-label={`${noun} ${index + 1}`}
            className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)_auto] items-start gap-3"
          >
            <TextField
              label="What it's for"
              value={line.label}
              onChange={(label) => update(line.id, { label })}
              onBlur={() => onBlurField(`${group}.${line.id}.label`)}
              error={errorFor(`${group}.${line.id}.label`)}
            />
            <TextField
              label="Amount"
              inputMode="decimal"
              value={line.amount}
              placeholder="0"
              onChange={(amount) => update(line.id, { amount })}
              onBlur={() => onBlurField(`${group}.${line.id}.amount`)}
              error={errorFor(`${group}.${line.id}.amount`) ?? (index === 0 ? groupError : undefined)}
            />
            <button
              type="button"
              onClick={() => {
                onChange(lines.filter((item) => item.id !== line.id));
                addRef.current?.focus();
              }}
              aria-label={`Remove ${noun.toLowerCase()} ${index + 1}`}
              className="mt-[26px] inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-paper-70 transition-colors duration-200 hover:bg-surface-dark hover:text-white"
            >
              <Trash size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          ref={addRef}
          type="button"
          onClick={() => {
            onChange([...lines, newPayLine()]);
            setFocusLast((count) => count + 1);
          }}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-paper-40 px-4 text-sm font-medium text-white transition-colors duration-200 hover:bg-white/10"
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
          Add {noun.toLowerCase()}
        </button>
        <span className="text-sm text-paper-70">
          Total{" "}
          <span className="font-title font-medium text-white">{formatMoney(total, currency)}</span>
        </span>
      </div>
    </div>
  );
}
