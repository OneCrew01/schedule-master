import { $, esc, toast, overlay } from './ui.js';
import { monthKey, mondayOf, addDays } from './lib/dates.js';
import * as month from './views/month.js';
import * as week from './views/week.js';
import * as goals from './views/goals.js';

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const S = { /* unchanged from Task 5 */
  view: 'month', month: monthKey(todayIso()), selDay: todayIso(),
  weekMonday: mondayOf(todayIso()),
  demo: new URLSearchParams(location.search).has('demo'),
  config: {}, areas: [], goals: [], rocks: [], months: [],
  dates: [], blocks: [], checks: [], events: [],
};
export const nowIso = () => S.today ?? todayIso();

const VIEWS = { month, week, goals };
export function refresh() { VIEWS[S.view].render(S, $('#view')); }
export function nav(v) {
  S.view = v;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.nav === v));
  if (v === 'week') loadWeekEvents().then(() => { if (S.view === 'week') refresh(); });
  if (v === 'month') month.loadMonthEvents().then(() => { if (S.view === 'month') refresh(); });
  refresh();
}

// ── live backend ──
const LS_EXEC = 'sm_exec', LS_PIN = 'sm_pin';
let pin = localStorage.getItem(LS_PIN) || '';

export let run = async (method, params = {}) => {
  const exec = localStorage.getItem(LS_EXEC);
  if (!exec) throw new Error('No backend URL. Open the app via its #s= install link.');
  const res = await fetch(exec, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' }, // avoids CORS preflight on Apps Script
    body: JSON.stringify({ method, pin, params }),
  });
  const out = await res.json();
  if (!out.ok) {
    if (out.error.code === 'BAD_PIN') { localStorage.removeItem(LS_PIN); pin = ''; }
    throw new Error(out.error.message);
  }
  return out.data;
};
export const setRun = fn => { run = fn; };

let wkGen = 0;
export async function loadWeekEvents() {
  if (S.demo) return;
  const gen = ++wkGen;
  try {
    const { events } = await run('events', { from: S.weekMonday, to: addDays(S.weekMonday, 6) });
    if (gen !== wkGen) return;
    S.events = events;
    S.eventsUnavailable = false;
  } catch {
    if (gen !== wkGen) return;
    S.eventsUnavailable = true;
  }
}

function captureExecUrl() {
  const m = location.hash.match(/#s=(.+)$/);
  if (m) {
    localStorage.setItem(LS_EXEC, decodeURIComponent(m[1]));
    history.replaceState(null, '', location.pathname + location.search);
  }
}

function askPin() {
  return new Promise(resolve => {
    const close = overlay(`
      <div class="small-caps">SCHEDULE MASTER</div>
      <p class="mutebar">Enter the PIN.</p>
      <input type="text" id="pin-in" inputmode="numeric" autocomplete="off">
      <div class="item"><button class="pull" id="pin-go">Open</button></div>`);
    const host = document.querySelector('#overlay-host');
    host.onclick = null; // modal: the PIN gate cannot be backdrop-dismissed
    $('#pin-go').onclick = () => {
      pin = $('#pin-in').value.trim();
      localStorage.setItem(LS_PIN, pin);
      close(); resolve();
    };
  });
}

function routeOrRefresh() {
  const m = location.hash.match(/^#\/(week|month)$/);
  if (m) {
    history.replaceState(null, '', location.pathname + location.search);
    nav(m[1]);
  } else refresh();
}

async function boot() {
  document.querySelector('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-nav]');
    if (b) nav(b.dataset.nav);
  });
  const root = $('#view');
  for (const v of Object.values(VIEWS)) v.bind(root);

  if (S.demo) {
    const { installDemo } = await import('./demo.js');
    await installDemo(S, setRun);
    routeOrRefresh();
    return;
  }

  captureExecUrl();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

  let data = null;
  while (!data) {
    try { data = await run('bootstrap'); }
    catch (err) {
      if (/PIN/i.test(err.message)) { await askPin(); continue; }
      $('#view').innerHTML = `<div class="warnbar">${esc(err.message)}</div>`;
      return;
    }
  }
  Object.assign(S, {
    config: data.config, areas: data.areas, goals: data.goals, rocks: data.rocks,
    months: data.months, dates: data.dates, blocks: data.blocks, checks: data.checks,
  });
  await month.loadMonthEvents();
  routeOrRefresh();
}
boot().catch(e => toast(e.message, true));
