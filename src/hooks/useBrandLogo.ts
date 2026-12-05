import { useDraft } from "./useDraft";

/**
 * The visitor's own logo for the bottom-right corner of every printout, or null
 * for Duowork's mark. Kept in the tab's session storage under one key, so it's
 * set once and carries across tools. Read it once per page and pass it down:
 * two hooks on one page wouldn't see each other's changes.
 */
export function useBrandLogo() {
  return useDraft<string | null>("duowork-tools:brand:v1", () => null);
}
