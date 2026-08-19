// PURE. The Month tab's math: grid cells, day dots, day item lists, rock stats.
import { addDays, monthKey, firstOfMonth, daysInMonth, mondayOf } from './dates.js';

export function gridFor(mk) {
  const first = firstOfMonth(mk);
  const last = mk + '-' + String(daysInMonth(mk)).padStart(2, '0');
  let cur = mondayOf(first);
  const end = addDays(mondayOf(last), 6);
  const out = [];
  while (cur <= end) {
    out.push({ iso: cur, day: Number(cur.slice(8)), inMonth: monthKey(cur) === mk });
    cur = addDays(cur, 1);
  }
  return out;
}

const evDate = e => e.start.slice(0, 10);

export function dotsFor(dates, events) {
  const m = new Map();
  const bump = (iso, k) => {
    const v = m.get(iso) || { key: false, cal: false };
    v[k] = true;
    m.set(iso, v);
  };
  for (const kd of dates) bump(kd.date, 'key');
  for (const e of events) bump(evDate(e), 'cal');
  return m;
}

export function dayItems(iso, dates, events) {
  return [
    ...dates.filter(kd => kd.date === iso).map(kd => ({ type: 'date', id: kd.id, title: kd.title })),
    ...events.filter(e => evDate(e) === iso).map(e => ({ type: 'event', id: e.id, title: e.title })),
  ];
}

export function rockStats(rocks) {
  return { done: rocks.filter(r => r.done_at).length, total: rocks.length };
}
