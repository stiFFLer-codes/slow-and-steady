// ⌘K / "/" search across notes (tasks, clue lines, keywords) and questions of all exams.
import { esc } from './lib.js';
import { registry, loadExam } from './data.js';

let dialog = null;
let index = null;
let indexP = null;

const norm = (s) => String(s || '').toLowerCase().replace(/\*\*|`/g, '');

async function buildIndex() {
  const reg = await registry();
  const exams = await Promise.all(reg.order.map((k) => loadExam(k)));
  const items = [];
  for (const ex of exams) {
    const k = ex.key;
    for (const t of ex.tasks) {
      const n = ex.noteTask[t.id];
      const body = n ? [n.summary, ...n.blocks.flatMap((b) => [b.title, b.text, b.rule, b.a, b.b, ...(b.items || []).flat(), ...(b.rows || []).flat()])].join(' ') : '';
      items.push({ kind: 'note', k, code: t.id, title: t.name, sub: n?.summary || t.domainName, href: `#/${k}/notes/${t.id}`, hay: norm(`${t.name} ${body}`), title_n: norm(t.name) });
    }
    for (const kw of ex.notes.keywords || []) {
      items.push({ kind: 'clue', k, code: ex.meta.code, title: kw.a, sub: kw.k, href: `#/${k}/review?tab=cards`, hay: norm(`${kw.k} ${kw.a}`), title_n: norm(kw.a) });
    }
    for (const q of ex.questions) {
      items.push({ kind: 'q', k, code: q.id, title: q.stem, sub: `${ex.meta.code} · ${q.task} ${ex.taskById[q.task]?.name || ''}`, href: `#/${k}/practice?q=${q.id}`, hay: norm(`${q.stem} ${Object.values(q.options).join(' ')} ${(q.tags || []).join(' ')}`), title_n: norm(q.stem) });
    }
  }
  return { items, reg };
}

function search(q) {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored = [];
  for (const it of index.items) {
    if (!terms.every((t) => it.hay.includes(t))) continue;
    let s = it.kind === 'note' ? 30 : it.kind === 'clue' ? 20 : 0;
    for (const t of terms) if (it.title_n.includes(t)) s += 10;
    if (it.title_n.startsWith(terms[0])) s += 5;
    scored.push([s, it]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  return scored.map(([, it]) => it);
}

function render(results, q) {
  const box = dialog.querySelector('.search-results');
  if (!q.trim()) {
    box.innerHTML = `<div class="search-empty">Try <b>spot instances</b>, <b>guardrails</b>, <b>shared responsibility</b> or <b>model monitor</b>.</div>`;
    return;
  }
  if (!results.length) { box.innerHTML = `<div class="search-empty">Nothing matches “${esc(q)}”. Try a service name or a shorter phrase.</div>`; return; }
  const groups = [['note', 'Notes'], ['clue', 'Clue → answer'], ['q', 'Questions']];
  let html = '';
  let i = 0;
  for (const [kind, label] of groups) {
    const list = results.filter((r) => r.kind === kind).slice(0, kind === 'q' ? 12 : 8);
    if (!list.length) continue;
    html += `<div class="grp">${label}</div>`;
    html += list.map((r) => {
      const ex = index.reg.exams[r.k];
      return `<a href="${r.href}" data-i="${i++}" style="--accent:var(--${ex.ink})"><span class="k" style="color:var(--${ex.ink})">${esc(r.kind === 'q' ? ex.code.split('-')[0] : r.code)}</span><span class="t">${esc(r.title.length > 140 ? r.title.slice(0, 140) + '…' : r.title)}</span><span class="s">${esc(r.sub)}</span></a>`;
    }).join('');
  }
  box.innerHTML = html;
  box.querySelector('a')?.classList.add('on');
}

function move(dir) {
  const links = [...dialog.querySelectorAll('.search-results a')];
  if (!links.length) return;
  const cur = links.findIndex((a) => a.classList.contains('on'));
  const next = links[(cur + dir + links.length) % links.length];
  links.forEach((a) => a.classList.remove('on'));
  next.classList.add('on');
  next.scrollIntoView({ block: 'nearest' });
}

function ensureDialog() {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Search');
  dialog.innerHTML = `<div class="sheet">
    <label class="search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>
      <span class="sr-only">Search notes and questions</span>
      <input type="search" placeholder="Search notes, clues and questions" autocomplete="off" spellcheck="false"></label>
    <div class="search-results" role="listbox"></div>
    <div class="search-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
  </div>`;
  document.body.appendChild(dialog);
  const input = dialog.querySelector('input');
  let timer;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => index && render(search(input.value), input.value), 90); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') { const a = dialog.querySelector('.search-results a.on'); if (a) { e.preventDefault(); location.hash = a.getAttribute('href'); dialog.close(); } }
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); if (e.target.closest('.search-results a')) dialog.close(); });
  return dialog;
}

export async function openSearch() {
  const d = ensureDialog();
  if (!d.open) d.showModal();
  const input = d.querySelector('input');
  input.select();
  if (!index) {
    d.querySelector('.search-results').innerHTML = `<div class="search-empty">Opening the notebooks…</div>`;
    indexP ||= buildIndex();
    try { index = await indexP; } catch (e) { indexP = null; d.querySelector('.search-results').innerHTML = `<div class="search-empty">Search could not load: ${esc(e.message)}</div>`; return; }
  }
  render(search(input.value), input.value);
}
