import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SITE_META, TOOLS, relatedTools, searchTools } from "../../data/tools";
import InvoiceGenerator from "./InvoiceGenerator";
import QuotationGenerator from "./QuotationGenerator";
import { addDaysISO, todayISO } from "../../lib/tools/dates";
import { createDraft } from "../../lib/tools/document";
import FreelanceRateCalculator from "./FreelanceRateCalculator";
import PaymentReminderGenerator from "./PaymentReminderGenerator";
import PayslipGenerator from "./PayslipGenerator";
import ProfitMarginCalculator from "./ProfitMarginCalculator";
import QrCodeGenerator from "./QrCodeGenerator";
import ReceiptGenerator from "./ReceiptGenerator";
import UtmBuilder from "./UtmBuilder";
import VatCalculator from "./VatCalculator";
import ToolsHome from "./ToolsHome";

const renderPage = (page: React.ReactNode) =>
  render(<MemoryRouter>{page}</MemoryRouter>);

beforeAll(() => {
  // jsdom has no IntersectionObserver, which <Reveal> relies on.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

beforeEach(() => window.sessionStorage.clear());

const preview = () => screen.getByRole("article");

/** Looked up each time: the panel is rebuilt whenever a field is briefly empty. */
const results = () => within(screen.getByRole("article", { name: "Your results" }));

describe("invoice generator", () => {
  it("shows a labelled sample until the visitor starts typing", async () => {
    const user = userEvent.setup();
    renderPage(<InvoiceGenerator />);

    expect(screen.getByText(/this is a sample/i)).toBeInTheDocument();
    expect(within(preview()).getAllByText("Harmattan Studio").length).toBeGreaterThan(0);

    await user.type(screen.getByLabelText("Business name"), "Acme");

    expect(screen.queryByText(/this is a sample/i)).not.toBeInTheDocument();
    expect(within(preview()).queryByText("Harmattan Studio")).not.toBeInTheDocument();
    expect(within(preview()).getAllByText("Acme").length).toBeGreaterThan(0);
  });

  it("adds and removes lines and keeps the totals right", async () => {
    const user = userEvent.setup();
    renderPage(<InvoiceGenerator />);

    await user.type(screen.getByLabelText("Item 1"), "Design");
    await user.clear(screen.getAllByLabelText("Quantity")[0]);
    await user.type(screen.getAllByLabelText("Quantity")[0], "2");
    await user.type(screen.getAllByLabelText("Unit price")[0], "1,000");

    await user.click(screen.getByRole("button", { name: "Add another item" }));
    // Focus lands in the new row, ready to type.
    expect(screen.getByLabelText("Item 2")).toHaveFocus();
    await user.keyboard("Hosting");
    await user.type(screen.getAllByLabelText("Unit price")[1], "500");

    await user.type(screen.getByLabelText(/Tax rate/), "10");

    // 2,000 + 500 = 2,500; plus 10% = 2,750
    const paper = within(preview());
    expect(paper.getByText("₦2,500.00")).toBeInTheDocument();
    expect(paper.getByText("₦250.00")).toBeInTheDocument();
    expect(paper.getByText("₦2,750.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove item 2" }));
    expect(paper.queryByText("Hosting")).not.toBeInTheDocument();
    // 2,000; plus 10% = 2,200
    expect(paper.getByText("₦2,200.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add another item" })).toHaveFocus();
  });

  it("blocks export of an unfinished invoice and says why", async () => {
    const user = userEvent.setup();
    renderPage(<InvoiceGenerator />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Download PDF/ }));

    expect(await screen.findByText(/need fixing before your invoice is ready/)).toBeInTheDocument();
    expect(screen.getByLabelText("Business name")).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(screen.getByLabelText("Business name")).toHaveFocus());
  });

  it("shows a field's error when you leave it, not before", async () => {
    const user = userEvent.setup();
    renderPage(<InvoiceGenerator />);

    const field = screen.getByLabelText("Business name");
    await user.click(field);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole("alert")).toHaveTextContent(/business name/);
  });

  it("keeps the draft through a reload, and clears it on request", async () => {
    const user = userEvent.setup();
    const { unmount } = renderPage(<InvoiceGenerator />);

    await user.type(screen.getByLabelText("Business name"), "Acme");
    unmount();

    renderPage(<InvoiceGenerator />);
    expect(screen.getByLabelText("Business name")).toHaveValue("Acme");

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByLabelText("Business name")).toHaveValue("Acme");
    await user.click(screen.getByRole("button", { name: "Yes, clear" }));
    expect(screen.getByLabelText("Business name")).toHaveValue("");
  });
});

