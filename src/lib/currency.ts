/**
 * Price levels in the user's own currency (owner, 1 Dec 2026: "£ for UK users, $ for US users"). Restaurants store a
 * level, 1 (cheap) to 4 (very dear), and this draws it as £ / $ / € … from the phone's region. Unknown regions get £
 * (COVA is British). Pure, so tests/currency.test.mjs checks it.
 */

const EURO = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MC MT NL PT SI SK SM VA AD ME XK'.split(' ');
const DOLLAR = 'US CA AU NZ SG HK'.split(' ');
const YEN = ['JP', 'CN'];

/** The currency symbol for a locale like "en-GB" or "fr-FR" (its region decides). */
export function currencySymbolFor(locale: string | null | undefined): string {
  const region = (locale ?? '').split(/[-_]/).slice(1).find((part) => /^[A-Z]{2}$/i.test(part))?.toUpperCase();
  if (!region) return '£';
  if (region === 'GB' || region === 'GG' || region === 'JE' || region === 'IM' || region === 'GI') return '£';
  if (DOLLAR.includes(region)) return '$';
  if (EURO.includes(region)) return '€';
  if (YEN.includes(region)) return '¥';
  if (region === 'IN') return '₹';
  return '£';
}

let cached: string | null = null;
/** This phone's currency symbol (from its region setting). */
export function currencySymbol(): string {
  if (cached) return cached;
  let locale: string | null = null;
  try {
    locale = Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    // no Intl: fall back to £
  }
  cached = currencySymbolFor(locale);
  return cached;
}

/** A price level drawn in symbols: 2 → "££" (or "$$"). Null when there's no level. */
export function priceLevelText(level: number | null | undefined, symbol = currencySymbol()): string | null {
  if (!level || level < 1) return null;
  return symbol.repeat(Math.min(4, Math.round(level)));
}

/** In words, for screen readers: 1 → "inexpensive". */
export const PRICE_WORDS = ['', 'inexpensive', 'moderately priced', 'expensive', 'very expensive'] as const;
