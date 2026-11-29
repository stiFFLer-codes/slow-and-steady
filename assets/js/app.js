// Slow & Steady — app shell: hash router, header, exam nav, theme, global shortcuts.
import { $, esc, icon, brandMark, REPO } from './lib.js';
import { store } from './store.js';
import { registry } from './data.js';
import { openSearch } from './search.js';
import { cameo } from './ui/sensei.js';
import { LOST_LINE } from './ui/sensei-lines.js';

const EXAM = '(clf|aif|mla)';
const ROUTES = [
  [/^$/, () => import('./views/home.js')],
  [/^about$/, () => import('./views/about.js')],
  [/^progress$/, () => import('./views/progress.js')],
  [new RegExp(`^${EXAM}$`), () => import('./views/hub.js')],
  [new RegExp(`^${EXAM}/notes(?:/([\\w.]+))?$`), () => import('./views/notes.js')],
  [new RegExp(`^${EXAM}/practice$`), () => import('./views/practice.js')],
  [new RegExp(`^${EXAM}/mock$`), () => import('./views/mock.js')],
  [new RegExp(`^${EXAM}/review$`), () => import('./views/review.js')],
  [new RegExp(`^${EXAM}/sheet$`), () => import('./views/sheet.js')],
];

const TABS = [
  ['', 'Path', 'path'],
  ['notes', 'Notes', 'book'],
  ['practice', 'Practice', 'pencil'],
  ['mock', 'Mock exam', 'clock'],
  ['review', 'Review', 'cards'],
];

let current = { cleanup: [], guard: null, path: null };
let lastHash = location.hash;
let skipNext = false;

/* ---------- theme */
function applyTheme(t) {
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const btn = $('#themeBtn');
  if (btn) {
    const label = t === 'auto' ? 'Theme: match system' : t === 'dark' ? 'Theme: dark' : 'Theme: light';
    btn.innerHTML = icon(t === 'auto' ? 'auto' : t === 'dark' ? 'moon' : 'sun');
    btn.setAttribute('aria-label', `${label}. Click to change.`);
    btn.title = label;
  }
}
function cycleTheme() {
  const order = ['auto', 'light', 'dark'];
  const next = order[(order.indexOf(store.theme) + 1) % order.length];
  store.setTheme(next);
  applyTheme(next);
}

/* ---------- chrome */
function renderChrome(reg) {
  const header = $('#topbar');
  header.innerHTML = `<div class="topbar-in">
    <a class="brand" href="#/" aria-label="Slow and Steady home">${brandMark()}<span class="brand-word">Slow <span>&amp;</span> Steady</span></a>
    <div class="switcher" id="switcher" hidden>
      <button class="switcher-btn" id="switcherBtn" aria-haspopup="true" aria-expanded="false"><span class="dot"></span><span id="switcherLabel"></span>${icon('chevron')}</button>
      <div class="switcher-menu" role="menu">
        ${reg.order.map((k) => { const e = reg.exams[k]; return `<a role="menuitem" href="#/${k}" data-k="${k}"><span class="dot" style="background:var(--${e.ink})"></span><span>${esc(e.name)}</span><span class="code">${esc(e.code)}</span></a>`; }).join('')}
      </div>
    </div>
    <button class="search-btn" id="searchBtn" aria-label="Search notes and questions">${icon('search')}<span>Search</span><kbd>/</kbd></button>
    <button class="icon-btn" id="themeBtn"></button>
  </div>`;

  $('#footer').innerHTML = `<div class="footer-in">
    <div>
      <p><strong>Slow &amp; Steady</strong> is a free, community-made study companion for AWS certifications. It is not affiliated with or endorsed by Amazon Web Services. AWS and related marks are trademarks of Amazon.com, Inc. or its affiliates.</p>
      <p style="margin-top:8px">Practice questions are community-collected items paraphrased for study, plus originals written for this project. They are not official exam content. Your progress is stored only in this browser.</p>
    </div>
    <div class="links">
      <a href="#/progress">Your progress</a>
      <a href="#/about">About &amp; contributing</a>
      <a href="${REPO}" target="_blank" rel="noopener">GitHub</a>
    </div>
  </div>`;

  $('#searchBtn').addEventListener('click', () => openSearch());
  $('#themeBtn').addEventListener('click', cycleTheme);
  const sw = $('#switcher');
  const swBtn = $('#switcherBtn');
  swBtn.addEventListener('click', (e) => { e.stopPropagation(); const open = !sw.classList.contains('open'); sw.classList.toggle('open', open); swBtn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('click', () => { sw.classList.remove('open'); swBtn.setAttribute('aria-expanded', 'false'); });
  applyTheme(store.theme);
}

function updateChrome(reg, examKey, sub) {
  document.body.dataset.exam = examKey || '';
  const sw = $('#switcher');
  sw.hidden = !examKey;
  if (examKey) {
    $('#switcherLabel').textContent = reg.exams[examKey].code;
    sw.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.k === examKey)));
  }
  const nav = $('#examnav');
  if (!examKey) { nav.hidden = true; nav.innerHTML = ''; document.body.classList.remove('has-examnav'); return; }
  nav.hidden = false;
  document.body.classList.add('has-examnav');
  const active = sub === 'sheet' ? '' : sub || '';
  nav.innerHTML = `<div class="examnav-in"><div class="examnav-tabs">${TABS.map(([seg, label, ic]) => `<a href="#/${examKey}${seg ? '/' + seg : ''}" ${active === seg ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`).join('')}</div></div>`;
}

