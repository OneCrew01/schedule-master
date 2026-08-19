import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkKey, checkSetOf, dayCounts, weekCounts, blockWeekKept, blockStreak } from '../lib/adherence.js';

const gym = { id: 'gym', title: 'Gym', days: 'MO,WE,FR', start_time: '06:00', end_time: '',
  area_id: 'a1', tracked: true, push: true, active: true, seq: 1 };
const dinner = { ...gym, id: 'din', days: 'MO,TU,WE,TH,FR,SA,SU', tracked: false, seq: 2 };
const C = (b, d) => ({ id: `c-${b}-${d}`, block_id: b, date: d, checked_at: d + 'T12:00' });

test('untracked blocks never enter counts', () => {
  const cs = checkSetOf([C('din', '2026-08-17')]);
  assert.deepEqual(dayCounts([gym, dinner], cs, '2026-08-17'), { kept: 0, planned: 1 });
});

test('day and week counts count up', () => {
  const cs = checkSetOf([C('gym', '2026-08-17'), C('gym', '2026-08-19')]);
  assert.deepEqual(dayCounts([gym], cs, '2026-08-17'), { kept: 1, planned: 1 });
  assert.deepEqual(weekCounts([gym], cs, '2026-08-17'), { kept: 2, planned: 3 });
});

test('zero tracked blocks -> planned 0 (caller hides the counter, never 0/0 shame)', () => {
  assert.deepEqual(weekCounts([dinner], new Set(), '2026-08-17'), { kept: 0, planned: 0 });
});

test('blockWeekKept: all instances checked / some missed / nothing planned', () => {
  const wk = '2026-08-10';
  const all = checkSetOf([C('gym', '2026-08-10'), C('gym', '2026-08-12'), C('gym', '2026-08-14')]);
  assert.equal(blockWeekKept(gym, all, wk), true);
  assert.equal(blockWeekKept(gym, checkSetOf([C('gym', '2026-08-10')]), wk), false);
  assert.equal(blockWeekKept({ ...gym, days: '' }, all, wk), null);
});

test('streak counts consecutive fully-kept settled weeks', () => {
  const checks = [
    // week of Aug 3: full. week of Aug 10: full. today = Tue Aug 18 (week unsettled).
    C('gym', '2026-08-03'), C('gym', '2026-08-05'), C('gym', '2026-08-07'),
    C('gym', '2026-08-10'), C('gym', '2026-08-12'), C('gym', '2026-08-14'),
  ];
  assert.equal(blockStreak(gym, checks, '2026-08-18'), 2);
});

test('the current week can only extend, never break', () => {
  const settled = [C('gym', '2026-08-10'), C('gym', '2026-08-12'), C('gym', '2026-08-14')];
  // Current week (Aug 17) has a miss so far -> streak stays 1.
  assert.equal(blockStreak(gym, [...settled, C('gym', '2026-08-19')], '2026-08-20'), 1);
  // Current week fully kept through Friday -> extends to 2 even before Sunday.
  const full = [C('gym', '2026-08-17'), C('gym', '2026-08-19'), C('gym', '2026-08-21')];
  assert.equal(blockStreak(gym, [...settled, ...full], '2026-08-22'), 2);
});

test('weeks before the first-ever check are neutral, a missed week after it breaks', () => {
  assert.equal(blockStreak(gym, [], '2026-08-18'), 0);
  // Only the week of Aug 3 kept; week of Aug 10 missed entirely -> streak 0.
  const old = [C('gym', '2026-08-03'), C('gym', '2026-08-05'), C('gym', '2026-08-07')];
  assert.equal(blockStreak(gym, old, '2026-08-18'), 0);
});
