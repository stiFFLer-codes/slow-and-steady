import { esc, icon, pct, plural, shuffle, announce, toast } from '../lib.js';
import { store } from '../store.js';
import { loadExam, stats } from '../data.js';
import { renderQuestion, bindOptions, keyToOption, reveal, isCorrect } from '../ui/question.js';
import { cameo } from '../ui/sensei.js';
import { sessionLine } from '../ui/sensei-lines.js';

const SIZES = [10, 20, 30];

function choose(ex, pool, n) {
  const k = ex.key;
  const ranked = shuffle(pool).map((q) => {
    const a = store.answer(k, q.id);
    return { q, s: !a ? 0 : a.ok ? 2 : 1, t: a?.t || 0 };
  });
  ranked.sort((x, y) => x.s - y.s || x.t - y.t);
  return shuffle(ranked.slice(0, n).map((r) => r.q));
}

function buildSession(ex, query) {
  const k = ex.key;
  const size = Number(query.get('n')) || store.pref('size', 10);
  if (query.get('q')) {
    const q = ex.byId.get(query.get('q'));
    return q ? { title: `Question ${q.id}`, list: [q], again: null } : null;
  }
  if (query.get('t')) {
    const t = ex.taskById[query.get('t')];
    if (!t) return null;
    return { title: `${t.id} · ${t.name}`, list: choose(ex, ex.byTask[t.id] || [], size), again: `t=${t.id}` };
  }
  if (query.get('d')) {
    const d = ex.meta.domains.find((x) => x.n === Number(query.get('d')));
    if (!d) return null;
    return { title: `Domain ${d.n} · ${d.name}`, list: choose(ex, ex.byDomain[d.n] || [], size), again: `d=${d.n}` };
  }
  const mode = query.get('mode');
  if (mode === 'mistakes') {
    const pool = ex.questions.filter((q) => store.answer(k, q.id)?.ok === false);
    return { title: 'Questions you missed', list: shuffle(pool).slice(0, size), again: 'mode=mistakes', empty: 'No mistakes to revisit. Nice.' };
  }
  if (mode === 'marked') {
    const pool = ex.questions.filter((q) => store.isMarked(k, q.id));
    return { title: 'Saved questions', list: shuffle(pool).slice(0, size), again: 'mode=marked', empty: 'You have not saved any questions yet. Use “Save” during practice to keep one here.' };
  }
  if (mode === 'review') {
    const due = new Set(store.due(k));
    const pool = ex.questions.filter((q) => due.has(q.id));
    return { title: 'Spaced review', list: shuffle(pool).slice(0, size), again: 'mode=review', empty: 'Nothing is due right now. Mistakes come back here on a schedule.' };
  }
  if (mode === 'unseen') {
    const pool = ex.questions.filter((q) => !store.answer(k, q.id));
    return { title: 'New questions', list: shuffle(pool).slice(0, size), again: 'mode=unseen', empty: 'You have tried every question. Impressive.' };
  }
  if (mode === 'mixed') return { title: 'Mixed practice', list: choose(ex, ex.questions, size), again: 'mode=mixed' };
  return null;
}

function setupView(ex, main) {
  const k = ex.key;
  const size = store.pref('size', 10);
  const mistakes = ex.questions.filter((q) => store.answer(k, q.id)?.ok === false).length;
  const marked = store.exam(k).marks.length;
  const unseen = ex.questions.filter((q) => !store.answer(k, q.id)).length;
  const due = store.due(k).length;

  main.innerHTML = `<div class="narrow setup">
    <header>
      <span class="kicker reveal" style="--i:0">${esc(ex.meta.code)} · Practice</span>
      <h1 class="reveal" style="--i:1;margin-top:var(--s-3)">Practice</h1>
      <p class="lede reveal" style="--i:2;margin-top:var(--s-3)">Short sessions beat marathons. Pick a focus, or just start: new questions come first, then ones you missed.</p>
    </header>
    <div class="quickstart reveal" style="--i:3">
      <div><h2>${size} mixed questions</h2><p class="muted">From every domain, new ones first · about ${Math.round(size * 1.2)} minutes</p></div>
      <a class="btn primary" href="#/${k}/practice?mode=mixed">Start ${icon('arrow')}</a>
    </div>
    <section class="setup-block reveal" style="--i:4">
      <div class="spread"><h2>Session length</h2>
      <div class="seg" role="group" aria-label="Questions per session">${SIZES.map((n) => `<button data-size="${n}" aria-pressed="${n === size}">${n}</button>`).join('')}</div></div>
    </section>
    <section class="setup-block reveal" style="--i:5">
      <h2>Focus on a domain</h2>
      <p>Accuracy shows once you have practised a domain.</p>
      <div class="chips">${ex.meta.domains.map((d) => { const s = stats(k, ex.byDomain[d.n] || []); return `<a class="chip" href="#/${k}/practice?d=${d.n}"><span class="taskcode">D${d.n}</span>${esc(d.name)}<span class="count">${s.seen ? `${s.acc}%` : `${(ex.byDomain[d.n] || []).length} Qs`}</span></a>`; }).join('')}</div>
    </section>
    <section class="setup-block reveal" style="--i:6">
      <h2>Focus on one task</h2>
      <p>Best right after reading its notes.</p>
      <div class="row"><label class="sr-only" for="taskSel">Task statement</label>
        <select class="select" id="taskSel">${ex.meta.domains.map((d) => `<optgroup label="Domain ${d.n}: ${esc(d.name)}">${d.tasks.map((t) => `<option value="${t.id}">${t.id} · ${esc(t.name)} (${(ex.byTask[t.id] || []).length})</option>`).join('')}</optgroup>`).join('')}</select>
        <button class="btn ghost" id="taskGo">Start</button></div>
    </section>
    <section class="setup-block reveal" style="--i:7">
      <h2>Your piles</h2>
      <div class="chips">
        <a class="chip plain" href="#/${k}/practice?mode=unseen">Not tried yet <span class="count">${unseen}</span></a>
        <a class="chip plain" href="#/${k}/practice?mode=mistakes">Missed last time <span class="count">${mistakes}</span></a>
        <a class="chip plain" href="#/${k}/practice?mode=marked">${icon('bookmark').replace('<svg', '<svg style="width:15px;height:15px"')} Saved <span class="count">${marked}</span></a>
        <a class="chip plain" href="#/${k}/review">Due for review <span class="count">${due}</span></a>
      </div>
    </section>
  </div>`;

  main.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => {
    store.setPref('size', Number(b.dataset.size));
    setupView(ex, main);
  }));
  main.querySelector('#taskGo').addEventListener('click', () => { location.hash = `#/${k}/practice?t=${main.querySelector('#taskSel').value}`; });
}

