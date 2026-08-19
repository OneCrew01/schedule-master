import { esc, escAttr, el, toast, overlay, $ } from '../ui.js';
import { gridFor, dotsFor, dayItems, rockStats } from '../lib/months.js';
import { monthLabel, mkAdd, monthKey, fmtDay } from '../lib/dates.js';
import { S, run, refresh, nowIso } from '../app.js';

const AREA = { teal: 'var(--teal)', coral: 'var(--coral)', green: 'var(--green)', violet: 'var(--violet)' };
const areaColor = id => AREA[(S.areas.find(a => a.id === id) || {}).color] || 'var(--sub)';

let evGen = 0;

export function render(s, root) {
  const mk = s.month;
  const today = nowIso();
  const rocks = s.rocks.filter(r => r.month === mk).sort((a, b) => a.seq - b.seq);
  const mrow = s.months.find(m => m.month === mk) || { theme: '', note: '' };
  const monthEvents = s.events.filter(e => monthKey(e.start.slice(0, 10)) === mk);
  const monthDates = s.dates.filter(d => monthKey(d.date) === mk);
  const dots = dotsFor(monthDates, monthEvents);
  const grid = gridFor(mk);
  const items = dayItems(s.selDay, monthDates, monthEvents);
  const stats = rockStats(rocks);

  root.innerHTML = `
    ${s.config.scheduler_stale ? `<div class="warnbar">Scheduler heartbeat is stale — the phone may not be buzzing. Check the Apps Script trigger.</div>` : ''}
    <div class="small-caps">SCHEDULE MASTER</div>
    <div class="header-row">
      <h1>${esc(monthLabel(mk))}</h1>
      <button class="chev" data-action="m-prev">‹</button>
      <button class="chev" data-action="m-next">›</button>
    </div>
    <button class="theme-line" data-action="m-theme">${mrow.theme ? `"${esc(mrow.theme)}"` : '+ set a theme'}</button>
    <div class="rocks">
      ${rocks.map(r => `
        <button class="chip rock${r.done_at ? ' done' : ''}" data-action="m-rockdone" data-id="${escAttr(r.id)}">
          <span class="dot" style="background:${areaColor((S.goals.find(g => g.id === r.goal_id) || {}).area_id)}"></span>
          ${esc(r.title)} ${r.done_at ? '<span class="amber">✓</span>' : ''}
        </button>`).join('')}
      <button class="chip" data-action="m-addrock">+</button>
    </div>
    <div class="mutebar">rocks ${stats.done}/${stats.total}${s.eventsUnavailable ? ' · calendar unavailable' : ''}</div>
    <div class="card cal">
      <div class="dow"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
      <div class="grid">
        ${grid.map(c => {
          const d = dots.get(c.iso);
          if (!c.inMonth) {
            return `<div class="day dim">
              <span class="n">${c.day}</span>
              <span class="dots">${d?.key ? '<i class="dk"></i>' : ''}${d?.cal ? '<i class="dc"></i>' : ''}</span>
            </div>`;
          }
          return `<button class="day${c.iso === today ? ' today' : ''}${c.iso === s.selDay ? ' sel' : ''}"
            data-action="m-selday" data-iso="${escAttr(c.iso)}">
            <span class="n">${c.day}</span>
            <span class="dots">${d?.key ? '<i class="dk"></i>' : ''}${d?.cal ? '<i class="dc"></i>' : ''}</span>
          </button>`;
        }).join('')}
      </div>
    </div>
    <div class="card panel">
      <div class="small-caps">${esc(fmtDay(s.selDay))}${s.selDay === today ? ' — TODAY' : ''}</div>
      ${items.map(i => `<div class="item">${i.type === 'date' ? '<span class="amber">★</span>' : '<span style="color:var(--sub)">▤</span>'} ${esc(i.title)}</div>`).join('')}
      ${items.length ? '' : '<div class="none">nothing on this day</div>'}
      <div class="item"><button class="pull" data-action="m-adddate">+ key date</button></div>
    </div>`;
}

