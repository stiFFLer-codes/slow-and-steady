import { esc, icon, pct, shuffle, fmtTime, relDay, plural, announce } from '../lib.js';
import { store } from '../store.js';
import { loadExam } from '../data.js';
import { renderQuestion, bindOptions, keyToOption, isCorrect } from '../ui/question.js';

function sample(ex, size) {
  const doms = ex.meta.domains;
  const counts = doms.map((d) => Math.floor((d.weight * size) / 100));
  let left = size - counts.reduce((a, b) => a + b, 0);
  const order = doms.map((d, i) => [((d.weight * size) / 100) % 1, i]).sort((a, b) => b[0] - a[0]);
  for (let j = 0; left > 0; j++, left--) counts[order[j % order.length][1]]++;
  const ids = [];
  doms.forEach((d, i) => {
    const pool = ex.byDomain[d.n] || [];
    const unseen = shuffle(pool.filter((q) => !store.answer(ex.key, q.id)));
    const seen = shuffle(pool.filter((q) => store.answer(ex.key, q.id)));
    ids.push(...[...unseen, ...seen].slice(0, counts[i]).map((q) => q.id));
  });
  return shuffle(ids);
}

function estimate(ex, correct, total) {
  return Math.round(100 + (900 * correct) / Math.max(1, total));
}

function introView(ctx, ex) {
  const { main } = ctx;
  const k = ex.key;
  const f = ex.meta.format;
  const live = store.live(k);
  const half = Math.round(f.questions / 2);
  const halfMin = Math.round((f.minutes * half) / f.questions);
  const history = [...store.exam(k).mocks].reverse();
  const left = live ? live.start + live.limit * 1000 - Date.now() : 0;

  main.innerHTML = `<div class="narrow">
    <p class="eyebrow accent reveal" style="--i:0">${esc(ex.meta.code)} · Mock exam</p>
    <h1 class="reveal" style="--i:1">Mock exam</h1>
    <p class="lede reveal" style="--i:2">Questions are drawn across domains using the official weights. No feedback until you submit, just like the real thing. You can flag questions and jump around.</p>
    ${live ? `<div class="quickstart reveal" style="--i:3;margin-top:var(--s-6)">
      <div><h2>Resume your exam</h2><p class="muted">${Object.keys(live.answers).length} of ${live.ids.length} answered · ${left > 0 ? `${fmtTime(left / 1000)} left` : 'time is up'}</p></div>
      <div class="row"><button class="btn primary" id="resume">${left > 0 ? 'Resume' : 'See results'}</button><button class="btn quiet" id="discard">Discard</button></div>
    </div>` : ''}
    <div class="notebooks reveal" style="--i:4;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:var(--s-6)">
      <button class="card card-link" data-size="${half}" data-min="${halfMin}" style="text-align:left;padding:var(--s-5)">
        <span class="eyebrow">Quick check</span>
        <h2 style="font-size:var(--fs-2xl);margin:6px 0">Half mock</h2>
        <p class="muted">${half} questions · ${halfMin} minutes</p>
        <p style="margin-top:var(--s-3)">A calm first attempt, or a check-in on a busy day.</p>
      </button>
      <button class="card card-link" data-size="${f.questions}" data-min="${f.minutes}" style="text-align:left;padding:var(--s-5)">
        <span class="eyebrow">Exam conditions</span>
        <h2 style="font-size:var(--fs-2xl);margin:6px 0">Full mock</h2>
        <p class="muted">${f.questions} questions · ${f.minutes} minutes</p>
        <p style="margin-top:var(--s-3)">Same length and time as the real exam. Pass mark ${f.pass}.</p>
      </button>
    </div>
    <ul class="tactics reveal" style="--i:5;margin-top:var(--s-6)">
      <li>Your answers and the timer are saved in this browser, so a refresh will not lose your place. The clock keeps running while you are away.</li>
      <li>The score is a rough estimate on the 100–1000 scale. Real exams weight questions differently and include unscored ones.</li>
    </ul>
    ${history.length ? `<section class="section reveal" style="--i:6;margin-top:var(--s-7)"><h2 style="font-size:var(--fs-xl);margin-bottom:var(--s-3)">Past attempts</h2>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Size</th><th>Correct</th><th>Estimate</th></tr></thead><tbody>
      ${history.map((h) => `<tr><td>${relDay(h.date)}</td><td>${h.total} Qs</td><td>${h.correct}/${h.total}</td><td><span class="pill ${h.score >= f.pass ? 'ok' : 'bad'}">${h.score}</span></td></tr>`).join('')}
      </tbody></table></div></section>` : ''}
  </div>`;

  main.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => {
    if (live && !confirm('Start a new mock? Your unfinished one will be discarded.')) return;
    const ids = sample(ex, Number(b.dataset.size));
    store.setLive(k, { ids, answers: {}, flags: [], idx: 0, start: Date.now(), limit: Number(b.dataset.min) * 60 });
    runView(ctx, ex);
  }));
  main.querySelector('#resume')?.addEventListener('click', () => runView(ctx, ex));
  main.querySelector('#discard')?.addEventListener('click', () => { if (confirm('Discard this mock exam?')) { store.setLive(k, null); introView(ctx, ex); } });
}

