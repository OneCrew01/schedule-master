import { $, toast } from './ui.js';
import { monthKey, mondayOf } from './lib/dates.js';
import * as month from './views/month.js';
import * as week from './views/week.js';
import * as goals from './views/goals.js';

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const nowIso = () => S.today ?? todayIso();

export const S = {
  view: 'month',
  month: monthKey(todayIso()),
  selDay: todayIso(),
  weekMonday: mondayOf(todayIso()),
  demo: new URLSearchParams(location.search).has('demo'),
  config: {}, areas: [], goals: [], rocks: [], months: [],
  dates: [], blocks: [], checks: [], events: [],
};

const VIEWS = { month, week, goals };

export function refresh() {
  const root = $('#view');
  VIEWS[S.view].render(S, root);
}

export function nav(v) {
  S.view = v;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.nav === v));
  refresh();
}

// run() becomes JSON-RPC in the live-wiring task; demo mode installs its own.
export let run = async () => { throw new Error('backend not wired'); };
export const setRun = fn => { run = fn; };

async function boot() {
  document.querySelector('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-nav]');
    if (b) nav(b.dataset.nav);
  });
  const root = $('#view');
  for (const v of Object.values(VIEWS)) v.bind(root);
  if (S.demo) {
    try {
      const { installDemo } = await import('./demo.js');
      await installDemo(S, setRun);
    } catch (e) {
      toast('demo not built yet');
    }
  }
  refresh();
}
boot().catch(e => toast(e.message, true));
