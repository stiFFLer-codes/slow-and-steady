import { esc, md, icon } from '../lib.js';
import { loadExam } from '../data.js';

export default async function sheet({ examKey, main, setTitle }) {
  const ex = await loadExam(examKey);
  setTitle(`Cheat sheet · ${ex.meta.code}`);
  const n = ex.notes;

  const domainSections = ex.meta.domains.map((d) => {
    const tasks = d.tasks.map((t) => {
      const note = ex.noteTask[t.id];
      const clues = (note?.blocks || []).filter((b) => b.type === 'clues').flatMap((b) => b.items || []);
      if (!clues.length) return '';
      return `<h3>${t.id} ${esc(t.name)}</h3><ul>${clues.map(([c, a]) => `<li>${md(c)} → <b>${md(a)}</b></li>`).join('')}</ul>`;
    }).join('');
    return `<section><h2><span class="n">${d.n}</span>${esc(d.name)} <span class="muted small mono">${d.weight}%</span></h2>${tasks}</section>`;
  }).join('');

  main.innerHTML = `<div class="sheet-page">
    <div class="spread no-print">
      <a class="link small" href="#/${ex.key}">← ${esc(ex.meta.name)} overview</a>
      <button class="btn small" id="printBtn">${icon('print')} Print or save as PDF</button>
    </div>
    <header style="margin-top:var(--s-4)">
      <p class="eyebrow accent">${esc(ex.meta.code)} · One-page cheat sheet</p>
      <h1 style="font-size:var(--fs-2xl)">${esc(ex.meta.fullName)}</h1>
      <p class="muted small">${ex.meta.format.questions} questions · ${ex.meta.format.minutes} min · pass ${ex.meta.format.pass}/1000 · Field Notes, a free community project</p>
    </header>
    <div class="sheet-cols">
      ${domainSections}
      <section><h2>Easy to mix up</h2><ul>${(n.pairs || []).map((p) => `<li><b>${md(p.a)}</b> vs <b>${md(p.b)}</b>: ${md(p.rule)}</li>`).join('')}</ul></section>
      <section><h2>Traps</h2><ul>${(n.traps || []).map((t) => `<li><b>${md(t.t)}</b>: ${md(t.x)}</li>`).join('')}</ul></section>
      <section><h2>On exam day</h2><ul>${(n.examday || []).map((t) => `<li>${md(t)}</li>`).join('')}</ul></section>
    </div>
  </div>`;
  main.querySelector('#printBtn').addEventListener('click', () => window.print());
}
