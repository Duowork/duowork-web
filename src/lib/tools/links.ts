/** Web addresses and phone numbers, shared by the tools that build links. */

/** Adds https:// when there's no scheme. Null if it can't be a web address. */
export function normaliseUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!url.hostname.includes(".") || url.hostname.endsWith(".")) return null;
    return withScheme;
  } catch {
    return null;
  }
}

/**
 * International digits for WhatsApp. A local Nigerian number (11 digits from 0)
 * becomes +234; anything else must already carry its country code.
 */
export function whatsappDigits(value: string): string | null {
  const digits = value.replace(/[^\d]/g, "");
  const international = /^0\d{10}$/.test(digits) && !value.trim().startsWith("+")
    ? `234${digits.slice(1)}`
    : digits;
  return /^[1-9]\d{7,14}$/.test(international) ? international : null;
}

/** Keeps a leading + and the digits, which every phone dialler accepts. */
export function dialNumber(value: string): string | null {
  const trimmed = value.trim();
  const digits = trimmed.replace(/[^\d]/g, "");
  if (digits.length < 3 || digits.length > 15) return null;
  return `${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}
