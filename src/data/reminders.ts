/**
 * Payment reminder wording. Respectful at every tone: no threats, no invented
 * consequences or deadlines, no grovelling. "Firm" means direct, not hostile.
 * A deadline only appears when the sender has chosen one (payBy).
 */

export type ReminderStage = "soon" | "today" | "overdue" | "final";
export type ReminderTone = "friendly" | "professional" | "firm";

export type ReminderContext = {
  name: string;
  /** "invoice INV-0042", or "the invoice" when there's no number. */
  invoice: string;
  /** For subject lines: "invoice INV-0042", or "invoice for ₦450,000". */
  ref: string;
  amount: string;
  due: string;
  /** "12 days" */
  days: string;
  /** A date the sender chose, or "". */
  payBy: string;
  /** Writing as a business ("we") rather than a person ("I"). */
  we: boolean;
};

type Copy = (c: ReminderContext) => string;

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Picks the wording for a person or a business. */
const as = (c: ReminderContext, person: string, business: string) => (c.we ? business : person);

const by = (c: ReminderContext, otherwise: string) => (c.payBy ? `by ${c.payBy}` : otherwise);

export const REMINDER_STAGES: Record<ReminderStage, string> = {
  soon: "Due soon",
  today: "Due today",
  overdue: "Overdue",
  final: "Final reminder",
};

export const REMINDER_TONES: { value: ReminderTone; label: string }[] = [
  { value: "friendly", label: "Friendly" },
  { value: "professional", label: "Professional" },
  { value: "firm", label: "Firm" },
];

export const GREETINGS: Record<ReminderTone, { whatsapp: Copy; email: Copy }> = {
  friendly: { whatsapp: (c) => `Hi ${c.name},`, email: (c) => `Hi ${c.name},` },
  professional: { whatsapp: (c) => `Hello ${c.name},`, email: (c) => `Dear ${c.name},` },
  firm: { whatsapp: (c) => `Hello ${c.name},`, email: (c) => `Dear ${c.name},` },
};

export const BODIES: Record<ReminderStage, Record<ReminderTone, Copy>> = {
  soon: {
    friendly: (c) =>
      `Just a friendly reminder that ${c.invoice} for ${c.amount} is due on ${c.due}. If it's already on its way, thank you.`,
    professional: (c) =>
      `This is a reminder that ${c.invoice} for ${c.amount} is due for payment on ${c.due}.`,
    firm: (c) =>
      `${cap(c.invoice)} for ${c.amount} is due on ${c.due}. Please make sure payment is made by then.`,
  },
  today: {
    friendly: (c) =>
      `A quick reminder that ${c.invoice} for ${c.amount} is due today. If you've already paid, thank you, and please ignore this message.`,
    professional: (c) =>
      `This is a reminder that ${c.invoice} for ${c.amount} is due for payment today, ${c.due}.`,
    firm: (c) =>
      `${cap(c.invoice)} for ${c.amount} is due today. Please arrange payment before the end of the day.`,
  },
  overdue: {
    friendly: (c) =>
      `${as(c, "I'm", "We're")} following up on ${c.invoice} for ${c.amount}, which was due on ${c.due}. It may simply have slipped through, so could you let ${as(c, "me", "us")} know when you expect to pay? If it's already on its way, thank you.`,
    professional: (c) =>
      `${cap(c.invoice)} for ${c.amount} was due on ${c.due} and is now ${c.days} overdue. Please arrange payment ${by(c, "at your earliest convenience")}, or let ${as(c, "me", "us")} know if anything is holding it up.`,
    firm: (c) =>
      `${cap(c.invoice)} for ${c.amount} was due on ${c.due} and is now ${c.days} overdue. Please make payment ${by(c, "as soon as possible")} and confirm once it's done.`,
  },
  final: {
    friendly: (c) =>
      `${as(c, "I've", "We've")} sent a few reminders about ${c.invoice} for ${c.amount}, which was due on ${c.due}, and haven't heard back. ${as(c, "I'd", "We'd")} like to settle this between us, so please get in touch ${by(c, "as soon as you can")} to arrange payment.`,
    professional: (c) =>
      `This is ${as(c, "my", "our")} final reminder about ${c.invoice} for ${c.amount}, which was due on ${c.due} and is now ${c.days} overdue. Please arrange payment ${by(c, "as soon as possible")}, or contact ${as(c, "me", "us")} so we can agree a way forward.`,
    firm: (c) =>
      `This is a final reminder that ${c.invoice} for ${c.amount} is ${c.days} overdue. Please pay the full amount ${by(c, "without further delay")}. If there's a reason you can't, contact ${as(c, "me", "us")} straight away so we can discuss it.`,
  },
};

/** Email only: an easy way to raise a problem with the invoice. */
export const EMAIL_QUESTIONS: Record<ReminderTone, string> = {
  friendly: "If you have any questions about the invoice, just reply to this email.",
  professional: "If you have any questions about this invoice, please reply to this email.",
  firm: "If you think this reminder has been sent in error, please reply to this email.",
};

export const CLOSINGS: Record<ReminderTone, { whatsapp: string; email: string }> = {
  friendly: { whatsapp: "Thank you,", email: "Thank you," },
  professional: { whatsapp: "Thank you,", email: "Kind regards," },
  firm: { whatsapp: "Regards,", email: "Regards," },
};

export const SUBJECTS: Record<ReminderStage, Record<ReminderTone, Copy>> = {
  soon: {
    friendly: (c) => `Reminder: ${c.ref} due on ${c.due}`,
    professional: (c) => `Reminder: ${c.ref} due on ${c.due}`,
    firm: (c) => `Payment due on ${c.due}: ${c.ref}`,
  },
  today: {
    friendly: (c) => `${cap(c.ref)} is due today`,
    professional: (c) => `${cap(c.ref)} is due today`,
    firm: (c) => `Payment due today: ${c.ref}`,
  },
  overdue: {
    friendly: (c) => `Following up on ${c.ref}`,
    professional: (c) => `Overdue: ${c.ref}`,
    firm: (c) => `Overdue payment: ${c.ref}, ${c.days} late`,
  },
  final: {
    friendly: (c) => `Final reminder: ${c.ref}`,
    professional: (c) => `Final reminder: ${c.ref}`,
    firm: (c) => `Final reminder: ${c.ref}, ${c.days} overdue`,
  },
};

export const PAYMENT_DETAILS_LABEL = "Payment details:";

export const REMINDER_SAMPLE = {
  customerName: "Palmgrove Foods",
  invoiceNumber: "INV-0042",
  amount: "450,000",
  daysOverdue: 12,
  paymentDetails: "Bank transfer to Harmattan Studio\nSample Bank, 0000000000",
  senderName: "Tolu, Harmattan Studio",
};
