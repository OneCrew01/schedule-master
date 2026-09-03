export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const escAttr = s => esc(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export function toast(msg, isErr = false) {
  const n = el(`<div class="toast${isErr ? ' err' : ''}">${esc(msg)}</div>`);
  $('#toast-host').appendChild(n);
  setTimeout(() => n.remove(), 2700);
}
export function overlay(html) {
  const host = $('#overlay-host');
  host.innerHTML = `<div class="sheet">${html}</div>`;
  const close = () => {
    host.innerHTML = '';
    document.removeEventListener('keydown', onKey);
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  host.onclick = e => { if (e.target === host) close(); };
  document.addEventListener('keydown', onKey);
  return close;
}
