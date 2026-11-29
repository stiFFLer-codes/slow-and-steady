// Master Gui on screen: the welcome tour, one-line cameos and the "Ask Master Gui" button.
import { esc, icon } from '../lib.js';
import { guiSVG } from './gui-art.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A head-and-shoulders Master Gui saying one line. */
export function cameo(text, { center = false } = {}) {
  return `<div class="cameo${center ? ' center' : ''}">
    <div class="face">${guiSVG({ variant: 'head' })}</div>
    <div class="bubble"><div class="who">Master Gui</div><p class="say">${esc(text)}</p></div>
  </div>`;
}

/** Type text into el; returns a function that finishes instantly. */
function typeInto(el, text, guiEl) {
  el.innerHTML = '';
  if (reduced()) { el.textContent = text; return () => {}; }
  let i = 0;
  const span = document.createElement('span');
  const caret = document.createElement('span');
  caret.className = 'caret';
  el.append(span, caret);
  guiEl?.classList.add('talking');
  const timer = setInterval(() => {
    i += 2;
    span.textContent = text.slice(0, i);
    if (i >= text.length) finish();
  }, 22);
  function finish() {
    clearInterval(timer);
    span.textContent = text;
    caret.remove();
    guiEl?.classList.remove('talking');
  }
  return finish;
}

/**
 * The welcome tour. steps: [{ say, target?, final? }]
 * opts: { beginLabel, onBegin, onClose }
 */
export function runTour(steps, { beginLabel = 'Begin', onBegin, onClose } = {}) {
  const prevFocus = document.activeElement;
  const root = document.createElement('div');
  root.className = 'tour';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Welcome from Master Gui');
  root.innerHTML = `<div class="tour-scrim"></div><div class="tour-spot" hidden></div>
    <div class="tour-stage">
      <div class="gui-wrap ${reduced() ? '' : 'gui-walk-in'}">${guiSVG()}</div>
      <div class="bubble">
        <div class="who">Master Gui</div>
        <p class="say" aria-hidden="true"></p>
        <p class="sr-only" aria-live="polite" id="tourLive"></p>
        <div class="tour-foot">
          <span class="steps" aria-hidden="true">${steps.map(() => '<i></i>').join('')}</span>
          <span class="buttons row"></span>
        </div>
      </div>
    </div>`;
  document.body.appendChild(root);
  document.body.style.overflow = 'hidden';

  const sayEl = root.querySelector('.say');
  const live = root.querySelector('#tourLive');
  const spot = root.querySelector('.tour-spot');
  const stage = root.querySelector('.tour-stage');
  const btns = root.querySelector('.buttons');
  const gui = root.querySelector('.gui');
  let i = 0;
  let finishTyping = () => {};
  let target = null;

  function place() {
    if (!target) { spot.hidden = true; root.classList.remove('has-spot'); stage.classList.remove('top'); return; }
    const r = target.getBoundingClientRect();
    const pad = 10;
    Object.assign(spot.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    spot.hidden = false;
    root.classList.add('has-spot');
    stage.classList.toggle('top', r.top + r.height / 2 > window.innerHeight * 0.55);
  }

  function show(n) {
    i = n;
    const s = steps[i];
    target = s.target ? document.querySelector(s.target) : null;
    if (target && target.getBoundingClientRect().height === 0) target = null;
    if (target) {
      document.body.style.overflow = '';
      const r = target.getBoundingClientRect();
      const fixed = getComputedStyle(target).position === 'fixed';
      if (!fixed && (r.top < 80 || r.bottom > window.innerHeight * 0.55)) window.scrollTo({ top: window.scrollY + r.top - 110, behavior: reduced() ? 'auto' : 'smooth' });
      document.body.style.overflow = 'hidden';
    }
    setTimeout(place, reduced() ? 0 : 380);
    place();
    root.querySelectorAll('.steps i').forEach((d, j) => d.classList.toggle('on', j === i));
    live.textContent = s.say;
    finishTyping = typeInto(sayEl, s.say, gui);
    btns.innerHTML = s.final
      ? `<button class="btn quiet small" data-act="close">I'll explore on my own</button><button class="btn primary small" data-act="begin">${esc(beginLabel)} ${icon('arrow')}</button>`
      : `<button class="btn quiet small" data-act="close">Skip</button>${i > 0 ? '<button class="btn small" data-act="back">Back</button>' : ''}<button class="btn primary small" data-act="next">Next ${icon('arrow')}</button>`;
    btns.querySelector('.btn.primary').focus({ preventScroll: true });
  }

  function close(begin) {
    finishTyping();
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
    document.removeEventListener('keydown', onKey, true);
    document.body.style.overflow = '';
    root.remove();
    if (begin) onBegin?.(); else { onClose?.(); prevFocus?.focus?.({ preventScroll: true }); }
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key === 'Tab') {
      const f = [...root.querySelectorAll('button')];
      const at = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) { finishTyping(); return; }
    const act = b.dataset.act;
    if (act === 'next') { finishTyping(); show(Math.min(steps.length - 1, i + 1)); }
    else if (act === 'back') { finishTyping(); show(Math.max(0, i - 1)); }
    else if (act === 'begin') close(true);
    else close(false);
  });
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  document.addEventListener('keydown', onKey, true);
  show(0);
  return () => { if (root.isConnected) close(false); };
}

/** Floating "Ask Master Gui" button. Returns a cleanup function. */
export function mountAsk({ tip, onReplay }) {
  const btn = document.createElement('button');
  btn.className = 'ask-gui';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Ask Master Gui for a tip');
  btn.innerHTML = `<span class="face">${guiSVG({ variant: 'head' })}</span><span>Ask Master Gui</span>`;
  document.body.appendChild(btn);
  let pop = null;

  const closePop = () => { pop?.remove(); pop = null; btn.setAttribute('aria-expanded', 'false'); };
  const openPop = () => {
    pop = document.createElement('div');
    pop.className = 'ask-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'A tip from Master Gui');
    pop.innerHTML = `<div class="bubble"><div class="who">Master Gui</div><p class="say">${esc(tip())}</p>
      <div class="tour-foot"><button class="btn small" data-act="replay">Replay the welcome</button><button class="btn quiet small" data-act="close">Thank you</button></div></div>`;
    document.body.appendChild(pop);
    btn.setAttribute('aria-expanded', 'true');
    pop.querySelector('[data-act="replay"]').addEventListener('click', () => { closePop(); onReplay(); });
    pop.querySelector('[data-act="close"]').addEventListener('click', () => { closePop(); btn.focus(); });
    pop.querySelector('button').focus();
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); if (pop) closePop(); else openPop(); });
  const onDoc = (e) => { if (pop && !pop.contains(e.target) && e.target !== btn) closePop(); };
  const onEsc = (e) => { if (e.key === 'Escape' && pop) { closePop(); btn.focus(); } };
  document.addEventListener('click', onDoc);
  document.addEventListener('keydown', onEsc);
  return () => { closePop(); btn.remove(); document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onEsc); };
}
