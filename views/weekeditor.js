import { overlay, esc, escAttr, toast, $ } from '../ui.js';
import { S, run, refresh } from '../app.js';

const AREA = { teal: 'var(--teal)', coral: 'var(--coral)', green: 'var(--green)', violet: 'var(--violet)' };
const TOKENS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
let expanded = null;
let close = null;

export function openEditor() {
  expanded = null;
  close = overlay('<div id="ed-root"></div>');
  paint();
}

function paint() {
  const root = $('#ed-root');
  root.innerHTML = `
    <div class="small-caps">IDEAL WEEK</div>
    <div class="mutebar">the shape of a normal week</div>
    ${S.blocks.filter(b => b.active).sort((a, b) => a.seq - b.seq).map(b =>
      expanded === b.id ? editCard(b) : viewCard(b)).join('')}
    <div class="item"><button class="pull" data-ed="add">+ add block</button></div>
    <div class="footnote">Tracked blocks count up when kept. A miss is never scored.</div>`;
  root.onclick = onClick;
}

const dayset = b => new Set(b.days.split(',').filter(Boolean));

function viewCard(b) {
  const ds = dayset(b);
  return `
  <div class="card goal" data-block="${escAttr(b.id)}">
    <div class="row">
      <span class="dot" style="background:${AREA[(S.areas.find(a => a.id === b.area_id) || {}).color] || 'var(--sub)'}"></span>
      <span class="title">${esc(b.title)}</span>
      <span class="time">${esc(b.start_time)}${b.end_time ? '–' + esc(b.end_time) : ''}</span>
    </div>
    <div class="row" style="margin-top:9px">
      <span class="dayletters">${TOKENS.map((t, i) =>
        `<span class="dl${ds.has(t) ? ' on' : ''}">${LETTERS[i]}</span>`).join('')}</span>
      <button class="badge" data-ed="expand" data-id="${escAttr(b.id)}" style="margin-left:auto">edit</button>
    </div>
    <div class="meta">
      <span class="toggle${b.tracked ? ' on' : ''}" data-ed="tracked" data-id="${escAttr(b.id)}"><span class="kn"></span> tracked</span>
      <span class="toggle${b.push ? ' on' : ''}" data-ed="push" data-id="${escAttr(b.id)}"><span class="kn"></span> buzz phone</span>
      ${b.tracked ? '' : '<span>shapes the week, not scored</span>'}
    </div>
  </div>`;
}

function editCard(b) {
  const ds = dayset(b);
  return `
  <div class="card goal" style="border-color:rgba(245,166,35,.4)" data-block="${escAttr(b.id)}">
    <input type="text" id="ed-title" value="${escAttr(b.title)}">
    <div class="row" style="margin-top:10px">
      <span class="dayletters">${TOKENS.map((t, i) =>
        `<button class="dl${ds.has(t) ? ' on' : ''}" data-ed="day" data-tok="${t}">${LETTERS[i]}</button>`).join('')}</span>
    </div>
    <div class="row" style="margin-top:10px;gap:8px">
      <input type="time" id="ed-start" value="${escAttr(b.start_time)}">
      <input type="time" id="ed-end" value="${escAttr(b.end_time)}">
    </div>
    <div class="row" style="margin-top:10px">
      ${Object.keys(AREA).map(c => {
        const id = (S.areas.find(a => a.color === c) || {}).id || '';
        return `<button class="dl sw${b.area_id === id ? ' on' : ''}" data-ed="area" data-area="${escAttr(id)}"
          style="background:${AREA[c]};border-color:${AREA[c]}"> </button>`;
      }).join('')}
    </div>
    <div class="row" style="margin-top:12px">
      <button class="pull" data-ed="save" data-id="${escAttr(b.id)}">Save</button>
      <button class="danger" data-ed="remove" data-id="${escAttr(b.id)}" style="margin-left:auto">delete block</button>
    </div>
  </div>`;
}

async function onClick(e) {
  const t = e.target.closest('[data-ed]');
  if (!t) return;
  const act = t.dataset.ed;
  if (act === 'expand') { expanded = t.dataset.id; return paint(); }
  if (act === 'day') { t.classList.toggle('on'); return; }
  if (act === 'area') {
    t.parentElement.querySelectorAll('.dl').forEach(x => x.classList.remove('on'));
    t.classList.add('on'); return;
  }
  if (act === 'tracked' || act === 'push') {
    const b = S.blocks.find(x => x.id === t.dataset.id);
    const was = b[act === 'tracked' ? 'tracked' : 'push'];
    b[act === 'tracked' ? 'tracked' : 'push'] = !was;
    paint(); refresh();
    try { await run('block_edit', { id: b.id, [act === 'tracked' ? 'tracked' : 'push']: !was }); }
    catch (err) { b[act === 'tracked' ? 'tracked' : 'push'] = was; paint(); refresh(); toast(err.message, true); }
    return;
  }
  if (act === 'save') {
    const card = t.closest('[data-block]');
    const days = [...card.querySelectorAll('[data-ed="day"].on')].map(x => x.dataset.tok).join(',');
    const areaBtn = card.querySelector('[data-ed="area"].on');
    const patch = {
      id: t.dataset.id, title: $('#ed-title').value.trim() || 'Untitled',
      days, start_time: $('#ed-start').value, end_time: $('#ed-end').value,
      area_id: areaBtn ? areaBtn.dataset.area : '',
    };
    try {
      const b = await run('block_edit', patch);
      Object.assign(S.blocks.find(x => x.id === b.id), b);
      expanded = null; paint(); refresh();
    } catch (err) { toast(err.message, true); }
    return;
  }
  if (act === 'remove') {
    const id = t.dataset.id;
    const idx = S.blocks.findIndex(x => x.id === id);
    const [removed] = S.blocks.splice(idx, 1);
    paint(); refresh();
    try { await run('block_remove', { id }); }
    catch (err) { S.blocks.splice(idx, 0, removed); paint(); refresh(); toast(err.message, true); }
    return;
  }
  if (act === 'add') {
    try {
      const b = await run('block_add', {
        title: 'New block', days: 'MO', start_time: '08:00', end_time: '', area_id: '', tracked: true, push: false,
      });
      S.blocks.push(b); expanded = b.id; paint(); refresh();
    } catch (err) { toast(err.message, true); }
  }
}