export function bind(root) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-action]');
    if (!b || S.view !== 'month') return;
    const a = b.dataset.action;
    if (a === 'm-prev' || a === 'm-next') {
      S.month = mkAdd(S.month, a === 'm-next' ? 1 : -1);
      S.selDay = S.month === monthKey(nowIso()) ? nowIso() : S.month + '-01';
      await loadMonthEvents();
      return refresh();
    }
    if (a === 'm-selday') { S.selDay = b.dataset.iso; return refresh(); }
    if (a === 'm-rockdone') return rockToggle(b.dataset.id);
    if (a === 'm-addrock') return addRock();
    if (a === 'm-adddate') return addDate();
    if (a === 'm-theme') return setTheme();
  });
}

export async function loadMonthEvents() {
  const gen = ++evGen;
  try {
    const from = S.month + '-01', to = mkAdd(S.month, 1) + '-01';
    const { events } = await run('events', { from, to });
    if (gen !== evGen) return;          // stale response — a newer request owns S.events
    S.events = events;
    S.eventsUnavailable = false;
  } catch {
    if (gen !== evGen) return;
    S.eventsUnavailable = true;
  }
}

async function rockToggle(id) {
  const r = S.rocks.find(x => x.id === id);
  const was = r.done_at;
  r.done_at = was ? '' : nowIso();
  refresh();
  try { await run('rock_set_done', { id, done: !was }); }
  catch (err) { r.done_at = was; refresh(); toast(err.message, true); }
}

function addRock() {
  const close = overlay(`
    <div class="small-caps">NEW BIG ROCK — ${escAttr(S.month)}</div>
    <p class="mutebar">A focus, not a todo list.</p>
    <input type="text" id="rk-title" placeholder="What must move this month?">
    <div class="item"><button class="pull" id="rk-save">Add rock</button></div>`);
  $('#rk-save').onclick = async () => {
    const title = $('#rk-title').value.trim();
    if (!title) return;
    close();
    try { const r = await run('rock_add', { month: S.month, title }); S.rocks.push(r); refresh(); }
    catch (err) { toast(err.message, true); }
  };
}

function addDate() {
  const close = overlay(`
    <div class="small-caps">NEW KEY DATE</div>
    <input type="date" id="kd-date" value="${escAttr(S.selDay)}">
    <div style="height:8px"></div>
    <input type="text" id="kd-title" placeholder="Deadline, renewal, due date…">
    <label class="toggle on" id="kd-push" style="margin-top:10px"><span class="kn"></span> buzz phone</label>
    <div class="item"><button class="pull" id="kd-save">Add key date</button></div>`);
  $('#kd-push').onclick = () => $('#kd-push').classList.toggle('on');
  $('#kd-save').onclick = async () => {
    const date = $('#kd-date').value, title = $('#kd-title').value.trim();
    if (!date || !title) return;
    close();
    try {
      const kd = await run('date_add', { date, title, push: $('#kd-push')?.classList.contains('on') ?? true });
      S.dates.push(kd); refresh();
    } catch (err) { toast(err.message, true); }
  };
}

function setTheme() {
  const cur = (S.months.find(m => m.month === S.month) || {}).theme || '';
  const close = overlay(`
    <div class="small-caps">MONTH THEME — ${escAttr(S.month)}</div>
    <input type="text" id="th-val" value="${escAttr(cur)}" placeholder="One line that names the month">
    <div class="item"><button class="pull" id="th-save">Save</button></div>`);
  $('#th-save').onclick = async () => {
    const theme = $('#th-val').value.trim();
    close();
    try {
      const m = await run('month_set', { month: S.month, theme });
      const i = S.months.findIndex(x => x.month === m.month);
      if (i >= 0) S.months[i] = m; else S.months.push(m);
      refresh();
    } catch (err) { toast(err.message, true); }
  };
}