/* ---------- router */
function parseHash() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [path, qs] = raw.split('?');
  return { path: path.replace(/\/+$/, ''), query: new URLSearchParams(qs || '') };
}

async function route() {
  if (skipNext) { skipNext = false; return; }
  if (current.guard && !current.guard()) { skipNext = true; location.hash = lastHash; return; }
  lastHash = location.hash;

  const { path, query } = parseHash();
  const main = $('#main');
  const match = ROUTES.map(([re, load]) => [path.match(re), load]).find(([m]) => m);

  current.cleanup.forEach((fn) => { try { fn(); } catch {} });
  current = { cleanup: [], guard: null, path };

  const reg = await registry().catch((e) => { renderError(main, e); return null; });
  if (!reg) return;

  if (!match) {
    updateChrome(reg, null);
    main.innerHTML = `<div class="narrow" style="display:grid;gap:var(--s-5);justify-items:center;text-align:center;padding-top:var(--s-6)"><h1 class="reveal">This path does not exist</h1>${cameo(LOST_LINE, { center: true })}<a class="btn primary reveal" style="--i:2" href="#/">Back to the start</a></div>`;
    return;
  }
  const [m, load] = match;
  const examKey = m[1] && reg.exams[m[1]] ? m[1] : null;
  const sub = examKey ? path.split('/')[1] || '' : null;
  updateChrome(reg, examKey, sub);

  main.innerHTML = `<div class="loading" aria-label="Loading"><div class="steps-anim"><i></i><i></i><i></i></div></div>`;
  main.setAttribute('aria-busy', 'true');
  try {
    const mod = await load();
    const ctx = {
      reg, examKey, params: m.slice(2), query, main,
      onLeave: (fn) => current.cleanup.push(fn),
      setGuard: (fn) => (current.guard = fn),
      setTitle: (t) => (document.title = t ? `${t} · Slow & Steady` : 'Slow & Steady · AWS certification prep, one calm step at a time'),
    };
    await mod.default(ctx);
    main.removeAttribute('aria-busy');
    if (!query.has('keep')) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    const h1 = main.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  } catch (e) {
    console.error(e);
    renderError(main, e);
  }
}

function renderError(main, e) {
  const fileProto = location.protocol === 'file:';
  main.removeAttribute('aria-busy');
  main.innerHTML = `<div class="empty"><h3>Something did not load</h3>
    <p>${fileProto ? 'Browsers block data files when a page is opened straight from disk. Run a tiny local server instead, for example <code>python3 -m http.server</code> in the project folder, then open <code>http://localhost:8000</code>.' : esc(e.message || 'Please refresh the page.')}</p>
    <button class="btn" id="reloadBtn">Reload</button></div>`;
  main.querySelector('#reloadBtn')?.addEventListener('click', () => location.reload());
}

/* ---------- global keys */
function onKey(e) {
  const t = e.target;
  const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openSearch(); }
}

/* ---------- boot */
export async function boot() {
  applyTheme(store.theme);
  $('#skipLink')?.addEventListener('click', (e) => { e.preventDefault(); $('#main').focus(); });
  try {
    const reg = await registry();
    renderChrome(reg);
  } catch (e) {
    renderError($('#main'), e);
    return;
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('keydown', onKey);
  window.addEventListener('beforeunload', (e) => { if (current.guard && !current.guard(true)) { e.preventDefault(); e.returnValue = ''; } });
  route();
}

boot();
