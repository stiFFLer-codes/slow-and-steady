import { esc, md, icon, plural } from '../lib.js';
import { store } from '../store.js';
import { loadExam, minutesFor } from '../data.js';

export function renderBlock(b) {
  const title = b.title ? `<h2 class="blk-title">${md(b.title)}</h2>` : '';
  switch (b.type) {
    case 'clues':
      return `<section class="blk">${title || '<h2 class="blk-title">Spot it in a question</h2>'}<ul class="clues">${(b.items || []).map(([c, a]) => `<li><span class="c"><mark class="hl">${md(c)}</mark></span><span class="arr" aria-hidden="true">→</span><span class="a">${md(a)}</span></li>`).join('')}</ul></section>`;
    case 'table':
      return `<section class="blk">${title}<div class="tbl-wrap"><table class="tbl"><thead><tr>${(b.head || []).map((h) => `<th scope="col">${md(h)}</th>`).join('')}</tr></thead><tbody>${(b.rows || []).map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
    case 'pair':
      return `<section class="blk"><h2 class="blk-title">Easy to mix up</h2><div class="pair">
        <div class="pair-side"><h3>${md(b.a)}</h3>${b.ta ? `<p>${md(b.ta)}</p>` : ''}</div>
        <div class="pair-side"><h3>${md(b.b)}</h3>${b.tb ? `<p>${md(b.tb)}</p>` : ''}</div>
        <p class="pair-rule"><b>Rule</b>${md(b.rule)}</p></div></section>`;
    case 'list':
      return `<section class="blk">${title}<ul class="listblk">${(b.items || []).map((i) => `<li>${md(i)}</li>`).join('')}</ul></section>`;
    case 'remember':
      return `<div class="blk margin-note remember" role="note"><span class="lbl">Remember</span>${md(b.text)}</div>`;
    case 'trap':
      return `<div class="blk margin-note trap" role="note"><span class="lbl">Trap</span>${md(b.text)}</div>`;
    default:
      return '';
  }
}

function tocHTML(ex, currentTask) {
  return ex.meta.domains.map((d) => `<div class="toc-dom">
    <a href="#/${ex.key}/notes/d${d.n}"><span class="mono" style="color:var(--accent);margin-right:6px">${d.n}</span>${esc(d.name)}</a>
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
    ? `<p class="eyebrow accent reveal" style="--i:0"><a href="#/${ex.key}/notes" style="text-decoration:none">← All notes</a></p>
       <h1 class="reveal" style="--i:1"><span style="font-style:italic;color:var(--accent);font-weight:400">${doms[0].n}</span> ${esc(doms[0].name)}</h1>
       <p class="lede reveal" style="--i:2">${md(ex.noteDomain[doms[0].n]?.intro || '')}</p>
       <p class="muted small reveal" style="--i:2;margin-top:var(--s-3)">${doms[0].weight}% of scored content · ${plural(doms[0].tasks.length, 'task')} · ${(ex.byDomain[doms[0].n] || []).length} practice questions</p>`
    : `<p class="eyebrow accent reveal" style="--i:0">${esc(ex.meta.code)} · Notes</p>
       <h1 class="reveal" style="--i:1">The notebook</h1>
       <p class="lede reveal" style="--i:2">${md(ex.notes.intro || '')}</p>
       <p class="muted small reveal" style="--i:2;margin-top:var(--s-3)">${ex.tasks.length} short pages, about ${Math.round(mins / 5) * 5} minutes in total · ${readCount} read so far</p>`;
  return `<div class="notes-index">${head}
    ${doms.map((d, i) => `<section class="domblock reveal" style="--i:${i + 3}">
      ${onlyDomain ? '' : `<h2><span class="n">${d.n}</span><a href="#/${ex.key}/notes/d${d.n}" style="text-decoration:none">${esc(d.name)}</a></h2><p>${md(ex.noteDomain[d.n]?.intro || '')}</p>`}
      <ul class="tasklist">${d.tasks.map((t) => taskRow(ex, t)).join('')}</ul>
      ${onlyDomain ? `<div class="row" style="margin-top:var(--s-5)"><a class="btn primary" href="#/${ex.key}/notes/${d.tasks[0].id}">Start with ${d.tasks[0].id}</a><a class="btn ghost" href="#/${ex.key}/practice?d=${d.n}">Practise this domain</a></div>` : ''}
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
  if (!t || !n) { main.innerHTML = `<div class="empty"><h3>No notes for “${esc(id)}”</h3><p>That task is not in this exam.</p><a class="btn" href="#/${ex.key}/notes">All notes</a></div>`; return; }
  setTitle(`${t.id} ${t.name} · ${ex.meta.code}`);

  const i = ex.tasks.findIndex((x) => x.id === id);
  const prev = ex.tasks[i - 1], next = ex.tasks[i + 1];
  const qn = (ex.byTask[id] || []).length;
  const read = store.isRead(ex.key, id);
  const posInDomain = ex.meta.domains.find((d) => d.n === t.domain).tasks.findIndex((x) => x.id === id) + 1;
  const domTasks = ex.meta.domains.find((d) => d.n === t.domain).tasks.length;

  main.innerHTML = `<div class="notes-layout">
    <nav class="toc" aria-label="Notes contents">${tocHTML(ex, id)}</nav>
    <div>
      <div class="toc-mobile no-print" style="margin-bottom:var(--s-5)"><button class="btn ghost small" id="tocBtn" aria-haspopup="dialog">${icon('menu')} Contents</button><span class="muted small">Domain ${t.domain} · page ${posInDomain} of ${domTasks}</span></div>
      <article class="page margined">
        <span class="in-margin task-id reveal" style="--i:0">${t.id}</span>
        <p class="eyebrow reveal" style="--i:0"><a href="#/${ex.key}/notes/d${t.domain}" style="text-decoration:none">Domain ${t.domain} · ${esc(t.domainName)}</a></p>
        <h1 class="reveal" style="--i:1;margin-top:var(--s-2)">${esc(t.name)}</h1>
        ${n.summary ? `<p class="summary reveal" style="--i:2">${md(n.summary)}</p>` : ''}
        <div class="page-tools reveal" style="--i:2"><span>${n.minutes || 5} min read</span><span aria-hidden="true">·</span><span>${plural(qn, 'practice question')}</span>${read ? '<span aria-hidden="true">·</span><span class="pill ok">Read</span>' : ''}</div>
        <div class="reveal" style="--i:3">${n.blocks.map(renderBlock).join('')}</div>
        <div class="page-end">
          <div class="row">
            <a class="btn primary" href="#/${ex.key}/practice?t=${id}" id="practiseBtn">${icon('pencil')} Practise this task${qn ? ` (${Math.min(10, qn)})` : ''}</a>
            <button class="btn ghost" id="readBtn" aria-pressed="${read}">${read ? `${icon('check')} Read` : 'Mark as read'}</button>
          </div>
          <nav class="pager" aria-label="Previous and next page">
            ${prev ? `<a href="#/${ex.key}/notes/${prev.id}"><small>← ${prev.id}</small><span>${esc(prev.name)}</span></a>` : '<span></span>'}
            ${next ? `<a class="next-link" href="#/${ex.key}/notes/${next.id}" id="nextLink"><small>${next.id} →</small><span>${esc(next.name)}</span></a>` : `<a class="next-link" href="#/${ex.key}/mock"><small>Finished the notebook →</small><span>Try a mock exam</span></a>`}
          </nav>
        </div>
      </article>
    </div>
  </div>`;

  const readBtn = main.querySelector('#readBtn');
  readBtn.addEventListener('click', () => {
    const on = !store.isRead(ex.key, id);
    store.markRead(ex.key, id, on);
    readBtn.setAttribute('aria-pressed', String(on));
    readBtn.innerHTML = on ? `${icon('check')} Read` : 'Mark as read';
    main.querySelector('.toc a[aria-current="page"] .tick').textContent = on ? '✓' : '';
  });
  // moving on counts as having read the page
  main.querySelector('#practiseBtn').addEventListener('click', () => store.markRead(ex.key, id, true));
  main.querySelector('#nextLink')?.addEventListener('click', () => store.markRead(ex.key, id, true));

  main.querySelector('#tocBtn').addEventListener('click', () => {
    const dlg = document.createElement('dialog');
    dlg.setAttribute('aria-label', 'Notes contents');
    dlg.innerHTML = `<div class="drawer"><div class="spread" style="margin-bottom:var(--s-4)"><strong>Contents</strong><button class="icon-btn" aria-label="Close">${icon('x')}</button></div><nav>${tocHTML(ex, id)}</nav></div>`;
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
