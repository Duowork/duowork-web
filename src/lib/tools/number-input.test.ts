import { describe, expect, it } from "vitest";
import { formatNumberInput } from "./number-input";
import { parseAmount } from "./money";

/** Types `text` one character at a time at the end, as a person would. */
function typeIn(text: string) {
  let state = { value: "", caret: 0 };
  for (const character of text) {
    const raw = state.value.slice(0, state.caret) + character + state.value.slice(state.caret);
    state = formatNumberInput(raw, state.caret + 1, state.value, "insertText");
  }
  return state;
}

describe("formatNumberInput", () => {
  it("groups thousands as you type", () => {
    expect(typeIn("2000").value).toBe("2,000");
    expect(typeIn("1234567").value).toBe("1,234,567");
    expect(typeIn("1234567.89").value).toBe("1,234,567.89");
    expect(typeIn("999").value).toBe("999");
  });

  it("keeps the cursor at the end while typing", () => {
    const state = typeIn("1234567");
    expect(state.caret).toBe(state.value.length);
  });

  it("leaves decimals as typed, including a trailing point and zeros", () => {
    expect(typeIn("7.").value).toBe("7.");
    expect(typeIn("7.50").value).toBe("7.50");
    expect(typeIn("0.5").value).toBe("0.5");
    expect(typeIn(".5").value).toBe(".5");
    expect(typeIn("12345.6789").value).toBe("12,345.6789");
  });

  it("drops anything that isn't part of a number", () => {
    expect(formatNumberInput("₦ 25 000abc", 11).value).toBe("25,000");
    expect(formatNumberInput("-5", 2).value).toBe("5");
    expect(formatNumberInput("1.2.3", 5).value).toBe("1.23");
    expect(formatNumberInput("007", 3).value).toBe("7");
    expect(formatNumberInput("0", 1).value).toBe("0");
  });

  it("reformats a pasted number", () => {
    expect(formatNumberInput("1,23,4567", 9).value).toBe("1,234,567");
    expect(formatNumberInput("25000.00", 8)).toEqual({ value: "25,000.00", caret: 9 });
  });

  it("keeps the cursor beside the digit being edited mid-number", () => {
    // "1,000" with a 5 typed after the 1: "15,000" becomes "15,000", cursor after 5.
    expect(formatNumberInput("15,000", 2, "1,000", "insertText")).toEqual({ value: "15,000", caret: 2 });
    // "10,000" with a 5 typed after the comma: "10,5000" becomes "105,000".
    expect(formatNumberInput("10,5000", 4, "10,000", "insertText")).toEqual({ value: "105,000", caret: 3 });
    // Deleting the 2 from "12,345": "1,345" becomes "1,345", cursor after the 1.
    expect(formatNumberInput("1,345", 1, "12,345", "deleteContentBackward")).toEqual({
      value: "1,345",
      caret: 1,
    });
  });

  it("deletes the digit beside a comma instead of the comma alone", () => {
    // Backspace just after the comma in "1,000" takes the 1, leaving 0.
    expect(formatNumberInput("1000", 1, "1,000", "deleteContentBackward")).toEqual({ value: "0", caret: 0 });
    // Backspace after the comma in "12,000" takes the 2.
    expect(formatNumberInput("12000", 2, "12,000", "deleteContentBackward")).toEqual({ value: "1,000", caret: 1 });
    // Delete just before the comma in "12,000" takes the first 0; the cursor
    // stays after the 2, which is now "1,2|00".
    expect(formatNumberInput("12000", 2, "12,000", "deleteContentForward")).toEqual({ value: "1,200", caret: 3 });
  });

  it("always produces something the money parser reads back exactly", () => {
    for (const typed of ["2000", "1234567.89", "0.5", "999999999999.99"]) {
      expect(parseAmount(typeIn(typed).value)).toBe(parseAmount(typed));
    }
  });
});
