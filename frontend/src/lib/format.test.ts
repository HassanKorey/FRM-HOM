import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  formatDate,
  formatNaira,
  formatPhone,
  formatQuantity,
  normalizeNigerianPhone,
  toLocalPhone,
  todayIso,
} from './format';

describe('formatNaira', () => {
  it('formats whole Naira with a thousands separator', () => {
    expect(formatNaira(25000)).toBe('₦25,000');
    expect(formatNaira(1)).toBe('₦1');
    expect(formatNaira(1234567)).toBe('₦1,234,567');
  });
  it('rounds and handles edge cases', () => {
    expect(formatNaira(0)).toBe('₦0');
    expect(formatNaira(99.6)).toBe('₦100');
    expect(formatNaira(Number.NaN)).toBe('₦0');
    expect(formatNaira(-500)).toBe('-₦500');
  });
});

describe('formatQuantity', () => {
  it('pluralises countable units', () => {
    expect(formatQuantity(1, 'basket')).toBe('1 basket');
    expect(formatQuantity(40, 'basket')).toBe('40 baskets');
    expect(formatQuantity(3, 'bunch')).toBe('3 bunches');
  });
  it('does not pluralise kg or litre', () => {
    expect(formatQuantity(250, 'kg')).toBe('250 kg');
    expect(formatQuantity(2, 'litre')).toBe('2 litre');
  });
});

describe('formatDate', () => {
  it('formats date-only and timestamps in UTC', () => {
    expect(formatDate('2027-01-20')).toBe('20 Jan 2027');
    expect(formatDate('2027-01-12T09:30:00Z')).toBe('12 Jan 2027');
  });
  it('returns an empty string for missing or invalid input', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate('not-a-date')).toBe('');
  });
});

describe('todayIso', () => {
  it('uses the local calendar date', () => {
    expect(todayIso(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });
});

describe('normalizeNigerianPhone', () => {
  it.each([
    ['08031234567', '+2348031234567'],
    ['0803 123 4567', '+2348031234567'],
    ['0803-123-4567', '+2348031234567'],
    ['+2348031234567', '+2348031234567'],
    ['+234 803 123 4567', '+2348031234567'],
    ['2348031234567', '+2348031234567'],
    ['8031234567', '+2348031234567'],
    ['07061234567', '+2347061234567'],
    ['09121234567', '+2349121234567'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizeNigerianPhone(input)).toBe(expected);
  });

  it.each(['', '123', '0803123456', '080312345678', '+14155552671', '06031234567', '08231234567', 'abc'])(
    'rejects %s',
    (input) => {
      expect(normalizeNigerianPhone(input)).toBeNull();
    },
  );
});

describe('phone display helpers', () => {
  it('formats E.164 for display', () => {
    expect(formatPhone('+2348031234567')).toBe('+234 803 123 4567');
    expect(formatPhone('+14155552671')).toBe('+14155552671');
  });
  it('converts back to local format', () => {
    expect(toLocalPhone('+2348031234567')).toBe('08031234567');
  });
});

describe('formatBytes', () => {
  it('uses readable units', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
