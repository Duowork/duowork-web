import { useId } from "react";
import { ChatCircleText, Copy, EnvelopeSimple, PaperPlaneTilt, WhatsappLogo } from "@phosphor-icons/react";
import { REMINDER_TONES } from "../../data/reminders";
import { REMINDER_NOTES } from "../../data/tool-notes";
import { DRAFT_NOTICE } from "../../data/tools";
import { useDraft } from "../../hooks/useDraft";
import { useFieldErrors } from "../../hooks/useFieldErrors";
import { isValidISODate, todayISO } from "../../lib/tools/dates";
import { copyText } from "../../lib/tools/files";
import { CURRENCIES, type CurrencyCode } from "../../lib/tools/money";
import {
  buildReminder,
  createReminderDraft,
  isReminderPristine,
  sampleReminderDraft,
  stageLabel,
  validateReminder,
  type Reminder,
  type ReminderChannel,
  type ReminderDraft,
} from "../../lib/tools/reminder";
import DuoworkLockup from "./DuoworkLockup";
import ToolActions from "./ToolActions";
import Workbench from "./Workbench";
import { FieldGroup, FieldRow, Segmented, SelectField, TextAreaField, TextField } from "./fields";

const CURRENCY_OPTIONS = CURRENCIES.map(({ code, label }) => ({ value: code, label }));

const CHANNELS: readonly { value: ReminderChannel; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
];

const VOICES: readonly { value: ReminderDraft["voice"]; label: string }[] = [
  { value: "person", label: "Myself" },
  { value: "business", label: "My business" },
];

const LABEL = "text-[11px] font-medium tracking-[0.02em] text-ink-60";

function MessagePanel({ reminder, channel }: { reminder: Reminder; channel: ReminderChannel }) {
  return (
    <article
      aria-label="Your message"
      className="dw-paper rounded-sm bg-white p-[clamp(20px,4vw,32px)] text-carbon shadow-mock"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-title text-sm font-semibold">
          {channel === "whatsapp" ? (
            <ChatCircleText size={18} aria-hidden="true" />
          ) : (
            <EnvelopeSimple size={18} aria-hidden="true" />
          )}
          {channel === "whatsapp" ? "WhatsApp message" : "Email"}
        </span>
        <span className="rounded-full bg-volt-tint px-3 py-1 text-xs font-medium">{stageLabel(reminder)}</span>
      </div>

      {channel === "email" && (
        <p className="m-0 mb-3 border-b border-hairline-strong pb-3 text-[15px]">
          <span className={LABEL}>Subject </span>
          <span className="font-medium">{reminder.subject}</span>
        </p>
      )}

      <p
        className={`m-0 text-[15px] leading-relaxed whitespace-pre-line wrap-anywhere ${
          channel === "whatsapp" ? "rounded-xl rounded-tl-sm bg-volt-tint p-4" : ""
        }`}
      >
        {channel === "whatsapp" ? reminder.whatsapp : reminder.email}
      </p>

      <div className="mt-8 flex justify-end">
        <DuoworkLockup className="w-[84px]" />
      </div>
    </article>
  );
}

