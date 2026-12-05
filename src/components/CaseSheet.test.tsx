import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CASES } from "../data/cases";
import CaseSheet from "./CaseSheet";

describe("case sheet", () => {
  beforeAll(() => {
    // jsdom has no matchMedia; the sheet asks it which close button to focus.
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
  });

  it("gives every project a secure link", () => {
    for (const study of CASES) {
      expect(study.link?.href).toMatch(/^https:\/\//);
      expect(study.link?.label).toBeTruthy();
    }
  });

  it("links to the project in a new tab, safely", () => {
    const study = CASES.find((entry) => entry.id === "xtrackr")!;
    render(<CaseSheet study={study} onClose={() => {}} />);

    const link = screen.getByRole("link", { name: "Visit xtrackr.app (opens in a new tab)" });
    expect(link).toHaveAttribute("href", "https://www.xtrackr.app");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("still closes on Escape, after its exit animation", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<CaseSheet study={CASES[0]} onClose={onClose} />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(320));
    expect(onClose).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
