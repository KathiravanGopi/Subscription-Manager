'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeCycle,
  nextRenewal,
  advancePastDate,
  monthlyEquivalent,
  daysUntil,
} = require('../utils/subscriptionMath');

const iso = (d) => d.toISOString().slice(0, 10);

test('normalizeCycle is case-insensitive and rejects unknowns', () => {
  assert.equal(normalizeCycle('monthly'), 'Monthly');
  assert.equal(normalizeCycle(' QUARTERLY '), 'Quarterly');
  assert.equal(normalizeCycle('daily'), null);
  assert.equal(normalizeCycle(undefined), null);
});

test('nextRenewal advances each cycle', () => {
  assert.equal(iso(nextRenewal('2026-01-15T00:00:00Z', 'Weekly')), '2026-01-22');
  assert.equal(iso(nextRenewal('2026-01-15T00:00:00Z', 'Monthly')), '2026-02-15');
  assert.equal(iso(nextRenewal('2026-01-15T00:00:00Z', 'Quarterly')), '2026-04-15');
  assert.equal(iso(nextRenewal('2026-01-15T00:00:00Z', 'Yearly')), '2027-01-15');
  assert.equal(iso(nextRenewal('2026-01-15T00:00:00Z', 'Custom', 10)), '2026-01-25');
  assert.equal(iso(nextRenewal('2026-01-15T00:00:00Z', 'Custom', { cycleDays: 45 })), '2026-03-01');
});

test('nextRenewal clamps month-end and handles leap years', () => {
  assert.equal(iso(nextRenewal('2026-01-31T00:00:00Z', 'Monthly')), '2026-02-28');
  assert.equal(iso(nextRenewal('2024-01-31T00:00:00Z', 'Monthly')), '2024-02-29');
  assert.equal(iso(nextRenewal('2024-02-29T00:00:00Z', 'Yearly')), '2025-02-28');
});

test('nextRenewal returns null for invalid input', () => {
  assert.equal(nextRenewal('not-a-date', 'Monthly'), null);
  assert.equal(nextRenewal('2026-01-15T00:00:00Z', 'Daily'), null);
  assert.equal(nextRenewal('2026-01-15T00:00:00Z', 'Custom'), null);
  assert.equal(nextRenewal('2026-01-15T00:00:00Z', 'Custom', 0), null);
  assert.equal(nextRenewal(null, 'Monthly'), null);
});

test('advancePastDate rolls a past date forward to today or later', () => {
  const ref = new Date('2026-06-10T12:00:00Z');
  assert.equal(iso(advancePastDate('2026-01-15T00:00:00Z', 'Monthly', ref)), '2026-06-15');
  assert.equal(iso(advancePastDate('2025-06-01T00:00:00Z', 'Weekly', ref)), '2026-06-14');
  assert.equal(iso(advancePastDate('2024-03-01T00:00:00Z', 'Yearly', ref)), '2027-03-01');
  assert.equal(iso(advancePastDate('2026-06-01T00:00:00Z', 'Custom', ref, 10)), '2026-06-11');
});

test('advancePastDate leaves today/future dates untouched', () => {
  const ref = new Date('2026-06-10T23:59:00Z');
  // Due earlier today (midnight) must not roll to next month.
  assert.equal(iso(advancePastDate('2026-06-10T00:00:00Z', 'Monthly', ref)), '2026-06-10');
  assert.equal(iso(advancePastDate('2026-07-01T00:00:00Z', 'Monthly', ref)), '2026-07-01');
  assert.equal(advancePastDate('bad', 'Monthly', ref), null);
});

test('monthlyEquivalent normalises every cycle', () => {
  assert.equal(monthlyEquivalent(120, 'Monthly'), 120);
  assert.equal(monthlyEquivalent(1200, 'Yearly'), 100);
  assert.equal(monthlyEquivalent(300, 'Quarterly'), 100);
  assert.ok(Math.abs(monthlyEquivalent(100, 'Weekly') - 433.3333) < 0.001);
  assert.ok(Math.abs(monthlyEquivalent(304.375, 'Custom', 30.4375) - 304.375) < 0.001);
  assert.equal(monthlyEquivalent(-5, 'Monthly'), 0);
  assert.equal(monthlyEquivalent('x', 'Monthly'), 0);
  assert.equal(monthlyEquivalent(100, 'Custom'), 0);
});

test('daysUntil counts whole calendar days', () => {
  const ref = new Date('2026-06-10T23:00:00Z');
  assert.equal(daysUntil('2026-06-10T00:00:00Z', ref), 0);
  assert.equal(daysUntil('2026-06-13T00:00:00Z', ref), 3);
  assert.equal(daysUntil('2026-06-01T00:00:00Z', ref), -9);
  assert.equal(daysUntil('nope', ref), null);
});