describe("quotation generator", () => {
  it("explains itself and frames the document as a proposal", () => {
    renderPage(<QuotationGenerator />);
    expect(screen.getByText("Quotation or invoice?")).toBeInTheDocument();
    expect(screen.getByLabelText(/Valid until/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Terms and conditions/)).toBeInTheDocument();
    expect(within(preview()).getByText(/not a request for payment/)).toBeInTheDocument();
  });
});

describe("receipt generator", () => {
  it("switches layout and shows what was typed", async () => {
    const user = userEvent.setup();
    renderPage(<ReceiptGenerator />);

    await user.type(screen.getByLabelText("Amount paid"), "25,000");
    await user.click(screen.getByRole("button", { name: "Compact" }));

    expect(within(preview()).getByText("₦25,000.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Compact" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("profit margin calculator", () => {
  it("shows an example, then the visitor's own margin and markup", async () => {
    const user = userEvent.setup();
    renderPage(<ProfitMarginCalculator />);

    expect(screen.getByText(/An example/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("What it costs you"), "8,000");
    await user.type(screen.getByLabelText("What you sell it for"), "10,000");

    // 2,000 profit: 20% of the price, 25% of the cost.
    expect(results().getAllByText("20%").length).toBeGreaterThan(0);
    expect(results().getByText("25%")).toBeInTheDocument();
    expect(results().getByText(/Margin or markup\?/)).toBeInTheDocument();

    await user.clear(screen.getByLabelText("What it costs you"));
    await user.type(screen.getByLabelText("What it costs you"), "12,000");
    expect(results().getByText("You're losing")).toBeInTheDocument();
  });
});

describe("VAT calculator", () => {
  it("adds and removes VAT at the standard rate, with the source shown", async () => {
    const user = userEvent.setup();
    renderPage(<VatCalculator />);

    expect(screen.getByLabelText("VAT rate (%)")).toHaveValue("7.5");
    await user.type(screen.getByLabelText("Price before VAT"), "10,000");
    expect(results().getAllByText("₦10,750.00").length).toBeGreaterThan(0);
    expect(results().getByText(/Nigeria Tax Act 2025, section 147/)).toBeInTheDocument();
    expect(results().getByText(/doesn't tell you what you owe/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove VAT" }));
    // 10,000 ÷ 1.075, shown as the headline and in the breakdown.
    expect(results().getAllByText("₦9,302.33")).toHaveLength(2);

    await user.clear(screen.getByLabelText("VAT rate (%)"));
    await user.type(screen.getByLabelText("VAT rate (%)"), "10");
    expect(results().getByText(/the rate you entered/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Use Nigeria's standard rate/ }));
    expect(screen.getByLabelText("VAT rate (%)")).toHaveValue("7.5");
  });
});

describe("QR code generator", () => {
  it("makes a Wi-Fi code without ever saving the password", async () => {
    const user = userEvent.setup();
    renderPage(<QrCodeGenerator />);

    expect(screen.getByRole("img", { name: /QR code\. Opens https:\/\/www\.duowork\.tech/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Wi-Fi" }));
    await user.type(screen.getByLabelText("Network name"), "Shop Guest");
    await user.type(screen.getByLabelText("Password"), "secret123");

    expect(screen.getByRole("img", { name: /Joins the Wi-Fi network “Shop Guest”/ })).toBeInTheDocument();
    const saved = window.sessionStorage.getItem("duowork-tools:qr:v1") ?? "";
    expect(saved).toContain("Shop Guest");
    expect(saved).not.toContain("secret123");
  });

  it("blocks a download until the details are valid", async () => {
    const user = userEvent.setup();
    renderPage(<QrCodeGenerator />);

    await user.type(screen.getByLabelText("Web address"), "not a link");
    await user.click(screen.getByRole("button", { name: /Download PNG/ }));
    expect(await screen.findByText(/fixing before your code is ready/)).toBeInTheDocument();
    expect(screen.getByLabelText("Web address")).toHaveAttribute("aria-invalid", "true");
  });
});

describe("payslip generator", () => {
  it("totals a payslip and never stores salary details", async () => {
    const user = userEvent.setup();
    renderPage(<PayslipGenerator />);

    expect(screen.getByText(/This is a sample/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Business name"), "Acme");
    await user.type(screen.getByLabelText("Full name"), "Ada Obi");

    const earning = within(screen.getByRole("group", { name: "Earning 1" }));
    await user.type(earning.getByLabelText("Amount"), "300,000");
    const deduction = within(screen.getByRole("group", { name: "Deduction 1" }));
    await user.type(deduction.getByLabelText("Amount"), "12,345.67");

    const paper = within(screen.getByRole("article", { name: "Payslip preview" }));
    expect(paper.getByText("₦287,654.33")).toBeInTheDocument();
    expect(paper.getByText("Ada Obi")).toBeInTheDocument();

    const stored = Object.keys(window.sessionStorage).map((key) => window.sessionStorage.getItem(key)).join("");
    expect(stored).not.toContain("300,000");
    expect(stored).not.toContain("Ada Obi");
  });

  it("refuses deductions larger than earnings, then moves to the next employee", async () => {
    const user = userEvent.setup();
    renderPage(<PayslipGenerator />);

    await user.type(screen.getByLabelText("Business name"), "Acme");
    await user.type(screen.getByLabelText("Full name"), "Ada Obi");
    await user.type(within(screen.getByRole("group", { name: "Earning 1" })).getByLabelText("Amount"), "100");
    await user.type(within(screen.getByRole("group", { name: "Deduction 1" })).getByLabelText("Amount"), "500");
    await user.click(screen.getByRole("button", { name: /Download PDF/ }));
    expect(await screen.findByText(/more than earnings/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next employee" }));
    expect(screen.getByLabelText("Business name")).toHaveValue("Acme");
    expect(screen.getByLabelText("Full name")).toHaveValue("");
    expect(within(screen.getByRole("group", { name: "Earning 1" })).getByLabelText("What it's for")).toHaveValue(
      "Basic salary",
    );
  });
});

describe("payment reminder generator", () => {
  it("writes a reminder that follows the due date, tone and channel", async () => {
    const user = userEvent.setup();
    renderPage(<PaymentReminderGenerator />);

    expect(screen.getByText(/An example reminder/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Customer's name"), "Ada");
    await user.type(screen.getByLabelText("Amount owed"), "50,000");
    await user.type(screen.getByLabelText("Due date"), addDaysISO(todayISO(), -3));

    const message = () => within(screen.getByRole("article", { name: "Your message" }));
    expect(message().getByText("Overdue by 3 days")).toBeInTheDocument();
    expect(message().getByText(/^Hi Ada,/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Firm" }));
    expect(message().getByText(/^Hello Ada,/)).toBeInTheDocument();

    await user.click(screen.getByLabelText("This is my last reminder"));
    expect(message().getByText(/Final reminder, 3 days overdue/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Email" }));
    expect(message().getByText("Final reminder: invoice for ₦50,000.00, 3 days overdue")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Open in email app/ })).toBeInTheDocument();
  });
});

describe("UTM link builder", () => {
  it("builds the link as you type and says what's still needed", async () => {
    const user = userEvent.setup();
    renderPage(<UtmBuilder />);

    await user.type(screen.getByLabelText("Source"), "instagram");
    expect(screen.getByText(/Start with the page address/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Page address"), "shop.com/menu");
    const panel = () => within(screen.getByRole("article", { name: "Your tracking link" }));
    expect(panel().getByText("Your link so far")).toBeInTheDocument();
    expect(panel().getByText("https://shop.com/menu?utm_source=instagram")).toBeInTheDocument();
    expect(panel().getByText(/Add a medium and a campaign name to finish the link/)).toBeInTheDocument();
    expect(panel().queryByRole("img", { name: "QR code of your tracking link" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Copy link/ }));
    expect(await screen.findByText(/fixing before your link is ready/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Medium"), "social");
    await user.type(screen.getByLabelText("Campaign name"), "launch");
    expect(panel().getByText("Your tracking link")).toBeInTheDocument();
    expect(panel().getByRole("img", { name: "QR code of your tracking link" })).toBeInTheDocument();
  });

  it("explains an address it can't use", async () => {
    const user = userEvent.setup();
    renderPage(<UtmBuilder />);
    await user.type(screen.getByLabelText("Page address"), "my shop");
    expect(screen.getByText(/doesn't look like a web address yet/)).toBeInTheDocument();
  });

  it("keeps the page's own parameters and copies the tracking link", async () => {
    const user = userEvent.setup();
    renderPage(<UtmBuilder />);

    await user.type(screen.getByLabelText("Page address"), "shop.com/menu?ref=ig");
    await user.type(screen.getByLabelText("Source"), "whatsapp");
    await user.type(screen.getByLabelText("Medium"), "social");
    await user.type(screen.getByLabelText("Campaign name"), "Black Friday");

    const link = "https://shop.com/menu?ref=ig&utm_source=whatsapp&utm_medium=social&utm_campaign=Black%20Friday";
    const panel = within(screen.getByRole("article", { name: "Your tracking link" }));
    expect(panel.getByText(link)).toBeInTheDocument();
    expect(panel.getByText(/capitals and spaces/)).toBeInTheDocument();
    expect(panel.getByRole("img", { name: "QR code of your tracking link" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Copy link/ }));
    expect(await screen.findByText("Link copied.")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(link);
  });
});

describe("freelance rate calculator", () => {
  it("shows the rates and how they were worked out", async () => {
    const user = userEvent.setup();
    renderPage(<FreelanceRateCalculator />);

    await user.type(screen.getByLabelText("Income to take home"), "600,000");
    await user.type(screen.getByLabelText(/Business costs/), "100,000");
    await user.type(screen.getByLabelText(/Buffer/), "10");

    const panel = within(screen.getByRole("article", { name: "Your results" }));
    // 770,000 ÷ 96 billable hours, rounded up.
    expect(panel.getAllByText(/₦8,020\.84/).length).toBeGreaterThan(0);
    expect(panel.getByText("Plus a 10% buffer")).toBeInTheDocument();
    expect(panel.queryByText("Project rate")).not.toBeInTheDocument();
    expect(panel.getByText(/Why not divide by every working hour/)).toBeInTheDocument();
  });
});

describe("number fields", () => {
  it("group thousands as you type, in every tool", async () => {
    const user = userEvent.setup();
    renderPage(<InvoiceGenerator />);
    await user.type(screen.getByLabelText("Unit price"), "250000");
    expect(screen.getByLabelText("Unit price")).toHaveValue("250,000");
    await user.clear(screen.getByLabelText("Unit price"));
    await user.type(screen.getByLabelText("Unit price"), "1234567.5");
    expect(screen.getByLabelText("Unit price")).toHaveValue("1,234,567.5");
  });

  it("still add up correctly once formatted", async () => {
    const user = userEvent.setup();
    renderPage(<VatCalculator />);
    await user.type(screen.getByLabelText("Price before VAT"), "20000");
    expect(screen.getByLabelText("Price before VAT")).toHaveValue("20,000");
    expect(results().getAllByText("₦21,500.00").length).toBeGreaterThan(0);
  });

  it("leave phone numbers alone", async () => {
    const user = userEvent.setup();
    renderPage(<PaymentReminderGenerator />);
    await user.type(screen.getByLabelText(/Their WhatsApp number/), "08030000000");
    expect(screen.getByLabelText(/Their WhatsApp number/)).toHaveValue("08030000000");
  });
});

/** A real 1×1 PNG, standing in for an uploaded logo. */
const LOGO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

describe("printout branding", () => {
  it("shows Duowork's mark until a logo is added, then the visitor's", () => {
    const { unmount } = renderPage(<ProfitMarginCalculator />);
    const panel = within(screen.getByRole("article", { name: "Your results" }));
    expect(panel.getByRole("img", { name: "Duowork" })).toBeInTheDocument();
    expect(screen.getByText(/Brand the printout/)).toHaveTextContent("(optional)");
    unmount();

    window.sessionStorage.setItem("duowork-tools:brand:v1", JSON.stringify(LOGO));
    renderPage(<ProfitMarginCalculator />);
    const branded = within(screen.getByRole("article", { name: "Your results" }));
    expect(branded.queryByRole("img", { name: "Duowork" })).not.toBeInTheDocument();
    expect(branded.getByRole("img", { name: "Your logo" })).toHaveAttribute("src", LOGO);
  });

  it("carries across tools, and can be removed", async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem("duowork-tools:brand:v1", JSON.stringify(LOGO));
    renderPage(<ReceiptGenerator />);
    expect(within(preview()).getByRole("img", { name: "Your logo" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove brand the printout" }));
    expect(within(preview()).getByRole("img", { name: "Duowork" })).toBeInTheDocument();
    expect(window.sessionStorage.getItem("duowork-tools:brand:v1")).toBe("null");
  });

  it("offers the business logo already on the invoice", async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(
      "duowork-tools:invoice:v1",
      JSON.stringify({ ...JSON.parse(JSON.stringify(createDraft("invoice"))), logo: LOGO }),
    );
    renderPage(<InvoiceGenerator />);
    await user.click(screen.getByRole("button", { name: "Use the logo above" }));
    expect(within(preview()).queryByRole("img", { name: "Duowork" })).not.toBeInTheDocument();
    expect(within(preview()).getByRole("img", { name: "Your logo" })).toBeInTheDocument();
  });
});

describe("tools directory", () => {
  it("links only to tools that exist", () => {
    renderPage(<ToolsHome />);
    for (const tool of TOOLS) {
      const links = screen.queryAllByRole("link", { name: new RegExp(tool.name) });
      if (tool.live) expect(links.length).toBeGreaterThan(0);
      else expect(links).toHaveLength(0);
    }
  });

  it("filters as you type, and helps when nothing matches", async () => {
    const user = userEvent.setup();
    renderPage(<ToolsHome />);
    const search = screen.getByRole("searchbox");

    await user.type(search, "proof of payment");
    expect(screen.getByRole("link", { name: /Receipt Generator/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Invoice Generator/ })).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "spaceship");
    expect(screen.getByText("Nothing matches that yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Tell us about it/ })).toBeInTheDocument();
  });
});

describe("page metadata", () => {
  it("sets the tool's title, and the site's on leaving even after a direct visit", () => {
    // A direct visit starts with the tool's title already in the document.
    document.title = "Free Invoice Generator | Duowork Tools";
    const { unmount } = renderPage(<InvoiceGenerator />);
    expect(document.title).toBe("Free Invoice Generator | Duowork Tools");
    unmount();
    expect(document.title).toBe(SITE_META.title);
  });
});

describe("tools data", () => {
  it("has ten unique tools, each with complete copy", () => {
    expect(new Set(TOOLS.map((tool) => tool.slug)).size).toBe(10);
    for (const tool of TOOLS) {
      expect(tool.headline && tool.intro && tool.metaDescription).toBeTruthy();
      expect(tool.cta.to).toMatch(/^\/#(services|contact)$/);
      for (const other of relatedTools(tool)) expect(other.live).toBe(true);
    }
  });

  it("searches keywords as well as names", () => {
    expect(searchTools("estimate").map((tool) => tool.slug)).toEqual(["quotation-generator"]);
    expect(searchTools("").length).toBe(10);
  });
});
