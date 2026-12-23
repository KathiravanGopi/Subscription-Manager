'use strict';

/**
 * Pure date / price math for subscriptions. No DB, no side effects.
 *
 * Cycles: 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly' | 'Custom'
 * (case-insensitive). 'Custom' needs a positive cycleDays.
 * All day comparisons are done on UTC calendar days so a subscription
 * due "today" is never treated as past just because of the time of day.
 */

const CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Yearly', 'Custom', 'One-time'];

function normalizeCycle(cycle) {
  if (typeof cycle !== 'string') return null;
  if (/^one[- ]?time$/i.test(cycle.trim())) return 'One-time';
  const found = CYCLES.find((c) => c.toLowerCase() === cycle.trim().toLowerCase());
  return found || null;
}

function resolveCycleDays(cycleDaysOrOptions) {
  if (cycleDaysOrOptions && typeof cycleDaysOrOptions === 'object') {
    return cycleDaysOrOptions.cycleDays;
  }
  return cycleDaysOrOptions;
}

function toValidDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Add whole months in UTC, clamping the day (Jan 31 + 1mo -> Feb 28/29). */
function addMonthsUTC(date, months) {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

/**
 * The renewal date one cycle after `date`.
 * Returns a new Date, or null for an invalid date / unknown cycle /
 * Custom without a positive cycleDays.
 */
function nextRenewal(date, cycle, cycleDaysOrOptions) {
  const start = toValidDate(date);
  const normalized = normalizeCycle(cycle);
  if (!start || !normalized) return null;

  switch (normalized) {
    case 'Weekly': {
      const d = new Date(start.getTime());
      d.setUTCDate(d.getUTCDate() + 7);
      return d;
    }
    case 'Monthly':
      return addMonthsUTC(start, 1);
    case 'Quarterly':
      return addMonthsUTC(start, 3);
    case 'Yearly':
      return addMonthsUTC(start, 12);
    case 'One-time':
      return null; // bills do not renew
    case 'Custom': {
      const days = Number(resolveCycleDays(cycleDaysOrOptions));
      if (!Number.isFinite(days) || days <= 0) return null;
      const d = new Date(start.getTime());
      d.setUTCDate(d.getUTCDate() + Math.round(days));
      return d;
    }
    default:
      return null;
  }
}

function utcDayStart(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Whole calendar days from `from` (default now) until `date`. Negative if past. */
function daysUntil(date, from) {
  const target = toValidDate(date);
  if (!target) return null;
  const reference = toValidDate(from) || new Date();
  return Math.round((utcDayStart(target) - utcDayStart(reference)) / 86400000);
}

/**
 * Roll a (possibly past) renewal date forward by whole cycles until it is
 * today or later. Returns the original date unchanged if it is already
 * today/future, or null if it cannot be advanced (invalid date/cycle).
 * Accepts (date, cycle, referenceDate, cycleDays) or
 * (date, cycle, { reference, cycleDays }).
 */
function advancePastDate(date, cycle, referenceOrOptions, cycleDaysArg) {
  let reference = new Date();
  let cycleDays = cycleDaysArg;
  if (referenceOrOptions && typeof referenceOrOptions === 'object' && !(referenceOrOptions instanceof Date)) {
    if (referenceOrOptions.reference) reference = toValidDate(referenceOrOptions.reference) || reference;
    if (referenceOrOptions.now) reference = toValidDate(referenceOrOptions.now) || reference;
    if (referenceOrOptions.cycleDays !== undefined) cycleDays = referenceOrOptions.cycleDays;
  } else if (referenceOrOptions !== undefined && referenceOrOptions !== null) {
    reference = toValidDate(referenceOrOptions) || reference;
  }

  let current = toValidDate(date);
  if (!current) return null;

  // Safety cap: ~100 years of weekly cycles.
  for (let i = 0; i < 6000 && daysUntil(current, reference) < 0; i += 1) {
    const next = nextRenewal(current, cycle, cycleDays);
    if (!next || next.getTime() <= current.getTime()) return current;
    current = next;
  }
  return current;
}

/** Price normalised to a per-month figure. Returns 0 for invalid input. */
function monthlyEquivalent(price, cycle, cycleDaysOrOptions) {
  const amount = Number(price);
  const normalized = normalizeCycle(cycle);
  if (!Number.isFinite(amount) || amount < 0 || !normalized) return 0;

  switch (normalized) {
    case 'Weekly':
      return (amount * 52) / 12;
    case 'Monthly':
      return amount;
    case 'Quarterly':
      return amount / 3;
    case 'Yearly':
      return amount / 12;
    case 'One-time':
      return 0; // one-off bill: not part of recurring monthly spend
    case 'Custom': {
      const days = Number(resolveCycleDays(cycleDaysOrOptions));
      if (!Number.isFinite(days) || days <= 0) return 0;
      return (amount * (365.25 / 12)) / days;
    }
    default:
      return 0;
  }
}

module.exports = {
  CYCLES,
  normalizeCycle,
  nextRenewal,
  advancePastDate,
  monthlyEquivalent,
  daysUntil,
};