function summaryView(ex, main, session, results) {
  const k = ex.key;
  const right = results.filter((r) => r.ok).length;
  const n = results.length;
  const p = pct(right, n);
  const msg = !n ? 'Session ended before any answers.' : p >= 85 ? 'Excellent. This material is sticking.' : p >= 70 ? 'Solid. A couple of traps to look at below.' : p >= 50 ? 'Good effort. Read the explanations for the ones you missed; that is where the learning happens.' : 'This one stung, which is fine. Re-read the notes for these tasks, then try again tomorrow.';
  const byTask = {};
  results.forEach((r) => { const q = ex.byId.get(r.id); (byTask[q.task] ||= { ok: 0, n: 0 }); byTask[q.task].n++; if (r.ok) byTask[q.task].ok++; });

  main.innerHTML = `<div class="narrow">
    <div class="summary-hero reveal" style="--i:0">
      <span class="kicker">${esc(session.title)}</span>
      <h1 class="big-score">${right}<small> / ${n}</small></h1>
      <p class="lede" style="margin:0 auto">${msg}</p>
      ${n ? cameo(sessionLine(p), { center: true }) : ''}
      <div class="row" style="justify-content:center">
        ${session.again ? `<a class="btn primary" href="#/${k}/practice?${session.again}&r=${Date.now()}">${icon('refresh')} Another round</a>` : ''}
        ${results.some((r) => !r.ok) ? `<a class="btn ghost" href="#/${k}/review">Review mistakes later</a>` : ''}
        <a class="btn quiet" href="#/${k}">Back to overview</a>
      </div>
    </div>
    ${Object.keys(byTask).length > 1 ? `<section class="section reveal" style="--i:1;margin-top:var(--s-6)"><h2 style="font-size:var(--fs-xl);margin-bottom:var(--s-4)">By task</h2><div class="domain-results">${Object.entries(byTask).sort().map(([t, v]) => `<div class="row"><div><div class="lbl"><span class="taskcode">${t}</span> ${esc(ex.taskById[t].name)}</div><div class="bar ${v.ok / v.n < 0.6 ? 'bad' : 'ok'}"><i style="--v:${pct(v.ok, v.n)}"></i></div></div><span class="pc">${v.ok}/${v.n}</span></div>`).join('')}</div></section>` : ''}
    <section class="section reveal" style="--i:2;margin-top:var(--s-6)">
      <h2 style="font-size:var(--fs-xl);margin-bottom:var(--s-4)">Your answers</h2>
      <ol class="result-list">${results.map((r, i) => { const q = ex.byId.get(r.id); return `<li><details><summary><span class="mk ${r.ok ? 'ok' : 'bad'}" aria-label="${r.ok ? 'Correct' : 'Incorrect'}">${r.ok ? '✓' : '✕'}</span><span class="st">${esc(q.stem)}</span><span class="taskcode">${q.task}</span></summary><div class="body">${renderQuestion(q, ex, { revealed: true, chosen: new Set(r.chosen), selected: new Set(), label: `Question ${i + 1}` })}</div></details></li>`; }).join('')}</ol>
    </section>
  </div>`;
}

