const EXCHANGE_RATES: Record<string, number> = {
  USD: 83,
  '$': 83,
  EUR: 90,
  '€': 90,
  GBP: 105,
  '£': 105,
  AED: 23,
  JPY: 0.56,
  '¥': 0.56,
  INR: 1,
  '₹': 1,
};

function parseLocalizedNumber(value: string): number {
  if (!value || value === '') return 0;

  let str = String(value).trim();
  // Remove currency symbols and whitespace
  str = str.replace(/[₹$€£¥\s]/g, '');
  str = str.replace(/\b(USD|EUR|GBP|AED|JPY|INR)\b/gi, '').trim();

  const lastComma = str.lastIndexOf(',');
  const lastDot = str.lastIndexOf('.');

  if (lastComma > lastDot) {
    str = str.replace(/\./g, '');
    str = str.replace(',', '.');
  } else {
    str = str.replace(/,/g, '');
  }

  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Detects currency from a string value and converts to INR.
 * Also accepts an explicit currency code for when AI returns it separately.
 */
export function parseAndConvertToINR(
  value: string | number | undefined | null,
  detectedCurrency?: string
): number {
  if (value === undefined || value === null) return 0;

  const str = String(value).trim();
  if (!str) return 0;

  // Use explicit currency if provided
  let rate = 1;
  if (detectedCurrency) {
    const curr = detectedCurrency.trim().toUpperCase();
    rate = EXCHANGE_RATES[curr] || 1;
  } else {
    // Auto-detect from string
    for (const [key, r] of Object.entries(EXCHANGE_RATES)) {
      if (str.includes(key)) {
        rate = r;
        break;
      }
    }
  }

  const numericValue = parseLocalizedNumber(str);
  if (numericValue === 0) return 0;

  return Math.round(numericValue * rate * 100) / 100;
}
