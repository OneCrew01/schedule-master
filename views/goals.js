import { esc, escAttr, toast, overlay, $ } from '../ui.js';
import { monthKey } from '../lib/dates.js';
import { S, run, refresh, nowIso } from '../app.js';

const AREA = { teal: 'var(--teal)', coral: 'var(--coral)', green: 'var(--green)', violet: 'var(--violet)' };

export function render(s, root) {
  const curMonth = monthKey(nowIso());
  const monthShort = curMonth.slice(5) === '08' ? 'Aug' : curMonth; // label below uses real short name:
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(curMonth.slice(5)) - 1];
  const active = s.goals.filter(g => g.status === 'active').length;
  const areas = [...s.areas].filter(a => a.active).sort((a, b) => a.seq - b.seq);
  root.innerHTML = `
    <div class="small-caps">GOALS</div>
    <div class="header-row"><h1>Goals</h1></div>
    <div class="mutebar">${areas.length} areas · ${active} active</div>
    ${areas.map(area => {
      const goals = s.goals.filter(g => g.area_id === area.id);
      return `
      <div class="area-h"><span class="dot" style="background:${AREA[area.color] || 'var(--sub)'}"></span>
        <span class="small-caps">${esc(area.name.toUpperCase())}</span>
        <button class="chip" data-action="g-add" data-area="${escAttr(area.id)}" style="margin-left:auto">+</button>
      </div>
      ${goals.map(g => {
        const worked = new Set(s.rocks.filter(r => r.goal_id === g.id).map(r => r.month)).size;
        const pulled = s.rocks.some(r => r.goal_id === g.id && r.month === curMonth);
        const done = g.status === 'done';
        return `
        <div class="card goal${done ? ' done' : ''}">
          <div class="row">
            ${done ? '<span class="amber">✓</span>' : ''}
            <span class="title">${esc(g.title)}</span>
            ${done ? '' : pulled
              ? `<span class="badge amber">rock this month</span>`
              : `<button class="pull" data-action="g-pull" data-id="${escAttr(g.id)}">PULL → ${MON}</button>`}
          </div>
          <div class="meta">
            ${g.target_date ? `<span class="badge">target: ${esc(g.target_date.slice(0, 7))}</span>` : ''}
            ${worked ? `<span>${worked} month${worked > 1 ? 's' : ''} worked</span>` : ''}
            ${done ? '' : `<button class="badge" data-action="g-done" data-id="${escAttr(g.id)}">mark done</button>`}
          </div>
        </div>`;
      }).join('')}`;
    }).join('')}`;
}

export function bind(root) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-action]');
    if (!b || S.view !== 'goals') return;
    if (b.dataset.action === 'g-pull') {
      try {
        const r = await run('goal_pull', { id: b.dataset.id, month: monthKey(nowIso()) });
        S.rocks.push(r); refresh(); toast('Pulled into this month');
      } catch (err) { toast(err.message, true); }
    }
    if (b.dataset.action === 'g-done') {
      const g = S.goals.find(x => x.id === b.dataset.id);
      const was = { status: g.status, done_at: g.done_at };
      g.status = 'done'; g.done_at = nowIso(); refresh();
      try { await run('goal_set_status', { id: g.id, status: 'done' }); }
      catch (err) { Object.assign(g, was); refresh(); toast(err.message, true); }
    }
    if (b.dataset.action === 'g-add') {
      const area = b.dataset.area;
      const close = overlay(`
        <div class="small-caps">NEW GOAL</div>
        <input type="text" id="gl-title" placeholder="Name the finish line">
        <div style="height:8px"></div>
        <input type="date" id="gl-target">
        <div class="item"><button class="pull" id="gl-save">Add goal</button></div>`);
      $('#gl-save').onclick = async () => {
        const title = $('#gl-title').value.trim();
        if (!title) return;
        close();
        try {
          const g = await run('goal_add', { area_id: area, title, target_date: $('#gl-target').value || '' });
          S.goals.push(g); refresh();
        } catch (err) { toast(err.message, true); }
      };
    }
  });
}
