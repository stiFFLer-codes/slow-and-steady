// Small shared helpers. No dependencies.

export const REPO = 'https://github.com/stiffler-codes/aws-ai-practitioner-cheatsheet';

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Inline markup used in notes: **bold** and `code`. Everything else is escaped. */
export const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>');

/** Wrap the first occurrence of each clue in a glowing clue pill. */
export function highlight(stem, clues = [], sweep = true) {
  const spans = [];
  for (const c of clues) {
    if (!c) continue;
    const at = stem.indexOf(c);
    if (at < 0) continue;
    if (spans.some(([s, e]) => at < e && at + c.length > s)) continue;
    spans.push([at, at + c.length]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  let out = '';
  let pos = 0;
  spans.forEach(([s, e], i) => {
    out += esc(stem.slice(pos, s)) + `<mark class="clue${sweep ? ' pop' : ''}" style="--i:${i}">${esc(stem.slice(s, e))}</mark>`;
    pos = e;
  });
  return out + esc(stem.slice(pos));
}

export const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0'), ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function relDay(ts) {
  if (!ts) return '';
  const d = Math.floor((Date.now() - ts) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
}

export function toast(msg, ms = 2600) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

/** Announce text to screen readers via the shared live region. */
export function announce(msg) {
  const r = document.getElementById('live');
  if (!r) return;
  r.textContent = '';
  setTimeout(() => (r.textContent = msg), 30);
}

export function issueUrl(q, examCode) {
  const title = `[${q.id}] Question issue`;
  const p = new URLSearchParams({ template: 'question-issue.yml', title, 'question-id': q.id, exam: examCode });
  return `${REPO}/issues/new?${p}`;
}

const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17A8.5 8.5 0 0 0 12 3.5Z" fill="currentColor" stroke="none"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  pencil: '<path d="M14.5 5.5 18.5 9.5M4 20l1-4.5L15.5 5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L8.5 19z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  cards: '<rect x="3.5" y="7" width="13" height="13" rx="2"/><path d="M8 4h10.5A2 2 0 0 1 20.5 6v10.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  flag: '<path d="M5 21V4.5M5 4.5h11l-2 4 2 4H5"/>',
  bookmark: '<path d="M6.5 3.5h11V21L12 17l-5.5 4z"/>',
  bookmarked: '<path d="M6.5 3.5h11V21L12 17l-5.5 4z" fill="currentColor"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  print: '<path d="M7 9V3.5h10V9M7 17H4.5V10a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v7H17M7 14h10v7H7z"/>',
  github: '<path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.7 11.7 0 0 0-6 0C6.8 2.8 5.8 3.1 5.8 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>',
  path: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 17.5c4-1 2-6.5 6-7.5M15.8 7.2c-.5.3-1 .6-1.5.9" stroke-dasharray="2 2.6"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.6.5 1 1.2 1 2V16h5.6v-.4c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4Z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  mountain: '<path d="m3 19 6.5-11 4 6.5 2.5-3.5L21 19Z"/>',
};
export const icon = (name, label) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${ICONS[name] || ''}</svg>`;

/** The brand mark: a little tortoise taking a step, on a night-blue tile. */
export const brandMark = () => `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
  <rect width="40" height="40" rx="12" fill="var(--ink)"/>
  <ellipse cx="31.5" cy="22.5" rx="3.6" ry="3.2" fill="var(--bg)"/>
  <rect x="11" y="24" width="4.4" height="6" rx="2.2" fill="var(--bg)"/>
  <rect x="23" y="24" width="4.4" height="6" rx="2.2" fill="var(--bg)" transform="rotate(-14 25 27)"/>
  <path d="M6.5 26.5C6.5 17 12.5 10.5 19 10.5S31 17 31 26.5Z" fill="var(--accent)"/>
  <path d="M11.5 26.5l2.6-7.3h9.8l2.6 7.3M14.1 19.2 19 13.6l4.9 5.6" fill="none" stroke="var(--ink)" stroke-opacity=".35" stroke-width="1.5" stroke-linejoin="round"/>
</svg>`;
