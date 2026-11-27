/** Short explanations that sit beside a tool rather than in its form. */

export const QUOTE_VS_INVOICE = {
  lead: "Quotation or invoice?",
  body: "A quotation offers a price before the work starts, and your customer can accept or decline it. An invoice asks for payment once the work is agreed or done.",
};

/**
 * Checked against the Act itself on 8 November 2026: section 147 of the Nigeria
 * Tax Act 2025 charges VAT "at the rate of 7.5%", and the Act commenced on
 * 1 January 2026. Re-check before changing either, and keep the source shown.
 */
export const NIGERIA_VAT = {
  rate: "7.5",
  label: "Nigeria's standard rate",
  source: "Nigeria Tax Act 2025, section 147, in force from 1 January 2026.",
};

export const VAT_DISCLAIMER =
  "This works out VAT on a price. It doesn't tell you what you owe: that depends on whether you must register, which of your sales are exempt or zero-rated, and the VAT you can reclaim on purchases. Check with a tax adviser or the Nigeria Revenue Service.";

export const VAT_MODES = {
  exclusive: {
    label: "Add VAT",
    amountLabel: "Price before VAT",
    resultLabel: "Price with VAT",
  },
  inclusive: {
    label: "Remove VAT",
    amountLabel: "Price including VAT",
    resultLabel: "Price before VAT",
  },
} as const;

export const MARGIN_METRICS = {
  revenue: "What your customers pay in total.",
  totalCost: "What those sales cost you, including the other costs.",
  profit: "Revenue minus cost: what's left before overheads like rent and salaries.",
  margin: "Profit as a share of the selling price.",
  markup: "Profit as a share of the cost.",
  unitProfit: "What each unit sold leaves you.",
};

/** The margin-or-markup explainer, using the visitor's own figures. */
export function marginExplainer(figures: {
  profit: string;
  price: string;
  cost: string;
  margin: string;
  markup: string;
}) {
  return `On these figures, ${figures.profit} profit is ${figures.margin} of the ${figures.price} you charge (your margin) but ${figures.markup} of the ${figures.cost} it costs you (your markup). Same profit, two percentages. Pricing a 50% markup doesn't give you a 50% margin.`;
}

export const QR_COLOUR_NOTE =
  "Every option keeps dark squares on a light background with strong contrast, which is what phone cameras need to scan reliably.";

/** Shown in place of DRAFT_NOTICE: salary details are never stored. */
export const PAYSLIP_NOTICE =
  "Salary details aren't saved anywhere, not even in this tab, and aren't sent to us. Leaving or reloading the page clears them, so download each payslip before you move on.";

export const PAYSLIP_AMOUNTS_HINT =
  "Enter the amounts you've worked out. This tool adds them up but doesn't calculate tax or pension, because those depend on each person's circumstances.";

export const UTM_FIELD_NOTES: Record<
  "source" | "medium" | "campaign" | "term" | "content",
  { label: string; hint: string; examples: string[] }
> = {
  source: {
    label: "Source",
    hint: "Where the visit comes from: the site, app or publication.",
    examples: ["instagram", "facebook", "whatsapp", "linkedin", "x", "google", "newsletter"],
  },
  medium: {
    label: "Medium",
    hint: "The kind of channel it came through.",
    examples: ["social", "paid_social", "email", "cpc", "referral", "display", "print"],
  },
  campaign: {
    label: "Campaign name",
    hint: "The promotion or reason for the link, so you can compare campaigns.",
    examples: ["december_sale", "product_launch", "back_to_school"],
  },
  term: {
    label: "Term",
    hint: "For paid search: the keyword you bid on.",
    examples: [],
  },
  content: {
    label: "Content",
    hint: "Tells apart links in the same campaign, like two buttons in one email.",
    examples: ["header_button", "footer_link", "bio_link"],
  },
};

export const UTM_CASE_NOTE =
  "Analytics treat capitals and spaces as different values, so Instagram and instagram show up as two sources. Lowercase with underscores keeps reports tidy.";

export const FREELANCE_NOTES = {
  utilisationHint:
    "The share of working hours a client actually pays for. Admin, sales, invoicing and learning take the rest; many freelancers find half to two-thirds of their time is billable.",
  taxHint:
    "The share of what you earn that you set aside for tax. Check what applies to you; this tool doesn't work out tax.",
  savingsHint:
    "A buffer on top of income and costs, for savings, quiet months and new equipment.",
  disclaimer:
    "This is what your own figures say you need to charge, not a market rate. Check it against what clients in your field pay, and adjust your targets or your hours if the two are far apart.",
};

export const REMINDER_NOTES = {
  finalLabel: "This is my last reminder",
  payByHint:
    "Optional. Only add a date if you mean to hold to it; without one, the message asks for payment as soon as possible.",
  sendHint:
    "Nothing is sent from here. The buttons open WhatsApp or your email app with the message ready, and you press send.",
};

/** The optional logo that replaces Duowork's mark at the bottom right. */
export const BRANDING = {
  legend: "Branding",
  label: "Brand the printout",
  hint: "Your logo replaces the Duowork mark in the bottom-right corner, on screen, in print and in downloads. It applies to every tool in this tab. Leave it empty to keep Duowork's.",
  addLabel: "Add your logo",
  useAbove: "Use the logo above",
};

/** What the UTM preview says while the link is still being filled in. */
export const UTM_PROGRESS = {
  soFar: "Your link so far",
  finished: "Your tracking link",
  /** `items` reads like "a medium and a campaign name". */
  finish: (items: string) =>
    `Add ${items} to finish the link. Analytics needs a source, a medium and a campaign name to sort your visits.`,
  qrLater: "The QR code appears once the link is finished.",
  start: "Start with the page address, and your link builds here as you type.",
  badUrl: (url: string) =>
    `“${url}” doesn't look like a web address yet. Try something like yourbusiness.com/menu.`,
};
