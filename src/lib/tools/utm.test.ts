import { describe, expect, it } from "vitest";
import {
  buildUtmUrl,
  composeUtmUrl,
  createUtmDraft,
  isUtmPristine,
  SAMPLE_UTM,
  validateUtm,
  type UtmDraft,
} from "./utm";

const draftWith = (overrides: Partial<UtmDraft>): UtmDraft => ({
  ...createUtmDraft(),
  source: "instagram",
  medium: "social",
  campaign: "december_sale",
  ...overrides,
});

const TAGS = "utm_source=instagram&utm_medium=social&utm_campaign=december_sale";

describe("buildUtmUrl", () => {
  it("adds https and the tags to a bare address", () => {
    expect(buildUtmUrl(draftWith({ url: "shop.com/menu" }))!.url).toBe(
      `https://shop.com/menu?${TAGS}`,
    );
  });

  it("keeps existing parameters exactly as typed, and the fragment last", () => {
    expect(buildUtmUrl(draftWith({ url: "https://shop.com/p?ref=ig&q=a%20b+c#reviews" }))!.url).toBe(
      `https://shop.com/p?ref=ig&q=a%20b+c&${TAGS}#reviews`,
    );
  });

  it("replaces old utm tags rather than doubling them", () => {
    const result = buildUtmUrl(
      draftWith({ url: "https://shop.com/?utm_source=old&id=5&UTM_Medium=x&utm_id=7" }),
    )!;
    expect(result.url).toBe(`https://shop.com/?id=5&utm_id=7&${TAGS}`);
    expect(result.replaced).toEqual(["utm_source", "utm_medium"]);
  });

  it("encodes values and includes the optional ones only when given", () => {
    const result = buildUtmUrl(
      draftWith({ url: "shop.com", campaign: "Dec sale & more", content: "bio_link" }),
    )!;
    expect(result.url).toBe(
      "https://shop.com?utm_source=instagram&utm_medium=social&utm_campaign=Dec%20sale%20%26%20more&utm_content=bio_link",
    );
    expect(result.params.map((param) => param.key)).toEqual([
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
    ]);
    expect(result.inconsistent).toEqual(["campaign"]);
  });

  it("produces a link a browser reads back to the same values", () => {
    const result = buildUtmUrl(draftWith({ url: "shop.com/?a=1", campaign: "₦5,000 off/today?" }))!;
    const parsed = new URL(result.url);
    expect(parsed.searchParams.get("utm_campaign")).toBe("₦5,000 off/today?");
    expect(parsed.searchParams.get("a")).toBe("1");
  });
});

describe("composeUtmUrl", () => {
  it("builds the link as the fields are filled in, saying what's missing", () => {
    const blank = { ...createUtmDraft(), url: "shop.com/menu" };
    expect(composeUtmUrl(blank)).toMatchObject({
      url: "https://shop.com/menu",
      missing: ["source", "medium", "campaign"],
    });
    expect(composeUtmUrl({ ...blank, source: "instagram" })).toMatchObject({
      url: "https://shop.com/menu?utm_source=instagram",
      missing: ["medium", "campaign"],
    });
    expect(composeUtmUrl({ ...blank, source: "instagram", medium: "social", campaign: "launch" })!.missing).toEqual([]);
  });

  it("keeps a fragment and existing parameters even before any tags", () => {
    expect(composeUtmUrl({ ...createUtmDraft(), url: "shop.com/p?ref=ig#reviews" })!.url).toBe(
      "https://shop.com/p?ref=ig#reviews",
    );
  });

  it("needs a real page address to start", () => {
    expect(composeUtmUrl({ ...createUtmDraft(), source: "instagram" })).toBeNull();
    expect(composeUtmUrl({ ...createUtmDraft(), url: "not a link" })).toBeNull();
  });

  it("is only finished, for copying and sharing, once every required tag is in", () => {
    expect(buildUtmUrl({ ...createUtmDraft(), url: "shop.com", source: "instagram" })).toBeNull();
  });
});

describe("validateUtm", () => {
  it("requires a real link and the three main tags", () => {
    expect(validateUtm(draftWith({ url: "shop.com" }))).toEqual({});
    expect(Object.keys(validateUtm(createUtmDraft())).sort()).toEqual([
      "campaign",
      "medium",
      "source",
      "url",
    ]);
    expect(buildUtmUrl(draftWith({ url: "not a link" }))).toBeNull();
  });

  it("knows the sample and an empty form apart", () => {
    expect(isUtmPristine(createUtmDraft())).toBe(true);
    expect(isUtmPristine(SAMPLE_UTM)).toBe(false);
  });
});