export default function ReminderEditor() {
  const [draft, setDraft] = useDraft<ReminderDraft>("duowork-tools:reminder:v1", createReminderDraft);
  const finalId = useId();
  const today = todayISO();

  const errors = validateReminder(draft, today);
  const { errorFor, touch, attempt, reset } = useFieldErrors(errors);

  const pristine = isReminderPristine(draft);
  const reminder = buildReminder(pristine ? sampleReminderDraft(draft, today) : draft, today);
  const overdue = isValidISODate(draft.dueDate) && draft.dueDate < today;

  const patch = (changes: Partial<ReminderDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  /** The visitor's own message, or a thrown note of what's missing. */
  const requireReminder = () => {
    const count = Object.keys(errors).length;
    if (count > 0) {
      attempt();
      window.setTimeout(() => {
        document.querySelector<HTMLElement>('#workbench [aria-invalid="true"]')?.focus();
      }, 50);
      throw new Error(
        `${count === 1 ? "One thing needs" : `${count} things need`} fixing before your message is ready.`,
      );
    }
    return buildReminder(draft, today)!;
  };

  const copy = async (text: string, what: string) => {
    if (!(await copyText(text))) {
      throw new Error(`We couldn't reach your clipboard. Select the ${what} in the preview and copy it instead.`);
    }
    return `${what[0].toUpperCase()}${what.slice(1)} copied.`;
  };

  const field = (key: keyof ReminderDraft & string) => ({
    onBlur: () => touch(key),
    error: errorFor(key),
  });

  const form = (
    <form noValidate onSubmit={(event) => event.preventDefault()} className="grid gap-8">
      <p className="m-0 text-[13px] text-paper-70">{DRAFT_NOTICE}</p>

      <FieldGroup legend="Who owes what">
        <TextField
          label="Customer's name"
          value={draft.customerName}
          placeholder="Palmgrove Foods"
          hint="The name you'd greet them by."
          onChange={(customerName) => patch({ customerName })}
          {...field("customerName")}
        />
        <FieldRow>
          <TextField
            label="Amount owed"
            inputMode="decimal"
            value={draft.amount}
            placeholder="450,000"
            onChange={(amount) => patch({ amount })}
            {...field("amount")}
          />
          <SelectField
            label="Currency"
            value={draft.currency}
            options={CURRENCY_OPTIONS}
            onChange={(currency) => patch({ currency: currency as CurrencyCode })}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label="Invoice number"
            optional
            value={draft.invoiceNumber}
            placeholder="INV-0042"
            onChange={(invoiceNumber) => patch({ invoiceNumber })}
          />
          <TextField
            label="Due date"
            type="date"
            value={draft.dueDate}
            onChange={(dueDate) => patch({ dueDate })}
            {...field("dueDate")}
          />
        </FieldRow>
      </FieldGroup>

      <FieldGroup legend="How to say it">
        <div className="grid gap-1.5">
          <span className="text-[13px] font-medium text-paper-70">Tone</span>
          <Segmented
            label="Tone"
            value={draft.tone}
            options={REMINDER_TONES}
            onChange={(tone) => patch({ tone })}
            className="w-fit"
          />
        </div>
        <div className="grid gap-1.5">
          <span className="text-[13px] font-medium text-paper-70">Writing as</span>
          <Segmented
            label="Writing as"
            value={draft.voice}
            options={VOICES}
            onChange={(voice) => patch({ voice })}
            className="w-fit"
          />
        </div>
        {overdue && (
          <label htmlFor={finalId} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-paper-70">
            <input
              id={finalId}
              type="checkbox"
              checked={draft.final}
              onChange={(event) => patch({ final: event.target.checked })}
              className="size-5 cursor-pointer accent-volt"
            />
            {REMINDER_NOTES.finalLabel}
          </label>
        )}
        <TextField
          label="Ask for payment by"
          type="date"
          optional
          value={draft.payBy}
          hint={REMINDER_NOTES.payByHint}
          onChange={(payBy) => patch({ payBy })}
          {...field("payBy")}
        />
      </FieldGroup>

      <FieldGroup legend="How to pay, and who's asking">
        <TextAreaField
          label="Payment details"
          optional
          value={draft.paymentDetails}
          placeholder="Bank name, account name and number, or a payment link"
          onChange={(paymentDetails) => patch({ paymentDetails })}
        />
        <TextField
          label="Sign off as"
          optional
          value={draft.senderName}
          placeholder="Tolu, Harmattan Studio"
          onChange={(senderName) => patch({ senderName })}
        />
      </FieldGroup>

      <FieldGroup legend="Where to send it">
        <FieldRow>
          <TextField
            label="Their WhatsApp number"
            type="tel"
            optional
            value={draft.customerPhone}
            placeholder="0803 000 0000"
            onChange={(customerPhone) => patch({ customerPhone })}
            {...field("customerPhone")}
          />
          <TextField
            label="Their email"
            type="email"
            optional
            value={draft.customerEmail}
            onChange={(customerEmail) => patch({ customerEmail })}
            {...field("customerEmail")}
          />
        </FieldRow>
      </FieldGroup>
    </form>
  );

  const whatsapp = draft.channel === "whatsapp";

  return (
    <Workbench
      form={form}
      sampleNote={pristine ? "An example reminder. Yours replaces it as you type." : undefined}
      preview={
        reminder ? (
          <MessagePanel reminder={reminder} channel={draft.channel} />
        ) : (
          <p className="dw-no-print m-0 rounded-sm border border-dashed border-paper-40 p-6 text-[15px] text-paper-70">
            Add their name, the amount and the due date, and your message appears here.
          </p>
        )
      }
      actions={
        <div className="grid gap-4">
          <Segmented
            label="Send by"
            value={draft.channel}
            options={CHANNELS}
            onChange={(channel) => patch({ channel })}
            className="w-fit"
          />
          <ToolActions
            primary={{
              label: whatsapp ? "Copy message" : "Copy email",
              icon: Copy,
              run: () => {
                const own = requireReminder();
                return whatsapp ? copy(own.whatsapp, "message") : copy(own.email, "email");
              },
            }}
            secondary={[
              whatsapp
                ? {
                    label: "Open WhatsApp",
                    icon: WhatsappLogo,
                    run: () => {
                      window.open(requireReminder().whatsappLink, "_blank", "noopener,noreferrer");
                      return "Opening WhatsApp. Nothing is sent until you press send.";
                    },
                  }
                : {
                    label: "Open in email app",
                    icon: PaperPlaneTilt,
                    run: () => {
                      window.location.href = requireReminder().emailLink;
                      return "Opening your email app. Nothing is sent until you press send.";
                    },
                  },
              ...(whatsapp
                ? []
                : [
                    {
                      label: "Copy subject",
                      icon: Copy,
                      run: () => copy(requireReminder().subject, "subject"),
                    },
                  ]),
            ]}
            onClear={() => {
              setDraft({ ...createReminderDraft(), channel: draft.channel });
              reset();
            }}
          />
          <p className="m-0 text-[13px] text-paper-70">{REMINDER_NOTES.sendHint}</p>
        </div>
      }
    />
  );
}
