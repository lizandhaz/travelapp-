/**
 * A top tip is at most 20 words (owner, 1 Dec 2026: "add a word limit to the top tip and include all the text"), so the
 * whole tip always fits on the back of the postcard. Pure; tests/tipLimit.test.mjs.
 */
export const TIP_WORDS = 20;

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** Keeps at most `max` words as you type: anything after the last allowed word is dropped (a space after it stays). */
export function limitWords(text: string, max = TIP_WORDS): string {
  const parts = text.match(/\S+\s*/g) ?? [];
  if (parts.length <= max) return text;
  return (text.match(/^\s*/)?.[0] ?? '') + parts.slice(0, max).join('').trimEnd();
}
