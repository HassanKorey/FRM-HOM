import type { Unit } from '@/types/api';

const nairaFormatter = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

/** 25000 → "₦25,000". Prices are whole Naira. */
export function formatNaira(amount: number): string {
  if (!Number.isFinite(amount)) return '₦0';
  const sign = amount < 0 ? '-' : '';
  return `${sign}₦${nairaFormatter.format(Math.round(Math.abs(amount)))}`;
}

/** 25000, "basket" → "₦25,000 per basket". */
export function formatPricePerUnit(amount: number, unit: Unit | string): string {
  return `${formatNaira(amount)} per ${unit}`;
}

/** 40, "basket" → "40 baskets". */
export function formatQuantity(qty: number, unit: Unit | string): string {
  if (unit === 'kg' || unit === 'litre') return `${formatCount(qty)} ${unit}`;
  return `${formatCount(qty)} ${qty === 1 ? unit : pluralUnit(unit)}`;
}

function pluralUnit(unit: string): string {
  if (unit === 'bunch') return 'bunches';
  return `${unit}s`;
}

export function formatCount(n: number): string {
  return nairaFormatter.format(n);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * "2027-01-20" or "2027-01-20T09:30:00Z" → "20 Jan 2027".
 * Formatted manually (UTC) so server and client render the same text.
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Today's date as YYYY-MM-DD in the user's local time (for date inputs). */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalize a Nigerian mobile number to E.164.
 * Accepts "0803 123 4567", "08031234567", "+234 803 123 4567", "2348031234567", "8031234567".
 * Returns null when the input is not a valid Nigerian mobile number.
 */
export function normalizeNigerianPhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, '');
  let national: string | null = null;
  if (/^\+234\d{10}$/.test(digits)) national = digits.slice(4);
  else if (/^234\d{10}$/.test(digits)) national = digits.slice(3);
  else if (/^0\d{10}$/.test(digits)) national = digits.slice(1);
  else if (/^\d{10}$/.test(digits)) national = digits;
  if (!national || !/^[789][01]\d{8}$/.test(national)) return null;
  return `+234${national}`;
}

/** "+2348031234567" → "+234 803 123 4567". */
export function formatPhone(e164: string): string {
  const m = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return m ? `+234 ${m[1]} ${m[2]} ${m[3]}` : e164;
}

/** "+2348031234567" → "08031234567", for pre-filling local inputs. */
export function toLocalPhone(e164: string): string {
  return e164.startsWith('+234') ? `0${e164.slice(4)}` : e164;
}

/** Bytes → "1.2 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
