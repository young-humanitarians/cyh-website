/**
 * Count-up for stat values such as "5'000+" or "5 million": the number
 * counts from zero to its value while the text around it stays as typed.
 *
 * Values are free text typed by editors in Keystatic, so anything this does
 * not recognise as a whole number comes back as `null` and is shown as plain
 * text, without counting. Shared by StatsBlock.astro (at build time) and its
 * client script (in the browser), so both format numbers the same way.
 */

export interface CountUp {
  /** Text before the number. */
  before: string;
  /** The number to count to. */
  to: number;
  /** Thousands separator as typed ("'" in 5'000), or '' if there was none. */
  separator: string;
  /** Text after the number ("+", " million"). */
  after: string;
}

/*
 * The first number in the value: either plain digits, or digits grouped in
 * threes by one separator character (5'000, 72’000, 1,250). Anything else,
 * such as a decimal "1.5", does not match as a whole and is not counted.
 */
const NUMBER = /\d{1,3}(?:(['’,.  ])\d{3})(?:\1\d{3})*(?!\d)|\d+/;

export function parseCountUp(value: string): CountUp | null {
  const match = NUMBER.exec(value);
  if (!match) return null;

  const after = value.slice(match.index + match[0].length);
  // A decimal such as "1.5 million" would count up as "0.5 … 1.5"; leave it be.
  if (/^[.,]\d/.test(after)) return null;

  const to = Number(match[0].replace(/\D/g, ''));
  if (!Number.isSafeInteger(to)) return null;

  return {
    before: value.slice(0, match.index),
    to,
    separator: match[1] ?? '',
    after,
  };
}

/**
 * How late in the count every number takes its second-to-last step, as a
 * share of the duration. Above this, each number is still visibly changing
 * until close to the end, so they all read as landing together.
 */
export const LAST_STEP_AT = 0.85;

/**
 * The whole number shown at progress `t` (0 to 1) when counting to `to`.
 *
 * Rounds down, so a number only reaches its value at the very end. The
 * count eases out, but less for small numbers: with the same strong ease,
 * a 5 reached "5" about halfway through and then sat still while 72'000
 * was still counting, so the small figures looked as if they had finished
 * early. The exponent is chosen per number so its second-to-last step falls
 * at LAST_STEP_AT: 1 (a steady count) for single digits, rising to 3 for
 * thousands and up.
 */
export function countAt(t: number, to: number): number {
  if (t >= 1) return to;
  if (t <= 0) return 0;
  const ease = Math.min(3, Math.max(1, Math.log(to) / Math.log(1 / (1 - LAST_STEP_AT))));
  return Math.floor(to * (1 - Math.pow(1 - t, ease)));
}

/** `n` written with the value's own separator: formatCount(5000, "'") is "5'000". */
export function formatCount(n: number, separator: string): string {
  const digits = String(Math.round(n));
  return separator ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : digits;
}
