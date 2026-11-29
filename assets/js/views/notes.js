import { esc, md, icon, plural } from '../lib.js';
import { store } from '../store.js';
import { loadExam, minutesFor } from '../data.js';

export function renderBlock(b) {
  const title = b.title ? `<h2 class="blk-title">${md(b.title)}</h2>` : '';
  switch (b.type) {
    case 'clues':
      return `<section class="blk">${title || '<h2 class="blk-title">Spot it in a question</h2>'}<ul class="cluecards">${(b.items || []).map(([c, a]) => `<li><span class="see">“${md(c)}”</span><span class="think">${md(a)}</span></li>`).join('')}</ul></section>`;
    case 'table':
      return `<section class="blk">${title}<div class="tbl-wrap"><table class="tbl"><thead><tr>${(b.head || []).map((h) => `<th scope="col">${md(h)}</th>`).join('')}</tr></thead><tbody>${(b.rows || []).map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
    case 'pair':
      return `<section class="blk"><h2 class="blk-title">This or that?</h2><div class="pair">
        <div class="pair-side"><h3>${md(b.a)}</h3>${b.ta ? `<p>${md(b.ta)}</p>` : ''}</div>
        <span class="pair-vs" aria-hidden="true">VS</span>
        <div class="pair-side"><h3>${md(b.b)}</h3>${b.tb ? `<p>${md(b.tb)}</p>` : ''}</div>
        <p class="pair-rule"><b>The rule</b><span>${md(b.rule)}</span></p></div></section>`;
    case 'list':
      return `<section class="blk">${title}<ul class="listblk">${(b.items || []).map((i) => `<li>${md(i)}</li>`).join('')}</ul></section>`;
    case 'remember':
      return `<div class="blk callout" role="note"><span class="ic">${icon('bulb')}</span><div><span class="lbl">Remember</span>${md(b.text)}</div></div>`;
    case 'trap':
      return `<div class="blk callout trap" role="note"><span class="ic">${icon('alert')}</span><div><span class="lbl">Watch out</span>${md(b.text)}</div></div>`;
    default:
      return '';
  }
}

function tocHTML(ex, currentTask) {
  return ex.meta.domains.map((d) => `<div class="toc-dom">
    <a href="#/${ex.key}/notes/d${d.n}"><span class="n">${d.n}</span>${esc(d.name)}</a>
    <ul>${d.tasks.map((t) => `<li><a href="#/${ex.key}/notes/${t.id}" ${t.id === currentTask ? 'aria-current="page"' : ''}><span class="taskcode">${t.id}</span><span>${esc(t.name)}</span><span class="tick">${store.isRead(ex.key, t.id) ? '✓' : ''}</span></a></li>`).join('')}</ul>
  </div>`).join('');
}

function taskRow(ex, t) {
  const read = store.isRead(ex.key, t.id);
  return `<li><a href="#/${ex.key}/notes/${t.id}"><span class="taskcode">${t.id}</span><span class="t">${esc(t.name)}</span><span class="m ${read ? 'read' : ''}">${read ? '✓ Read' : `${minutesFor(ex, t.id)} min`}</span></a></li>`;
}

function indexView(ex, onlyDomain) {
  const doms = ex.meta.domains.filter((d) => !onlyDomain || d.n === onlyDomain);
  const readCount = ex.tasks.filter((t) => store.isRead(ex.key, t.id)).length;
  const mins = ex.tasks.reduce((a, t) => a + minutesFor(ex, t.id), 0);
  const head = onlyDomain
    ? `<a class="kicker reveal" style="--i:0;text-decoration:none" href="#/${ex.key}/notes">All notes</a>
       <h1 class="reveal" style="--i:1;margin-top:var(--s-3)">Domain ${doms[0].n}: ${esc(doms[0].name)}</h1>
       <p class="lede reveal" style="--i:2;margin-top:var(--s-3)">${md(ex.noteDomain[doms[0].n]?.intro || '')}</p>
       <div class="lesson-meta reveal" style="--i:2"><span class="pill accent">${doms[0].weight}% of the exam</span><span class="pill">${plural(doms[0].tasks.length, 'page')}</span><span class="pill">${(ex.byDomain[doms[0].n] || []).length} practice questions</span></div>`
    : `<span class="kicker reveal" style="--i:0">${esc(ex.meta.code)} · Notes</span>
       <h1 class="reveal" style="--i:1;margin-top:var(--s-3)">Notes, one stone at a time</h1>
       <p class="lede reveal" style="--i:2;margin-top:var(--s-3)">${md(ex.notes.intro || '')}</p>
       <div class="lesson-meta reveal" style="--i:2"><span class="pill accent">${ex.tasks.length} short pages</span><span class="pill">about ${Math.round(mins / 5) * 5} minutes in total</span><span class="pill">${readCount} read so far</span></div>`;
  return `<div class="notes-index">${head}
    ${doms.map((d, i) => `<section class="domblock reveal" style="--i:${i + 3}">
      ${onlyDomain ? '' : `<h2><span class="n">${d.n}</span><a href="#/${ex.key}/notes/d${d.n}" style="text-decoration:none">${esc(d.name)}</a></h2><p>${md(ex.noteDomain[d.n]?.intro || '')}</p>`}
      <ul class="tasklist">${d.tasks.map((t) => taskRow(ex, t)).join('')}</ul>
      ${onlyDomain ? `<div class="row" style="margin-top:var(--s-5)"><a class="btn primary" href="#/${ex.key}/notes/${d.tasks[0].id}">Start with ${d.tasks[0].id} ${icon('arrow')}</a><a class="btn" href="#/${ex.key}/practice?d=${d.n}">Practise this domain</a></div>` : ''}
    </section>`).join('')}
  </div>`;
}

export default async function notes({ examKey, params, main, setTitle, onLeave }) {
  const ex = await loadExam(examKey);
  const id = params[0];

  if (!id || /^d\d$/.test(id)) {
    const dn = id ? +id.slice(1) : null;
    const d = dn ? ex.meta.domains.find((x) => x.n === dn) : null;
    setTitle(d ? `${d.name} · ${ex.meta.code}` : `Notes · ${ex.meta.code}`);
    main.innerHTML = `<div class="notes-layout"><nav class="toc" aria-label="Notes contents">${tocHTML(ex, null)}</nav><div>${indexView(ex, d ? dn : null)}</div></div>`;
    return;
  }

  const t = ex.taskById[id];
  const n = ex.noteTask[id];
  if (!t || !n) { main.innerHTML = `<div class="empty"><h1 style="font-size:var(--fs-xl)">No notes for “${esc(id)}”</h1><p>That page is not part of this exam.</p><a class="btn" href="#/${ex.key}/notes">All notes</a></div>`; return; }
  setTitle(`${t.id} ${t.name} · ${ex.meta.code}`);

  const i = ex.tasks.findIndex((x) => x.id === id);
  const prev = ex.tasks[i - 1], next = ex.tasks[i + 1];
  const qn = (ex.byTask[id] || []).length;
  const read = store.isRead(ex.key, id);
  const dom = ex.meta.domains.find((d) => d.n === t.domain);
  const posInDomain = dom.tasks.findIndex((x) => x.id === id) + 1;

  main.innerHTML = `<div class="notes-layout">
    <nav class="toc" aria-label="Notes contents">${tocHTML(ex, id)}</nav>
    <div class="lesson">
      <div class="toc-mobile no-print"><button class="btn small" id="tocBtn" aria-haspopup="dialog">${icon('menu')} All pages</button><span class="muted small">Domain ${t.domain} · page ${posInDomain} of ${dom.tasks.length}</span></div>
      <header class="lesson-head reveal" style="--i:0">
        <div class="crumb"><span class="taskcode">${t.id}</span><a href="#/${ex.key}/notes/d${t.domain}">Domain ${t.domain} · ${esc(t.domainName)}</a></div>
        <h1>${esc(t.name)}</h1>
        ${n.summary ? `<p class="summary">${md(n.summary)}</p>` : ''}
        <div class="lesson-meta"><span class="pill accent">${n.minutes || 5} min read</span><span class="pill">${plural(qn, 'practice question')}</span>${read ? '<span class="pill ok">✓ Read</span>' : ''}</div>
      </header>
      <div class="reveal" style="--i:2">${n.blocks.map(renderBlock).join('')}</div>
      <div class="lesson-end">
        <div class="row">
          <a class="btn primary" href="#/${ex.key}/practice?t=${id}" id="practiseBtn">${icon('pencil')} Practise this page${qn ? ` (${Math.min(10, qn)})` : ''}</a>
          <button class="btn" id="readBtn" aria-pressed="${read}">${read ? `${icon('check')} Read` : 'Mark as read'}</button>
        </div>
        <nav class="pager" aria-label="Previous and next page">
          ${prev ? `<a href="#/${ex.key}/notes/${prev.id}"><small>← Previous · ${prev.id}</small><span>${esc(prev.name)}</span></a>` : '<span></span>'}
          ${next ? `<a class="next-link" href="#/${ex.key}/notes/${next.id}" id="nextLink"><small>Next · ${next.id} →</small><span>${esc(next.name)}</span></a>` : `<a class="next-link" href="#/${ex.key}/mock"><small>Every page read →</small><span>Climb to the summit</span></a>`}
        </nav>
      </div>
    </div>
  </div>`;

  const readBtn = main.querySelector('#readBtn');
  readBtn.addEventListener('click', () => {
    const on = !store.isRead(ex.key, id);
    store.markRead(ex.key, id, on);
    readBtn.setAttribute('aria-pressed', String(on));
    readBtn.innerHTML = on ? `${icon('check')} Read` : 'Mark as read';
    const tick = main.querySelector('.toc a[aria-current="page"] .tick');
    if (tick) tick.textContent = on ? '✓' : '';
  });
  // moving on counts as having read the page
  main.querySelector('#practiseBtn').addEventListener('click', () => store.markRead(ex.key, id, true));
  main.querySelector('#nextLink')?.addEventListener('click', () => store.markRead(ex.key, id, true));

  main.querySelector('#tocBtn').addEventListener('click', () => {
    const dlg = document.createElement('dialog');
    dlg.setAttribute('aria-label', 'All pages');
    dlg.innerHTML = `<div class="drawer"><div class="spread" style="margin-bottom:var(--s-4)"><strong style="font-family:var(--font-display);font-size:var(--fs-lg)">All pages</strong><button class="icon-btn" aria-label="Close">${icon('x')}</button></div><nav>${tocHTML(ex, id)}</nav></div>`;
    document.body.appendChild(dlg);
    dlg.showModal();
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.querySelector('.icon-btn').addEventListener('click', close);
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('a')) close(); });
    dlg.addEventListener('cancel', () => setTimeout(() => dlg.remove(), 0));
    dlg.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' });
  });
  onLeave(() => document.querySelectorAll('dialog').forEach((d) => { if (d.querySelector('.drawer')) { d.close(); d.remove(); } }));
}
