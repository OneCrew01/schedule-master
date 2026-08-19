import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gridFor, dotsFor, dayItems, rockStats } from '../lib/months.js';

test('Aug 2026 grid: 6 rows, starts Mon Jul 27, today cell present', () => {
  const g = gridFor('2026-08');
  assert.equal(g.length, 42);
  assert.deepEqual(g[0], { iso: '2026-07-27', day: 27, inMonth: false });
  assert.deepEqual(g[5], { iso: '2026-08-01', day: 1, inMonth: true });
  assert.deepEqual(g[g.length - 1], { iso: '2026-09-06', day: 6, inMonth: false });
  assert.ok(g.some(c => c.iso === '2026-08-18' && c.inMonth));
});

test('Jun 2026 grid: exactly 5 rows (Mon Jun 1 .. Sun Jul 5)', () => {
  const g = gridFor('2026-06');
  assert.equal(g.length, 35);
  assert.deepEqual(g[0], { iso: '2026-06-01', day: 1, inMonth: true });
});

test('dots merge key dates and events per day', () => {
  const dates = [{ id: 'd1', date: '2026-08-21', title: 'Annual inspection due N53Q', notes: '', push: true }];
  const events = [
    { id: 'e1', title: 'Dentist', start: '2026-08-22T14:00', end: '2026-08-22T15:00', all_day: false, calendar: 'James' },
    { id: 'e2', title: 'BBQ', start: '2026-08-21T17:00', end: '2026-08-21T19:00', all_day: false, calendar: 'Family' },
  ];
  const m = dotsFor(dates, events);
  assert.deepEqual(m.get('2026-08-21'), { key: true, cal: true });
  assert.deepEqual(m.get('2026-08-22'), { key: false, cal: true });
  assert.equal(m.get('2026-08-23'), undefined);
});

test('dayItems: key dates first, then events; empty day -> []', () => {
  const dates = [{ id: 'd1', date: '2026-08-21', title: 'Inspection', notes: '', push: true }];
  const events = [{ id: 'e1', title: 'BBQ', start: '2026-08-21T17:00', end: '', all_day: false, calendar: 'Family' }];
  assert.deepEqual(dayItems('2026-08-21', dates, events), [
    { type: 'date', id: 'd1', title: 'Inspection' },
    { type: 'event', id: 'e1', title: 'BBQ' },
  ]);
  assert.deepEqual(dayItems('2026-08-01', dates, events), []);
});

test('rockStats counts done via done_at', () => {
  assert.deepEqual(rockStats([
    { id: 'r1', done_at: '2026-08-10' }, { id: 'r2', done_at: '' }, { id: 'r3', done_at: '' },
  ]), { done: 1, total: 3 });
});