function runView(ctx, ex) {
  const { main, onLeave, setGuard } = ctx;
  const k = ex.key;
  const live = store.live(k);
  const total = live.ids.length;
  const save = () => store.setLive(k, live);
  let finished = false;

  main.innerHTML = `<div class="mockbar"><div class="mockbar-in">
      <span class="timer" id="timer" role="timer" aria-live="off">${icon('clock')}<span></span></span>
      <span class="count" id="count"></span>
      <span class="spacer"></span>
      <button class="btn ghost small flag-btn" id="flagBtn">${icon('flag')} Flag</button>
      <button class="btn ghost small" id="gridBtn" aria-haspopup="dialog">${icon('grid')} <span class="hide-sm">Questions</span></button>
      <button class="btn small primary" id="finishBtn">Finish</button>
    </div></div>
    <div class="narrow">
      <h1 class="sr-only">${esc(ex.meta.code)} mock exam in progress</h1>
      <div id="qslot"></div>
      <div class="q-actions">
        <button class="btn ghost" id="prevBtn">${icon('back')} Previous</button>
        <span class="spacer"></span>
        <button class="btn primary" id="nextBtn">Next ${icon('arrow')}</button>
      </div>
      <p class="muted small" style="margin-top:var(--s-4)">Keys: <kbd>A</kbd>–<kbd>E</kbd> choose · <kbd>←</kbd> <kbd>→</kbd> move · <kbd>F</kbd> flag</p>
    </div>`;

  const slot = main.querySelector('#qslot');
  const q = () => ex.byId.get(live.ids[live.idx]);

  function show() {
    const qq = q();
    const sel = new Set(live.answers[qq.id] || []);
    slot.innerHTML = renderQuestion(qq, ex, { selected: sel, showTask: false, label: `Question ${live.idx + 1}` });
    bindOptions(slot.querySelector('.qcard'), qq, (s) => {
      if (s.size) live.answers[qq.id] = [...s]; else delete live.answers[qq.id];
      save(); paintBar();
    });
    paintBar();
    main.querySelector('#prevBtn').disabled = live.idx === 0;
    main.querySelector('#nextBtn').innerHTML = live.idx + 1 < total ? `Next ${icon('arrow')}` : 'Review and finish';
  }
  function paintBar() {
    main.querySelector('#count').textContent = `${live.idx + 1} of ${total} · ${Object.keys(live.answers).length} answered`;
    const fl = live.flags.includes(q().id);
    const fb = main.querySelector('#flagBtn');
    fb.setAttribute('aria-pressed', String(fl));
    fb.innerHTML = `${icon('flag')} ${fl ? 'Flagged' : 'Flag'}`;
  }
  function go(i) { live.idx = Math.max(0, Math.min(total - 1, i)); save(); show(); window.scrollTo({ top: 0 }); }

  const timerEl = main.querySelector('#timer span');
  function tick() {
    const left = (live.start + live.limit * 1000 - Date.now()) / 1000;
    timerEl.textContent = fmtTime(left);
    timerEl.parentElement.classList.toggle('low', left < 300);
    timerEl.parentElement.setAttribute('aria-label', `Time left ${fmtTime(left)}`);
    if (left <= 0 && !finished) { announce('Time is up. Submitting your exam.'); submit(); }
  }
  const timer = setInterval(tick, 1000);
  tick();

  function gridDialog() {
    const dlg = document.createElement('dialog');
    dlg.setAttribute('aria-label', 'All questions');
    dlg.innerHTML = `<div class="sheet" style="padding:var(--s-5)"><div class="spread" style="margin-bottom:var(--s-4)"><h2 style="font-size:var(--fs-xl)">All questions</h2><button class="icon-btn" aria-label="Close">${icon('x')}</button></div>
      <div class="qgrid">${live.ids.map((id, i) => `<button class="${live.answers[id] ? 'ans' : ''} ${live.flags.includes(id) ? 'flag' : ''} ${i === live.idx ? 'cur' : ''}" data-i="${i}" aria-label="Question ${i + 1}${live.answers[id] ? ', answered' : ''}${live.flags.includes(id) ? ', flagged' : ''}">${i + 1}</button>`).join('')}</div>
      <div class="legend"><span><i class="ans"></i>Answered</span><span><i></i>Not answered</span><span><i class="flag"></i>Flagged</span></div>
      <div class="row" style="margin-top:var(--s-5);justify-content:flex-end"><button class="btn primary" id="gridFinish">Finish exam</button></div></div>`;
    document.body.appendChild(dlg);
    dlg.showModal();
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (b) { close(); go(Number(b.dataset.i)); }
      else if (e.target === dlg || e.target.closest('.icon-btn')) close();
      else if (e.target.closest('#gridFinish')) { close(); confirmFinish(); }
    });
    dlg.addEventListener('cancel', () => setTimeout(() => dlg.remove(), 0));
  }

  function confirmFinish() {
    const answered = Object.keys(live.answers).length;
    const flagged = live.flags.length;
    const msg = `You have answered ${answered} of ${total}${flagged ? ` and flagged ${plural(flagged, 'question')}` : ''}.${answered < total ? ' Unanswered questions count as wrong.' : ''}\n\nSubmit your exam now?`;
    if (confirm(msg)) submit();
  }

  function submit() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    window.removeEventListener('keydown', onKey);
    const results = live.ids.map((id) => {
      const qq = ex.byId.get(id);
      const chosen = new Set(live.answers[id] || []);
      const ok = chosen.size ? isCorrect(qq, chosen) : false;
      if (chosen.size) store.record(k, id, ok);
      return { id, ok, chosen: [...chosen], skipped: !chosen.size };
    });
    const correct = results.filter((r) => r.ok).length;
    const byDomain = {};
    results.forEach((r) => { const d = ex.byId.get(r.id).domain; byDomain[d] ||= [0, 0]; byDomain[d][1]++; if (r.ok) byDomain[d][0]++; });
    const secs = Math.min(live.limit, Math.round((Date.now() - live.start) / 1000));
    const attempt = { date: Date.now(), total, correct, score: estimate(ex, correct, total), byDomain, secs };
    store.addMock(k, attempt);
    setGuard(null);
    resultsView(ctx, ex, attempt, results);
  }

  main.querySelector('#prevBtn').addEventListener('click', () => go(live.idx - 1));
  main.querySelector('#nextBtn').addEventListener('click', () => (live.idx + 1 < total ? go(live.idx + 1) : gridDialog()));
  main.querySelector('#gridBtn').addEventListener('click', gridDialog);
  main.querySelector('#finishBtn').addEventListener('click', confirmFinish);
  main.querySelector('#flagBtn').addEventListener('click', () => {
    const id = q().id;
    const i = live.flags.indexOf(id);
    if (i >= 0) live.flags.splice(i, 1); else live.flags.push(id);
    save(); paintBar();
  });

  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.target.tagName === 'INPUT' && !['radio', 'checkbox'].includes(e.target.type)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); if (live.idx + 1 < total) go(live.idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(live.idx - 1); }
    else if (e.key.toLowerCase() === 'f') { e.preventDefault(); main.querySelector('#flagBtn').click(); }
    else if (keyToOption(slot.querySelector('.qcard'), q(), e)) e.preventDefault();
  }
  window.addEventListener('keydown', onKey);
  setGuard((unloading) => unloading || finished || confirm('Leave the mock exam? Your answers are saved and the clock keeps running. You can resume from the Mock exam tab.'));
  onLeave(() => { clearInterval(timer); window.removeEventListener('keydown', onKey); });
  show();
}

