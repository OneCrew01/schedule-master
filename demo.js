// Fixture mode: same method names and result shapes as SMWebApp.gs.
// Mutations hit the in-memory store so optimistic UI paths are exercised.
let store;
const uid = p => p + '-' + Math.random().toString(36).slice(2, 8);

export async function installDemo(S, setRun) {
  store = structuredClone(await (await fetch('fixtures.json')).json());
  Object.assign(S, {
    today: store.today,
    config: { ...store.config },
    areas: store.areas.map(x => ({ ...x })),
    goals: store.goals.map(x => ({ ...x })),
    rocks: store.rocks.map(x => ({ ...x })),
    months: store.months.map(x => ({ ...x })),
    dates: store.dates.map(x => ({ ...x })),
    blocks: store.blocks.map(x => ({ ...x })),
    checks: store.checks.map(x => ({ ...x })),
    events: store.events.map(x => ({ ...x })),
  });
  S.month = store.today.slice(0, 7);
  S.selDay = store.today;
  S.weekMonday = '2026-08-17';
  setRun(async (method, params = {}) => {
    switch (method) {
      case 'ping': return { pong: true };
      case 'events': return { events: store.events.filter(e => e.start >= params.from && e.start.slice(0, 10) <= params.to).map(e => ({ ...e })) };
      case 'month_set': {
        let m = store.months.find(x => x.month === params.month);
        if (!m) { m = { month: params.month, theme: '', note: '' }; store.months.push(m); }
        if ('theme' in params) m.theme = params.theme;
        if ('note' in params) m.note = params.note;
        return { ...m };
      }
      case 'rock_add': {
        const r = { id: uid('r'), month: params.month, goal_id: params.goal_id || '',
          title: params.title, seq: store.rocks.filter(x => x.month === params.month).length + 1, done_at: '' };
        store.rocks.push(r); return { ...r };
      }
      case 'rock_set_done': {
        const r = store.rocks.find(x => x.id === params.id);
        r.done_at = params.done ? store.today : '';
        return { ...r };
      }
      case 'rock_remove': {
        const i = store.rocks.findIndex(x => x.id === params.id);
        if (i > -1) store.rocks.splice(i, 1);
        return { removed: true };
      }
      case 'date_add': {
        const kd = { id: uid('d'), date: params.date, title: params.title, notes: params.notes || '', push: !!params.push };
        store.dates.push(kd); return { ...kd };
      }
      case 'date_remove': {
        const i = store.dates.findIndex(x => x.id === params.id);
        if (i > -1) store.dates.splice(i, 1);
        return { removed: true };
      }
      case 'goal_add': {
        const g = { id: uid('g'), area_id: params.area_id, title: params.title, detail: params.detail || '',
          target_date: params.target_date || '', status: 'active', created_at: store.today, done_at: '' };
        store.goals.push(g); return { ...g };
      }
      case 'goal_set_status': {
        const g = store.goals.find(x => x.id === params.id);
        g.status = params.status;
        g.done_at = params.status === 'done' ? store.today : '';
        return { ...g };
      }
      case 'goal_pull': {
        const g = store.goals.find(x => x.id === params.id);
        const r = { id: uid('r'), month: params.month, goal_id: g.id, title: g.title,
          seq: store.rocks.filter(x => x.month === params.month).length + 1, done_at: '' };
        store.rocks.push(r); return { ...r };
      }
      case 'block_add': {
        const b = { id: uid('b'), title: params.title, days: params.days, start_time: params.start_time,
          end_time: params.end_time || '', area_id: params.area_id || '', tracked: !!params.tracked,
          push: !!params.push, active: true, seq: store.blocks.length + 1 };
        store.blocks.push(b); return { ...b };
      }
      case 'block_edit': {
        const b = store.blocks.find(x => x.id === params.id);
        for (const k of ['title', 'days', 'start_time', 'end_time', 'area_id', 'tracked', 'push', 'active'])
          if (k in params) b[k] = params[k];
        return { ...b };
      }
      case 'block_remove': {
        const i = store.blocks.findIndex(x => x.id === params.id);
        if (i > -1) store.blocks.splice(i, 1);
        return { removed: true };
      }
      case 'check_set': {
        if (params.checked) {
          const c = { id: uid('c'), block_id: params.block_id, date: params.date, checked_at: params.date + 'T12:00' };
          store.checks.push(c);
        } else {
          for (let i = store.checks.length - 1; i >= 0; i--) {
            const c = store.checks[i];
            if (c.block_id === params.block_id && c.date === params.date) store.checks.splice(i, 1);
          }
        }
        return { checked: !!params.checked };
      }
      default: throw new Error('demo: unknown method ' + method);
    }
  });
}