export default async function practice({ examKey, query, main, setTitle, onLeave }) {
  const ex = await loadExam(examKey);
  setTitle(`Practice · ${ex.meta.code}`);
  const session = buildSession(ex, query);
  if (!session) return setupView(ex, main);
  if (!session.list.length) {
    main.innerHTML = `<div class="narrow"><div class="empty reveal"><h1 style="font-size:var(--fs-xl);margin-bottom:var(--s-2)">${esc(session.title)}</h1><p>${esc(session.empty || 'No questions match this filter yet.')}</p><a class="btn" href="#/${ex.key}/practice">Choose something else</a></div></div>`;
    return;
  }

  const k = ex.key;
  const list = session.list;
  const results = [];
  let i = 0;
  let selected = new Set();
  let revealed = false;

  main.innerHTML = `<div class="narrow">
    <h1 class="sr-only">Practice: ${esc(session.title)}</h1>
    <div class="session-top">
      <div class="spread"><span class="title" aria-hidden="true">${esc(session.title)}</span><span class="count" id="counter"></span></div>
      <div class="dots" aria-hidden="true">${list.map(() => '<i></i>').join('')}</div>
    </div>
    <div id="qslot"></div>
    <div class="q-actions">
      <button class="btn quiet small" id="markBtn"></button>
      <button class="btn quiet small" id="endBtn">End session</button>
      <span class="spacer"></span>
      <span class="muted small" id="hint" aria-live="polite"></span>
      <button class="btn primary" id="mainBtn"></button>
    </div>
    <p class="muted small" style="margin-top:var(--s-4)">Keys: <kbd>A</kbd>–<kbd>E</kbd> choose · <kbd>Enter</kbd> check or continue · <kbd>S</kbd> save</p>
  </div>`;

  const slot = main.querySelector('#qslot');
  const mainBtn = main.querySelector('#mainBtn');
  const hint = main.querySelector('#hint');
  const markBtn = main.querySelector('#markBtn');
  const dots = [...main.querySelectorAll('.dots i')];

  const q = () => list[i];
  const paintMark = () => {
    const on = store.isMarked(k, q().id);
    markBtn.innerHTML = `${icon(on ? 'bookmarked' : 'bookmark')} ${on ? 'Saved' : 'Save'}`;
    markBtn.setAttribute('aria-pressed', String(on));
  };
  const paintHint = () => {
    const need = q().pick;
    if (revealed) { hint.textContent = ''; return; }
    hint.textContent = need > 1 ? `${selected.size} of ${need} chosen` : '';
    mainBtn.disabled = selected.size !== need;
  };

  function show() {
    selected = new Set();
    revealed = false;
    slot.innerHTML = renderQuestion(q(), ex, { selected });
    const card = slot.querySelector('.qcard');
    bindOptions(card, q(), (sel) => { selected = sel; paintHint(); });
    main.querySelector('#counter').textContent = `${i + 1} / ${list.length}`;
    dots.forEach((d, j) => d.classList.toggle('cur', j === i && !results[j]));
    mainBtn.textContent = 'Check answer';
    paintHint();
    paintMark();
  }

  function check() {
    const card = slot.querySelector('.qcard');
    const ok = isCorrect(q(), selected);
    revealed = true;
    reveal(card, q(), ex, selected);
    store.record(k, q().id, ok);
    results[i] = { id: q().id, ok, chosen: [...selected] };
    dots[i].classList.remove('cur');
    dots[i].classList.add(ok ? 'ok' : 'bad');
    announce(ok ? 'Correct.' : `Not quite. The answer is ${q().answer.join(' and ')}.`);
    mainBtn.disabled = false;
    mainBtn.innerHTML = i + 1 < list.length ? `Next question ${icon('arrow')}` : 'See results';
    paintHint();
    mainBtn.focus({ preventScroll: true });
    card.querySelector('.feedback')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function advance() {
    if (i + 1 < list.length) { i++; show(); window.scrollTo({ top: 0, behavior: 'smooth' }); slot.querySelector('.q-stem').setAttribute('tabindex', '-1'); slot.querySelector('.q-stem').focus({ preventScroll: true }); }
    else finish();
  }

  function finish() {
    window.removeEventListener('keydown', onKey);
    summaryView(ex, main, session, results.filter(Boolean));
    window.scrollTo({ top: 0 });
    main.querySelector('h1')?.focus({ preventScroll: true });
  }

  mainBtn.addEventListener('click', () => (revealed ? advance() : check()));
  markBtn.addEventListener('click', () => { const on = store.toggleMark(k, q().id); paintMark(); toast(on ? 'Saved to your pile' : 'Removed from saved'); });
  main.querySelector('#endBtn').addEventListener('click', finish);

  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
    const tag = e.target.tagName;
    if (tag === 'INPUT' && e.target.type !== 'radio' && e.target.type !== 'checkbox') return;
    if (e.key === 'Enter') { if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return; e.preventDefault(); if (!mainBtn.disabled) mainBtn.click(); return; }
    if (e.key.toLowerCase() === 's') { e.preventDefault(); markBtn.click(); return; }
    if (!revealed && keyToOption(slot.querySelector('.qcard'), q(), e)) e.preventDefault();
  }
  window.addEventListener('keydown', onKey);
  onLeave(() => window.removeEventListener('keydown', onKey));
  show();
}
