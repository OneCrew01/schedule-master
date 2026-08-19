import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween, monthKey, mkAdd, daysInMonth, firstOfMonth,
         weekdayMon, mondayOf, monthLabel, fmtDay } from '../lib/dates.js';

test('addDays crosses months and years', () => {
  assert.equal(addDays('2026-08-31', 1), '2026-09-01');
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(addDays('2026-08-18', 0), '2026-08-18');
});

test('daysBetween is signed b minus a', () => {
  assert.equal(daysBetween('2026-08-18', '2026-08-21'), 3);
  assert.equal(daysBetween('2026-08-21', '2026-08-18'), -3);
});

test('month keys', () => {
  assert.equal(monthKey('2026-08-18'), '2026-08');
  assert.equal(mkAdd('2026-08', 1), '2026-09');
  assert.equal(mkAdd('2026-01', -1), '2025-12');
  assert.equal(mkAdd('2026-12', 1), '2027-01');
  assert.equal(daysInMonth('2026-02'), 28);
  assert.equal(daysInMonth('2028-02'), 29);
  assert.equal(firstOfMonth('2026-08'), '2026-08-01');
});

test('Monday-start weekdays', () => {
  assert.equal(weekdayMon('2026-08-17'), 0); // Monday
  assert.equal(weekdayMon('2026-08-18'), 1); // Tuesday (today in fixtures)
  assert.equal(weekdayMon('2026-08-23'), 6); // Sunday
  assert.equal(mondayOf('2026-08-18'), '2026-08-17');
  assert.equal(mondayOf('2026-08-17'), '2026-08-17');
  assert.equal(mondayOf('2026-08-23'), '2026-08-17');
});

test('display formatting', () => {
  assert.equal(monthLabel('2026-08'), 'August 2026');
  assert.equal(fmtDay('2026-08-21'), 'FRI AUG 21');
});
