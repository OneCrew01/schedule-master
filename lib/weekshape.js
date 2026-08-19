// PURE. Feeds BOTH the Week view and (mirrored in GS) the calendar push:
// the screen and the phone must never disagree about what Tuesday holds.
import { addDays, weekdayMon } from './dates.js';

const TOK = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };

export function parseDays(s) {
  return new Set(String(s || '').split(',').map(t => TOK[t.trim()]).filter(n => n !== undefined));
}

export function materialize(blocks, from, to) {
  const act = blocks.filter(b => b.active).map(b => ({ b, days: parseDays(b.days) }));
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const wd = weekdayMon(d);
    for (const { b, days } of act) {
      if (days.has(wd)) out.push({ block_id: b.id, date: d, start: b.start_time, end: b.end_time || '', _seq: b.seq });
    }
  }
  out.sort((x, y) => x.date.localeCompare(y.date) || x.start.localeCompare(y.start) || (x._seq - y._seq));
  return out.map(({ _seq, ...rest }) => rest);
}

export function blocksOn(blocks, iso) { return materialize(blocks, iso, iso); }
