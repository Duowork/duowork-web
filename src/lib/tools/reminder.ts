import {
  BODIES,
  CLOSINGS,
  EMAIL_QUESTIONS,
  GREETINGS,
  PAYMENT_DETAILS_LABEL,
  REMINDER_SAMPLE,
  SUBJECTS,
  type ReminderContext,
  type ReminderStage,
  type ReminderTone,
} from "../../data/reminders";
import { addDaysISO, formatDate, isValidISODate, todayISO } from "./dates";
import { whatsappDigits } from "./links";
import { DEFAULT_CURRENCY, formatMoney, parseAmount, type CurrencyCode } from "./money";

/** The payment reminder generator. See document.ts for how the layers fit. */

export type ReminderChannel = "whatsapp" | "email";

export type ReminderDraft = {
  channel: ReminderChannel;
  tone: ReminderTone;
  /** Writing as a business ("we") or a person ("I"). */
  voice: "person" | "business";
  /** Only applies once the invoice is overdue. */
  final: boolean;
  currency: CurrencyCode;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
  payBy: string;
  paymentDetails: string;
  senderName: string;
};

export type Reminder = {
  stage: ReminderStage;
  /** Positive: days until due. Negative: days overdue. */
  daysUntilDue: number;
  whatsapp: string;
  subject: string;
  email: string;
  whatsappLink: string;
  emailLink: string;
};

export type ReminderErrors = Record<string, string>;

export const createReminderDraft = (): ReminderDraft => ({
  channel: "whatsapp",
  tone: "friendly",
  voice: "person",
  final: false,
  currency: DEFAULT_CURRENCY,
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  invoiceNumber: "",
  amount: "",
  dueDate: "",
  payBy: "",
  paymentDetails: "",
  senderName: "",
});

const hasText = (value: string) => value.trim() !== "";

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** Whole days from one ISO date to another; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const utc = (iso: string) => {
    const [year, month, day] = iso.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((utc(to) - utc(from)) / 86400000);
}

export function reminderStage(dueDate: string, today: string, final: boolean): ReminderStage {
  const days = daysBetween(today, dueDate);
  if (days > 0) return "soon";
  if (days === 0) return "today";
  return final ? "final" : "overdue";
}

/** Content fields only: tone, channel and the like are settings. */
export const isReminderPristine = (draft: ReminderDraft) =>
  ![
    draft.customerName,
    draft.customerPhone,
    draft.customerEmail,
    draft.invoiceNumber,
    draft.amount,
    draft.dueDate,
    draft.payBy,
    draft.paymentDetails,
    draft.senderName,
  ].some(hasText);

export function sampleReminderDraft(draft: ReminderDraft, today: string): ReminderDraft {
  return {
    ...draft,
    customerName: REMINDER_SAMPLE.customerName,
    invoiceNumber: REMINDER_SAMPLE.invoiceNumber,
    amount: REMINDER_SAMPLE.amount,
    dueDate: addDaysISO(today, -REMINDER_SAMPLE.daysOverdue),
    paymentDetails: REMINDER_SAMPLE.paymentDetails,
    senderName: REMINDER_SAMPLE.senderName,
  };
}

export function validateReminder(draft: ReminderDraft, today = todayISO()): ReminderErrors {
  const errors: ReminderErrors = {};

  if (!hasText(draft.customerName)) {
    errors.customerName = "Add the name you'd greet them by.";
  }
  const amount = parseAmount(draft.amount);
  if (amount === null || amount === 0) {
    errors.amount = "Enter the amount still owed, using numbers only, like 450,000.";
  }
  if (!isValidISODate(draft.dueDate)) {
    errors.dueDate = "Choose the date the invoice was due.";
  }
  if (hasText(draft.payBy)) {
    if (!isValidISODate(draft.payBy)) {
      errors.payBy = "Choose a valid date, or leave this empty.";
    } else if (draft.payBy < today) {
      errors.payBy = "This date has already passed. Choose a later one.";
    }
  }
  if (hasText(draft.customerPhone) && !whatsappDigits(draft.customerPhone)) {
    errors.customerPhone = "Enter a WhatsApp number, like 0803 000 0000, or leave it empty.";
  }
  if (hasText(draft.customerEmail) && !isEmail(draft.customerEmail)) {
    errors.customerEmail = "Enter an email address, or leave it empty.";
  }

  return errors;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Null while the draft isn't valid. `today` is passed in so tests are stable. */
export function buildReminder(draft: ReminderDraft, today = todayISO()): Reminder | null {
  if (Object.keys(validateReminder(draft, today)).length > 0) return null;

  const daysUntilDue = daysBetween(today, draft.dueDate);
  const stage = reminderStage(draft.dueDate, today, draft.final);
  const amount = formatMoney(parseAmount(draft.amount)!, draft.currency);
  const number = draft.invoiceNumber.trim();

  const context: ReminderContext = {
    name: draft.customerName.trim(),
    invoice: number ? `invoice ${number}` : "the invoice",
    ref: number ? `invoice ${number}` : `invoice for ${amount}`,
    amount,
    due: formatDate(draft.dueDate),
    days: plural(Math.abs(daysUntilDue), "day"),
    payBy: hasText(draft.payBy) ? formatDate(draft.payBy) : "",
    we: draft.voice === "business",
  };

  const tone = draft.tone;
  const body = BODIES[stage][tone](context);
  const payment = hasText(draft.paymentDetails)
    ? `${PAYMENT_DETAILS_LABEL}\n${draft.paymentDetails.trim()}`
    : "";
  const signature = (closing: string) =>
    hasText(draft.senderName) ? `${closing}\n${draft.senderName.trim()}` : closing.replace(/,$/, ".");

  const whatsapp = [GREETINGS[tone].whatsapp(context), body, payment, signature(CLOSINGS[tone].whatsapp)]
    .filter(Boolean)
    .join("\n\n");

  const email = [
    GREETINGS[tone].email(context),
    body,
    payment,
    EMAIL_QUESTIONS[tone],
    signature(CLOSINGS[tone].email),
  ]
    .filter(Boolean)
    .join("\n\n");

  const subject = SUBJECTS[stage][tone](context);
  const phone = hasText(draft.customerPhone) ? whatsappDigits(draft.customerPhone) : "";
  // RFC 6068 wants CRLF line breaks in mailto bodies.
  const encode = (text: string) => encodeURIComponent(text.replace(/\n/g, "\r\n"));

  return {
    stage,
    daysUntilDue,
    whatsapp,
    subject,
    email,
    whatsappLink: `https://wa.me/${phone}?text=${encodeURIComponent(whatsapp)}`,
    emailLink: `mailto:${draft.customerEmail.trim()}?subject=${encode(subject)}&body=${encode(email)}`,
  };
}

/** How the stage reads above the message: "Overdue by 12 days". */
export function stageLabel(reminder: Reminder): string {
  const days = Math.abs(reminder.daysUntilDue);
  switch (reminder.stage) {
    case "soon":
      return `Due in ${plural(days, "day")}`;
    case "today":
      return "Due today";
    case "overdue":
      return `Overdue by ${plural(days, "day")}`;
    case "final":
      return `Final reminder, ${plural(days, "day")} overdue`;
  }
}
