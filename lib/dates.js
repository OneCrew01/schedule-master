// PURE. ISO 'YYYY-MM-DD' strings in and out; UTC-noon anchor beats DST.
const MS_DAY = 86400000;
const d = iso => new Date(iso + 'T12:00:00Z');
const iso = dt => dt.toISOString().slice(0, 10);
const MONTHS = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];
const DAYS3 = ['MON','TUE','WED','THU','FRI','SAT','SUN'];

export function addDays(a, n) { return iso(new Date(d(a).getTime() + n * MS_DAY)); }
export function daysBetween(a, b) { return Math.round((d(b) - d(a)) / MS_DAY); }
export function monthKey(a) { return a.slice(0, 7); }
export function mkAdd(mk, n) {
  const [y, m] = mk.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
export function daysInMonth(mk) {
  const [y, m] = mk.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
export function firstOfMonth(mk) { return mk + '-01'; }
export function weekdayMon(a) { return (d(a).getUTCDay() + 6) % 7; }
export function mondayOf(a) { return addDays(a, -weekdayMon(a)); }
export function monthLabel(mk) {
  const [y, m] = mk.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
export function fmtDay(a) {
  const mk = monthKey(a);
  return `${DAYS3[weekdayMon(a)]} ${MONTHS[Number(mk.slice(5)) - 1].slice(0, 3).toUpperCase()} ${Number(a.slice(8))}`;
}
