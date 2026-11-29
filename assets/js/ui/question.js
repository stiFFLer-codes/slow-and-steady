// Question card: rendering, option handling and the reveal (feedback + highlighter).
import { esc, highlight, icon, issueUrl } from '../lib.js';

const WORD = { 2: 'TWO', 3: 'THREE' };
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** Strip the trailing "(Select TWO.)" so the UI can show it as a pill instead. */
export function stemText(q) {
  return q.stem.replace(/\s*\(Select (TWO|THREE)\.\)\s*$/, '');
}

export function renderQuestion(q, ex, { selected = new Set(), revealed = false, chosen = null, showTask = true, label = '' } = {}) {
  const multi = q.pick > 1;
  const task = ex.taskById[q.task];
  const stem = stemText(q);
  const opts = Object.entries(q.options).map(([l, text]) => {
    const isSel = selected.has(l);
    let cls = 'opt' + (multi ? ' multi' : '') + (isSel ? ' sel' : '');
    let tag = '';
    if (revealed) {
      const right = q.answer.includes(l);
      const picked = chosen ? chosen.has(l) : false;
      if (right) { cls += ' right'; tag = picked ? 'Your answer · correct' : 'Correct answer'; }
      else if (picked) { cls += ' wrong'; tag = 'Your answer'; }
    }
    return `<li><label class="${cls}" data-letter="${l}">
      <input type="${multi ? 'checkbox' : 'radio'}" name="q-${esc(q.id)}" value="${l}" ${isSel ? 'checked' : ''} ${revealed ? 'disabled' : ''}>
      <span class="key" aria-hidden="true">${l}</span><span class="txt"><span class="sr-only">Option ${l}: </span>${esc(text)}</span>
      ${tag ? `<span class="tag">${tag}</span>` : ''}
    </label></li>`;
  }).join('');

  return `<article class="qcard" data-qid="${esc(q.id)}">
    <div class="q-meta">
      ${label ? `<span class="pill">${esc(label)}</span>` : ''}
      ${showTask && task ? `<span class="taskcode">${esc(q.task)}</span><span class="muted small">${esc(task.name)}</span>` : ''}
    </div>
    <p class="q-stem">${revealed ? highlight(stem, q.clues, false) : esc(stem)}</p>
    ${multi ? `<span class="q-pick pill accent">Select ${WORD[q.pick] || q.pick}</span>` : ''}
    <fieldset style="border:0;padding:0;margin:0;min-width:0">
      <legend class="sr-only">${multi ? `Choose ${q.pick} options` : 'Choose one option'}</legend>
      <ul class="opts ${revealed ? 'done' : ''}">${opts}</ul>
    </fieldset>
    <div class="fb-slot">${revealed ? feedbackHTML(q, ex, chosen) : ''}</div>
  </article>`;
}

export function feedbackHTML(q, ex, chosen) {
  const ok = chosen ? isCorrect(q, chosen) : null;
  const verdict = ok == null ? '' : `<p class="verdict ${ok ? 'ok' : 'bad'}"><span class="badge">${icon(ok ? 'check' : 'x')}</span>${ok ? 'Correct.' : 'Not quite.'}</p>`;
  return `<div class="feedback">
    ${verdict}
    <p class="why"><span class="why-label">Answer: ${andList(q.answer)}</span>${esc(q.explain)}</p>
    ${q.trap ? `<div class="trapnote"><span class="why-label">The trap</span>${esc(q.trap)}</div>` : ''}
    ${q.clues?.length ? `<p class="cluenote"><span class="why-label" style="margin:0">Clues spotted</span>${q.clues.map((c) => `<mark class="clue">${esc(c)}</mark>`).join('')}</p>` : ''}
    <div class="q-links">
      ${q.learn ? `<a class="link ext" href="${esc(q.learn)}" target="_blank" rel="noopener">AWS documentation</a>` : ''}
      <a class="link ext" href="${esc(issueUrl(q, ex.meta.code))}" target="_blank" rel="noopener">Report a problem with this question</a>
    </div>
  </div>`;
}

export function isCorrect(q, chosen) {
  return chosen.size === q.answer.length && q.answer.every((a) => chosen.has(a));
}

/** Wire option inputs; calls onChange(selectedSet) whenever the selection changes. */
export function bindOptions(card, q, onChange) {
  const multi = q.pick > 1;
  card.querySelectorAll('.opt input').forEach((inp) => {
    inp.addEventListener('change', () => {
      const sel = new Set([...card.querySelectorAll('.opt input:checked')].map((i) => i.value));
      if (multi && sel.size > q.pick) {
        // keep the newest choice, drop the oldest so the count never exceeds what is asked
        inp.checked = false;
        sel.delete(inp.value);
      }
      card.querySelectorAll('.opt').forEach((o) => o.classList.toggle('sel', sel.has(o.dataset.letter)));
      onChange(sel);
    });
  });
}

/** Keyboard: A–F or 1–6 toggles an option. Returns true if handled. */
export function keyToOption(card, q, e) {
  const k = e.key.toUpperCase();
  let letter = null;
  if (/^[A-F]$/.test(k)) letter = k;
  else if (/^[1-6]$/.test(k)) letter = 'ABCDEF'[+k - 1];
  if (!letter || !q.options[letter]) return false;
  const inp = card.querySelector(`.opt[data-letter="${letter}"] input`);
  if (!inp || inp.disabled) return false;
  if (inp.type === 'radio') inp.checked = true; else inp.checked = !inp.checked;
  inp.dispatchEvent(new Event('change'));
  inp.focus({ preventScroll: true });
  return true;
}

/** Reveal answers on an existing card (practice mode). */
export function reveal(card, q, ex, chosen) {
  card.querySelector('.q-stem').innerHTML = highlight(stemText(q), q.clues, true);
  const list = card.querySelector('.opts');
  list.classList.add('done');
  card.querySelectorAll('.opt').forEach((o) => {
    const l = o.dataset.letter;
    const right = q.answer.includes(l);
    const picked = chosen.has(l);
    o.querySelector('input').disabled = true;
    o.classList.remove('sel');
    if (right) o.classList.add('right');
    else if (picked) o.classList.add('wrong');
    const tag = right ? (picked ? 'Your answer · correct' : 'Correct answer') : picked ? 'Your answer' : '';
    if (tag) o.insertAdjacentHTML('beforeend', `<span class="tag">${tag}</span>`);
  });
  card.querySelector('.fb-slot').innerHTML = feedbackHTML(q, ex, chosen);
}
