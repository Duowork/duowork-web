import { normaliseUrl } from "./links";

/**
 * The UTM link builder. The destination's own query string is kept exactly as
 * typed: re-serialising it (as URLSearchParams would) can change how a server
 * reads it, turning %20 into + for example. Only utm_ parameters are replaced.
 */

export type UtmField = "source" | "medium" | "campaign" | "term" | "content";

export type UtmDraft = { url: string } & Record<UtmField, string>;

export type UtmResult = {
  url: string;
  params: { key: string; value: string; field: UtmField }[];
  /** utm_ parameters already on the link that this replaced. */
  replaced: string[];
  /** Values with capitals or spaces, which analytics treat as different. */
  inconsistent: UtmField[];
  /** Required tags not filled in yet; the link isn't finished until it's empty. */
  missing: UtmField[];
};

export type UtmErrors = Record<string, string>;

export const UTM_FIELDS: UtmField[] = ["source", "medium", "campaign", "term", "content"];

export const REQUIRED_UTM: UtmField[] = ["source", "medium", "campaign"];

export const createUtmDraft = (): UtmDraft => ({
  url: "",
  source: "",
  medium: "",
  campaign: "",
  term: "",
  content: "",
});

export const SAMPLE_UTM: UtmDraft = {
  url: "https://www.duowork.tech/tools",
  source: "instagram",
  medium: "social",
  campaign: "december_sale",
  term: "",
  content: "bio_link",
};

const hasText = (value: string) => value.trim() !== "";

export const isUtmPristine = (draft: UtmDraft) =>
  !hasText(draft.url) && UTM_FIELDS.every((field) => !hasText(draft[field]));

export function validateUtm(draft: UtmDraft): UtmErrors {
  const errors: UtmErrors = {};
  if (!normaliseUrl(draft.url)) {
    errors.url = "Enter the page you're linking to, like yourbusiness.com/menu.";
  }
  for (const field of REQUIRED_UTM) {
    if (!hasText(draft[field])) {
      errors[field] = `Add a campaign ${field}. Every tracked link needs one.`;
    }
  }
  return errors;
}

const parameterName = (pair: string) => {
  const key = pair.split("=")[0];
  try {
    return decodeURIComponent(key.replace(/\+/g, " ")).toLowerCase();
  } catch {
    return key.toLowerCase();
  }
};

/**
 * The link so far. Needs only a valid page address and adds whatever tags are
 * filled in, so the preview grows as someone types; `missing` says what's left.
 */
export function composeUtmUrl(draft: UtmDraft): UtmResult | null {
  const base = normaliseUrl(draft.url);
  if (!base) return null;

  const hashAt = base.indexOf("#");
  const hash = hashAt === -1 ? "" : base.slice(hashAt);
  const beforeHash = hashAt === -1 ? base : base.slice(0, hashAt);
  const queryAt = beforeHash.indexOf("?");
  const path = queryAt === -1 ? beforeHash : beforeHash.slice(0, queryAt);
  const existing = queryAt === -1 ? [] : beforeHash.slice(queryAt + 1).split("&").filter(Boolean);

  const ours = new Set(UTM_FIELDS.map((field) => `utm_${field}`));
  const replaced = existing.map(parameterName).filter((name) => ours.has(name));
  const kept = existing.filter((pair) => !ours.has(parameterName(pair)));

  const params = UTM_FIELDS.filter((field) => hasText(draft[field])).map((field) => ({
    key: `utm_${field}`,
    value: draft[field].trim(),
    field,
  }));
  const added = params.map(({ key, value }) => `${key}=${encodeURIComponent(value)}`);

  const query = [...kept, ...added].join("&");

  return {
    url: `${path}${query ? `?${query}` : ""}${hash}`,
    params,
    replaced: [...new Set(replaced)],
    inconsistent: params
      .filter(({ value }) => /[A-Z\s]/.test(value))
      .map(({ field }) => field),
    missing: REQUIRED_UTM.filter((field) => !hasText(draft[field])),
  };
}

/** The finished link, or null until the address and every required tag are in. */
export function buildUtmUrl(draft: UtmDraft): UtmResult | null {
  if (Object.keys(validateUtm(draft)).length > 0) return null;
  return composeUtmUrl(draft);
}