function resultsView(ctx, ex, attempt, results) {
  const { main } = ctx;
  const k = ex.key;
  const f = ex.meta.format;
  const pass = attempt.score >= f.pass;
  let wrongOnly = false;

  const domRows = ex.meta.domains.map((d) => {
    const [c, t] = attempt.byDomain[d.n] || [0, 0];
    const p = pct(c, t);
    return `<div class="row"><div><div class="lbl">Domain ${d.n} · ${esc(d.name)}</div><div class="bar ${p < 65 ? 'bad' : 'ok'}"><i style="--v:${p}"></i><span class="mark" style="--m:70" title="About the pass line"></span></div></div><span class="pc">${t ? `${c}/${t}` : '–'}</span></div>`;
  }).join('');

  const list = () => results.map((r, i) => {
    if (wrongOnly && r.ok) return '';
    const q = ex.byId.get(r.id);
    return `<li><details><summary><span class="mk ${r.ok ? 'ok' : r.skipped ? 'skip' : 'bad'}" aria-label="${r.ok ? 'Correct' : r.skipped ? 'Not answered' : 'Incorrect'}">${r.ok ? '✓' : r.skipped ? '–' : '✕'}</span><span class="st">${i + 1}. ${esc(q.stem)}</span><span class="taskcode">${q.task}</span></summary><div class="body">${renderQuestion(q, ex, { revealed: true, chosen: new Set(r.chosen), label: `Question ${i + 1}` })}</div></details></li>`;
  }).join('');

  main.innerHTML = `<div class="narrow">
    <div class="summary-hero reveal" style="--i:0">
      <p class="eyebrow accent">${esc(ex.meta.code)} · Mock result</p>
      <h1 class="big-score">${attempt.score}<small> est.</small></h1>
      <p><span class="pill ${pass ? 'ok' : 'bad'}">${pass ? 'Above' : 'Below'} the ${f.pass} pass mark</span></p>
      <p class="lede" style="margin:0 auto">${attempt.correct} of ${attempt.total} correct in ${fmtTime(attempt.secs)}. ${pass ? 'Strong result. Look at the weakest domain below, then book with confidence when you are consistently above the line.' : 'Not there yet, and that is exactly what a mock is for. The domain bars show where to spend your next few sessions.'}</p>
      <div class="row" style="justify-content:center">
        <a class="btn primary" href="#/${k}/practice?mode=mistakes">Practise what you missed</a>
        <a class="btn quiet" href="#/${k}">Back to overview</a>
      </div>
    </div>
    <section class="reveal" style="--i:1;margin-top:var(--s-5)"><h2 style="font-size:var(--fs-xl);margin-bottom:var(--s-4)">By domain</h2><div class="domain-results">${domRows}</div></section>
    <section class="reveal" style="--i:2;margin-top:var(--s-7)">
      <div class="spread" style="margin-bottom:var(--s-3)"><h2 style="font-size:var(--fs-xl)">Every question</h2>
        <div class="seg" role="group" aria-label="Filter"><button data-f="all" aria-pressed="true">All</button><button data-f="wrong" aria-pressed="false">Missed only</button></div></div>
      <ol class="result-list" id="rl">${list()}</ol>
    </section>
  </div>`;
  main.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => {
    wrongOnly = b.dataset.f === 'wrong';
    main.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    main.querySelector('#rl').innerHTML = list();
  }));
  window.scrollTo({ top: 0 });
  main.querySelector('h1').setAttribute('tabindex', '-1');
  main.querySelector('h1').focus({ preventScroll: true });
}

export default async function mock(ctx) {
  const ex = await loadExam(ctx.examKey);
  ctx.setTitle(`Mock exam · ${ex.meta.code}`);
  introView(ctx, ex);
}
