import { esc, md, icon, shuffle, plural } from '../lib.js';
import { store } from '../store.js';
import { loadExam } from '../data.js';

const TABS = [['mistakes', 'Mistakes'], ['cards', 'Clue flashcards'], ['pairs', 'This or that']];

function domainSeg(ex, current) {
  return `<div class="seg" role="group" aria-label="Domain filter"><button data-dom="0" aria-pressed="${!current}">All</button>${ex.meta.domains.map((d) => `<button data-dom="${d.n}" aria-pressed="${current === d.n}" title="${esc(d.name)}">D${d.n}</button>`).join('')}</div>`;
}

function mistakesTab(ex, body) {
  const k = ex.key;
  const boxes = store.boxes(k);
  const due = store.due(k).length;
  const inDeck = boxes.reduce((a, b) => a + b, 0);
  const missed = ex.questions.filter((q) => store.answer(k, q.id)?.ok === false).length;
  if (!inDeck) {
    body.innerHTML = `<div class="empty"><h3>Nothing to revisit yet</h3><p>When you miss a question in practice or a mock, it lands here and comes back on a schedule: today, then after 1, 3 and 7 days. Get it right each time and it leaves the deck.</p><a class="btn primary" href="#/${k}/practice">Start practising</a></div>`;
    return;
  }
  body.innerHTML = `<div class="quickstart"><div><h2>${due ? `${plural(due, 'question')} due` : 'All caught up'}</h2><p class="muted">${due ? 'Ten at a time. Each correct answer moves a card to a longer gap.' : 'Nothing is due right now. Come back tomorrow, or practise something new.'}</p></div>
      ${due ? `<a class="btn primary" href="#/${k}/practice?mode=review">Review now ${icon('arrow')}</a>` : `<a class="btn ghost" href="#/${k}/practice">Practise instead</a>`}</div>
    <section style="margin-top:var(--s-6)"><h2 style="font-size:var(--fs-lg);margin-bottom:var(--s-3)">Your deck</h2>
      <div class="boxes">${['Due now', 'In 1 day', 'In 3 days', 'In 7 days'].map((l, i) => `<div><b>${boxes[i]}</b><span>${l}</span></div>`).join('')}<div style="background:var(--ok-soft)"><b style="color:var(--ok)">✓</b><span>Then mastered</span></div></div>
      <p class="muted small" style="margin-top:var(--s-3)">${plural(inDeck, 'question')} in the deck · ${missed} currently marked as missed · <a class="link" href="#/${k}/practice?mode=mistakes">practise all missed</a></p>
    </section>`;
}

function cardsTab(ex, body, state) {
  const all = (ex.notes.keywords || []).filter((c) => !state.dom || c.d === state.dom);
  if (!state.deck || state.deckDom !== state.dom) { state.deck = shuffle(all); state.deckDom = state.dom; state.known = 0; }
  const render = () => {
    const c = state.deck[0];
    body.innerHTML = `<div class="spread" style="margin-bottom:var(--s-4)">${domainSeg(ex, state.dom)}<span class="pill">${state.deck.length} left · ${state.known} known</span></div>
      ${c ? `<div class="flash"><div class="flash-card" id="fc" role="button" tabindex="0" aria-label="Flashcard. Press space to flip.">
          <div class="flash-face front"><span class="pill">When a question says…</span><p class="big">“${md(c.k)}”</p><p class="hint">Tap or press Space to flip</p></div>
          <div class="flash-face back"><span class="pill accent">Think</span><p class="big">${md(c.a)}</p><p class="hint">Domain ${c.d}</p></div>
        </div></div>
        <div class="row" style="justify-content:center;margin-top:var(--s-5)"><button class="btn ghost" id="again">Show again <kbd>1</kbd></button><button class="btn primary" id="known">I knew it <kbd>2</kbd></button></div>`
      : `<div class="empty"><h3>Deck finished</h3><p>You went through ${plural(all.length, 'card')}. Shuffle and go again, or switch domain.</p><button class="btn primary" id="restart">${icon('refresh')} Shuffle again</button></div>`}`;
    body.querySelectorAll('[data-dom]').forEach((b) => b.addEventListener('click', () => { state.dom = Number(b.dataset.dom) || 0; cardsTab(ex, body, state); }));
    const fc = body.querySelector('#fc');
    fc?.addEventListener('click', () => fc.classList.toggle('flipped'));
    fc?.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fc.classList.toggle('flipped'); } });
    body.querySelector('#again')?.addEventListener('click', () => { state.deck.push(state.deck.shift()); render(); body.querySelector('#fc')?.focus(); });
    body.querySelector('#known')?.addEventListener('click', () => { state.deck.shift(); state.known++; render(); body.querySelector('#fc')?.focus(); });
    body.querySelector('#restart')?.addEventListener('click', () => { state.deck = null; cardsTab(ex, body, state); });
  };
  render();
}

