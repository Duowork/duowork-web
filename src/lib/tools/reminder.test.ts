import { describe, expect, it } from "vitest";
import { REMINDER_TONES } from "../../data/reminders";
import {
  buildReminder,
  createReminderDraft,
  daysBetween,
  reminderStage,
  stageLabel,
  validateReminder,
  type ReminderDraft,
} from "./reminder";

const TODAY = "2026-11-27";

const draftWith = (overrides: Partial<ReminderDraft>): ReminderDraft => ({
  ...createReminderDraft(),
  customerName: "Ada",
  invoiceNumber: "INV-0042",
  amount: "450,000",
  dueDate: "2026-11-15",
  ...overrides,
});

describe("stage", () => {
  it("follows the due date", () => {
    expect(daysBetween(TODAY, "2026-12-02")).toBe(5);
    expect(daysBetween(TODAY, "2026-11-15")).toBe(-12);
    expect(reminderStage("2026-12-02", TODAY, false)).toBe("soon");
    expect(reminderStage(TODAY, TODAY, false)).toBe("today");
    expect(reminderStage("2026-11-15", TODAY, false)).toBe("overdue");
    expect(reminderStage("2026-11-15", TODAY, true)).toBe("final");
  });

  it("only allows a final reminder once the invoice is overdue", () => {
    expect(reminderStage("2026-12-02", TODAY, true)).toBe("soon");
  });

  it("describes itself", () => {
    expect(stageLabel(buildReminder(draftWith({}), TODAY)!)).toBe("Overdue by 12 days");
    expect(stageLabel(buildReminder(draftWith({ dueDate: "2026-11-28" }), TODAY)!)).toBe("Due in 1 day");
  });
});

describe("messages", () => {
  const dueDates = { soon: "2026-12-02", today: TODAY, overdue: "2026-11-15", final: "2026-10-28" };

  it("fill in every stage, tone and voice, with nothing left blank or unkind", () => {
    for (const [stage, dueDate] of Object.entries(dueDates)) {
      for (const { value: tone } of REMINDER_TONES) {
        for (const voice of ["person", "business"] as const) {
          const reminder = buildReminder(
            draftWith({ dueDate, tone, voice, final: stage === "final", senderName: "Tolu" }),
            TODAY,
          )!;
          expect(reminder.stage).toBe(stage);

          for (const text of [reminder.whatsapp, reminder.email, reminder.subject]) {
            expect(text).not.toMatch(/undefined|null|NaN|\$\{/);
            expect(text).not.toMatch(/sorry|apolog|legal|court|lawyer|penalt|consequence|failure to|!/i);
          }
          expect(reminder.whatsapp).toContain("₦450,000.00");
          expect(reminder.email).toMatch(/invoice INV-0042/i);
          expect(reminder.whatsapp.endsWith("\nTolu")).toBe(true);
          if (voice === "business") expect(reminder.email).not.toMatch(/\b(I|I'm|I've|I'd|me|my)\b/);
        }
      }
    }
  });

  it("assembles a WhatsApp message", () => {
    expect(
      buildReminder(draftWith({ paymentDetails: "Sample Bank, 0000000000", senderName: "Tolu" }), TODAY)!
        .whatsapp,
    ).toBe(
      [
        "Hi Ada,",
        "I'm following up on invoice INV-0042 for ₦450,000.00, which was due on 15 November 2026. It may simply have slipped through, so could you let me know when you expect to pay? If it's already on its way, thank you.",
        "Payment details:\nSample Bank, 0000000000",
        "Thank you,\nTolu",
      ].join("\n\n"),
    );
  });

  it("uses a chosen deadline and never invents one", () => {
    const withDate = buildReminder(draftWith({ tone: "firm", payBy: "2026-12-04" }), TODAY)!;
    expect(withDate.email).toContain("by 4 December 2026");
    const without = buildReminder(draftWith({ tone: "firm" }), TODAY)!;
    expect(without.email).toContain("as soon as possible");
    expect(without.email).not.toMatch(/within \d|days of/);
  });

  it("reads naturally without an invoice number or a sign-off", () => {
    const reminder = buildReminder(draftWith({ invoiceNumber: "", tone: "professional" }), TODAY)!;
    expect(reminder.email).toContain("The invoice for ₦450,000.00 was due");
    expect(reminder.subject).toBe("Overdue: invoice for ₦450,000.00");
    expect(reminder.email.endsWith("Kind regards.")).toBe(true);
  });

  it("builds links that open the right app with the message ready", () => {
    const reminder = buildReminder(
      draftWith({ customerPhone: "0803 000 0000", customerEmail: "ada@palmgrove.co" }),
      TODAY,
    )!;
    expect(reminder.whatsappLink.startsWith("https://wa.me/2348030000000?text=Hi%20Ada%2C")).toBe(true);
    expect(decodeURIComponent(reminder.whatsappLink.split("text=")[1])).toBe(reminder.whatsapp);
    expect(reminder.emailLink.startsWith("mailto:ada@palmgrove.co?subject=")).toBe(true);
    expect(reminder.emailLink).toContain("%0D%0A");

    const noNumber = buildReminder(draftWith({}), TODAY)!;
    expect(noNumber.whatsappLink.startsWith("https://wa.me/?text=")).toBe(true);
  });
});

describe("validateReminder", () => {
  it("requires the essentials and checks the optional fields", () => {
    expect(validateReminder(draftWith({}), TODAY)).toEqual({});
    expect(Object.keys(validateReminder(createReminderDraft(), TODAY)).sort()).toEqual([
      "amount",
      "customerName",
      "dueDate",
    ]);
    const errors = validateReminder(
      draftWith({ payBy: "2026-11-01", customerPhone: "12", customerEmail: "nope" }),
      TODAY,
    );
    expect(Object.keys(errors).sort()).toEqual(["customerEmail", "customerPhone", "payBy"]);
  });
});
