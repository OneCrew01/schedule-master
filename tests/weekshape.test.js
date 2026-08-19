import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDays, materialize, blocksOn } from '../lib/weekshape.js';

const B = (id, days, start, seq = 1, extra = {}) => ({
  id, title: id, days, start_time: start, end_time: '', area_id: 'a1',
  tracked: true, push: true, active: true, seq, ...extra,
});

test('parseDays maps tokens to Monday-indexed set', () => {
  assert.deepEqual([...parseDays('MO,WE,FR')].sort(), [0, 2, 4]);
  assert.deepEqual([...parseDays('SU')], [6]);
  assert.deepEqual([...parseDays('')], []);
});

test('materialize expands a fixture week correctly', () => {
  const blocks = [
    B('gym', 'MO,WE,FR', '06:00', 1),
    B('study', 'MO,TU,WE,TH,FR', '20:30', 2),
    B('off', 'MO', '09:00', 3, { active: false }),
  ];
  const got = materialize(blocks, '2026-08-17', '2026-08-19');
  assert.deepEqual(got, [
    { block_id: 'gym', date: '2026-08-17', start: '06:00', end: '' },
    { block_id: 'study', date: '2026-08-17', start: '20:30', end: '' },
    { block_id: 'study', date: '2026-08-18', start: '20:30', end: '' },
    { block_id: 'gym', date: '2026-08-19', start: '06:00', end: '' },
    { block_id: 'study', date: '2026-08-19', start: '20:30', end: '' },
  ]);
});

test('blocksOn returns a single day, seq breaks start-time ties', () => {
  const blocks = [B('b2', 'SA', '09:00', 2), B('b1', 'SA', '09:00', 1)];
  assert.deepEqual(blocksOn(blocks, '2026-08-22').map(x => x.block_id), ['b1', 'b2']);
});
