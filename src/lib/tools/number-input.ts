/**
 * Thousands separators added as someone types: "2000" becomes "2,000". Works on
 * the text and the caret together, so the cursor stays beside the digit the
 * person was editing rather than jumping to the end. Pure, so it's tested alone.
 */

export type NumberInputState = { value: string; caret: number };

const isDigit = (character: string) => character >= "0" && character <= "9";

/** Digits and the first decimal point: the characters that carry meaning. */
function significant(text: string): string {
  let kept = "";
  for (const character of text) {
    if (isDigit(character) || (character === "." && !kept.includes("."))) kept += character;
  }
  return kept;
}

/**
 * @param raw       what the input holds after the keystroke
 * @param caret     where the cursor is in `raw`
 * @param previous  what the input held before, to recognise a deleted comma
 * @param inputType the InputEvent's inputType, if known
 */
export function formatNumberInput(
  raw: string,
  caret: number,
  previous = "",
  inputType = "",
): NumberInputState {
  let text = raw;
  let cursor = caret;

  // Deleting a comma would change nothing, as it's put straight back. Take the
  // digit beside it instead, which is what the person meant.
  if (previous && significant(text) === significant(previous) && text.length < previous.length) {
    if (inputType === "deleteContentBackward" && cursor > 0) {
      text = text.slice(0, cursor - 1) + text.slice(cursor);
      cursor -= 1;
    } else if (inputType === "deleteContentForward") {
      text = text.slice(0, cursor) + text.slice(cursor + 1);
    }
  }

  let before = significant(text.slice(0, cursor)).length;
  const cleaned = significant(text);
  const point = cleaned.indexOf(".");
  const whole = point === -1 ? cleaned : cleaned.slice(0, point);
  const fraction = point === -1 ? "" : cleaned.slice(point);

  // "007" is 7, but "0" and "0.5" keep their zero.
  const trimmed = whole.replace(/^0+(?=\d)/, "");
  before = Math.max(0, before - Math.min(whole.length - trimmed.length, before));

  const value = trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + fraction;

  // Put the caret after the same number of meaningful characters as before.
  let position = 0;
  let counted = 0;
  while (position < value.length && counted < before) {
    if (value[position] !== ",") counted += 1;
    position += 1;
  }

  return { value, caret: position };
}
