// PURE. The scoring doctrine: tracked blocks count UP when kept; a miss is an
// absence; per-block streaks settle only when a week ends. No shame numbers.
import { addDays, mondayOf } from './dates.js';
import { materialize } from './weekshape.js';

export const checkKey = (b, d) => `${b}|${d}`;
export const checkSetOf = checks => new Set(checks.map(c => checkKey(c.block_id, c.date)));

const trackedOn = (blocks, from, to) =>
  materialize(blocks.filter(b => b.tracked), from, to);

export function dayCounts(blocks, cs, iso) {
  const inst = trackedOn(blocks, iso, iso);
  return { kept: inst.filter(i => cs.has(checkKey(i.block_id, i.date))).length, planned: inst.length };
}

export function weekCounts(blocks, cs, monday) {
  const inst = trackedOn(blocks, monday, addDays(monday, 6));
  return { kept: inst.filter(i => cs.has(checkKey(i.block_id, i.date))).length, planned: inst.length };
}

export function blockWeekKept(block, cs, monday) {
  const inst = materialize([block], monday, addDays(monday, 6));
  if (!inst.length) return null;
  return inst.every(i => cs.has(checkKey(i.block_id, i.date)));
}

export function blockStreak(block, checks, today) {
  const mine = checks.filter(c => c.block_id === block.id);
  if (!mine.length) return 0;
  const cs = checkSetOf(mine);
  const firstWeek = mondayOf(mine.map(c => c.date).sort()[0]);
  const curWeek = mondayOf(today);
  let streak = 0;
  // The current week extends only if already fully kept; otherwise it is ignored.
  if (blockWeekKept(block, cs, curWeek) === true) streak++;
  for (let wk = addDays(curWeek, -7); wk >= firstWeek; wk = addDays(wk, -7)) {
    const kept = blockWeekKept(block, cs, wk);
    if (kept === null) continue;      // nothing planned that week: neutral
    if (!kept) break;                 // a settled miss ends the streak
    streak++;
  }
  return streak;
}