function pairsTab(ex, body, state) {
  const list = (ex.notes.pairs || []).filter((p) => !state.dom || p.d === state.dom);
  body.innerHTML = `<div class="spread" style="margin-bottom:var(--s-4)">${domainSeg(ex, state.dom)}<span class="muted small">Guess the rule, then reveal it.</span></div>
    <div style="display:grid;gap:var(--s-4)">${list.map((p, i) => `<div class="pair">
      <div class="pair-side"><h2>${md(p.a)}</h2>${p.ta ? `<p>${md(p.ta)}</p>` : ''}</div>
      <div class="pair-side"><h2>${md(p.b)}</h2>${p.tb ? `<p>${md(p.tb)}</p>` : ''}</div>
      <div class="pair-rule"><button class="link" data-reveal="${i}" aria-expanded="false" style="font-weight:700">Show the rule that decides</button><span hidden id="rule-${i}"><b>Rule</b>${md(p.rule)}</span></div>
    </div>`).join('') || '<div class="empty"><p>No pairs for this domain yet.</p></div>'}</div>`;
  body.querySelectorAll('[data-dom]').forEach((b) => b.addEventListener('click', () => { state.dom = Number(b.dataset.dom) || 0; pairsTab(ex, body, state); }));
  body.querySelectorAll('[data-reveal]').forEach((b) => b.addEventListener('click', () => {
    const r = body.querySelector(`#rule-${b.dataset.reveal}`);
    r.hidden = false; b.remove(); r.setAttribute('tabindex', '-1'); r.focus();
  }));
}

export default async function review({ examKey, query, main, setTitle, onLeave }) {
  const ex = await loadExam(examKey);
  setTitle(`Review · ${ex.meta.code}`);
  let tab = TABS.some(([t]) => t === query.get('tab')) ? query.get('tab') : 'mistakes';
  const state = { dom: 0 };

  main.innerHTML = `<div class="narrow">
    <span class="kicker reveal" style="--i:0">${esc(ex.meta.code)} · Review</span>
    <h1 class="reveal" style="--i:1;margin-top:var(--s-3)">Review</h1>
    <p class="lede reveal" style="--i:2;margin-top:var(--s-3)">Small, repeatable drills for spare minutes: missed questions on a schedule, clue flashcards, and the pairs the exam loves to swap.</p>
    <div class="seg reveal" style="--i:3;margin-top:var(--s-5)" role="tablist" aria-label="Review mode">${TABS.map(([t, l]) => `<button role="tab" data-tab="${t}" aria-selected="${t === tab}">${l}</button>`).join('')}</div>
    <div id="rbody" class="reveal" style="--i:4;margin-top:var(--s-5)" role="tabpanel"></div>
  </div>`;
  const body = main.querySelector('#rbody');
  const show = () => {
    main.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    state.dom = 0; state.deck = null;
    if (tab === 'mistakes') mistakesTab(ex, body);
    else if (tab === 'cards') cardsTab(ex, body, state);
    else pairsTab(ex, body, state);
  };
  main.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; show(); }));
  const onKey = (e) => {
    if (tab !== 'cards' || document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey) return;
    if (e.key === '1') body.querySelector('#again')?.click();
    else if (e.key === '2') body.querySelector('#known')?.click();
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); body.querySelector('#fc')?.classList.toggle('flipped'); }
  };
  window.addEventListener('keydown', onKey);
  onLeave(() => window.removeEventListener('keydown', onKey));
  show();
}
