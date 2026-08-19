import { esc, escAttr, toast } from '../ui.js';
import { blocksOn } from '../lib/weekshape.js';
import { checkSetOf, checkKey, weekCounts, blockStreak } from '../lib/adherence.js';
import { addDays, mondayOf, fmtDay } from '../lib/dates.js';
import { S, run, refresh, nowIso, loadWeekEvents } from '../app.js';
import { openEditor } from './weekeditor.js';

const AREA = { teal: 'var(--teal)', coral: 'var(--coral)', green: 'var(--green)', violet: 'var(--violet)' };
const areaColor = id => AREA[(S.areas.find(a => a.id === id) || {}).color] || 'var(--sub)';

export function render(s, root) {
  const today = nowIso();
  const mon = s.weekMonday;
  const cs = checkSetOf(s.checks);
  const wc = weekCounts(s.blocks, cs, mon);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  root.innerHTML = `
    <div class="small-caps">WEEK</div>
    <div class="header-row">
      <h1>${esc(fmtDay(mon).slice(4))} – ${esc(fmtDay(addDays(mon, 6)).slice(4))}</h1>
      <button class="chev" data-action="w-prev">‹</button>
      <button class="chev" data-action="w-next">›</button>
    </div>
    <div class="header-row" style="margin-top:8px">
      ${wc.planned ? `<span class="pill">kept ${wc.kept}/${wc.planned}</span>` : ''}
      <button class="chip" data-action="w-editor" style="margin-left:auto">✎ ideal week</button>
    </div>
    ${days.map(d => {
      const inst = blocksOn(s.blocks, d);
      const evs = s.events.filter(e => e.start.slice(0, 10) === d);
      const isToday = d === today, past = d < today;
      return `
      <div class="dayhead${isToday ? ' today' : ''}">${esc(fmtDay(d))} ${isToday ? '<span class="tag">TODAY</span>' : ''}</div>
      ${inst.map(i => {
        const b = s.blocks.find(x => x.id === i.block_id);
        const on = cs.has(checkKey(i.block_id, i.date));
        const streak = b.tracked ? blockStreak(b, s.checks, today) : 0;
        return `
        <div class="card block${past && !isToday ? ' past' : ''}">
          <span class="dot" style="background:${areaColor(b.area_id)}"></span>
          <div class="t">${esc(b.title)}
            <div class="time">${esc(i.start)}${i.end ? '–' + esc(i.end) : ''}</div>
          </div>
          ${b.tracked && streak > 1 ? `<span class="streak">${streak} wks</span>` : ''}
          ${b.tracked ? `<button class="checkc${on ? ' on' : ''}" data-action="w-check"
             data-block="${escAttr(b.id)}" data-date="${escAttr(i.date)}">${on ? '✓' : ''}</button>` : ''}
        </div>`;
      }).join('')}
      ${evs.map(e => `
        <div class="card block ghost">
          <span style="color:var(--sub)">▤</span>
          <div class="t">${esc(e.title)}<div class="time">${esc(e.start.slice(11, 16) || 'all day')}</div></div>
        </div>`).join('')}
      ${!inst.length && !evs.length ? '<div class="mutebar">—</div>' : ''}`;
    }).join('')}`;
}

export function bind(root) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-action]');
    if (!b || S.view !== 'week') return;
    const a = b.dataset.action;
    if (a === 'w-prev' || a === 'w-next') {
      S.weekMonday = addDays(S.weekMonday, a === 'w-next' ? 7 : -7);
      refresh();
      loadWeekEvents().then(() => { if (S.view === 'week') refresh(); });
      return;
    }
    if (a === 'w-editor') return openEditor();
    if (a === 'w-check') {
      const block_id = b.dataset.block, date = b.dataset.date;
      const existing = S.checks.find(c => c.block_id === block_id && c.date === date);
      if (existing) {
        S.checks = S.checks.filter(c => c !== existing); refresh();
        try { await run('check_set', { block_id, date, checked: false }); }
        catch (err) { S.checks.push(existing); refresh(); toast(err.message, true); }
      } else {
        const c = { id: 'tmp-' + Date.now(), block_id, date, checked_at: date + 'T12:00' };
        S.checks.push(c); refresh();
        try { await run('check_set', { block_id, date, checked: true }); }
        catch (err) { S.checks = S.checks.filter(x => x !== c); refresh(); toast(err.message, true); }
      }
    }
  });
}
