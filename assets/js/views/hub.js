import { esc, md, icon, pct, plural } from '../lib.js';
import { store } from '../store.js';
import { loadExam, stats, readiness, minutesFor } from '../data.js';

function nextStep(ex) {
  const k = ex.key;
  const tasks = ex.tasks;
  const firstUnread = tasks.findIndex((t) => !store.isRead(k, t.id));
  if (firstUnread >= 0) {
    const prev = tasks[firstUnread - 1];
    if (prev) {
      const s = stats(k, ex.byTask[prev.id] || []);
      if (s.seen < Math.min(5, s.total)) {
        return { kicker: 'Next step', title: `Practise ${prev.id} · ${prev.name}`, meta: `10 questions on the task you just read`, href: `#/${k}/practice?t=${prev.id}`, cta: 'Start 10 questions' };
      }
    }
    const t = tasks[firstUnread];
    const fresh = firstUnread === 0 && !store.started(k);
    return {
      kicker: fresh ? 'Start here' : 'Continue',
      title: `${t.id} · ${t.name}`,
      meta: `Domain ${t.domain}: ${t.domainName} · about ${minutesFor(ex, t.id)} minutes`,
      href: `#/${k}/notes/${t.id}`,
      cta: fresh ? 'Read the first page' : 'Keep reading',
    };
  }
  const due = store.due(k).length;
  if (due >= 5) return { kicker: 'Next step', title: `Revisit ${plural(due, 'question')} you missed`, meta: 'Spaced review brings mistakes back until they stick', href: `#/${k}/review`, cta: 'Review mistakes' };
  if (!store.exam(k).mocks.length) return { kicker: 'You have read everything', title: 'Take a half-size mock exam', meta: 'Timed, no feedback until the end. A calm first check.', href: `#/${k}/mock`, cta: 'Open mock exam' };
  const weakest = ex.meta.domains.map((d) => ({ d, r: readiness(ex, d.n) })).sort((a, b) => a.r - b.r)[0].d;
  return { kicker: 'Next step', title: `Strengthen Domain ${weakest.n}: ${weakest.name}`, meta: 'Your lowest readiness right now', href: `#/${ex.key}/practice?d=${weakest.n}`, cta: 'Practise 10 questions' };
}

export default async function hub({ examKey, main, setTitle }) {
  const ex = await loadExam(examKey);
  const m = ex.meta;
  setTitle(`${m.name} (${m.code})`);
  const n = nextStep(ex);
  const doms = m.domains.map((d) => ({ d, r: readiness(ex, d.n), s: stats(ex.key, ex.byDomain[d.n] || []), read: d.tasks.filter((t) => store.isRead(ex.key, t.id)).length }));
  const mocks = store.exam(ex.key).mocks;
  const best = mocks.length ? Math.max(...mocks.map((x) => x.score)) : null;
  const overall = Math.round(doms.reduce((a, x) => a + x.r * x.d.weight, 0) / 100);
  const plan = store.pref(`plan-${ex.key}`, '4w');
  const plans = ex.notes.plans || {};

  const stops = doms.map(({ d, r }, i) => `<a class="stop ${r >= 80 ? 'done' : ''}" href="#/${ex.key}/notes/d${d.n}" style="--p:${r}">
      <span class="stop-dot">${d.n}</span>
      <span class="stop-name">${esc(d.name)}</span>
      <span class="stop-meta">${d.weight}% of exam · ${r}% ready</span>
    </a>`).join('') + `<a class="stop mock" href="#/${ex.key}/mock"><span class="stop-dot">${icon('clock')}</span><span class="stop-name">Mock exam</span><span class="stop-meta">${best != null ? `best ${best}` : `${m.format.questions} Qs · ${m.format.minutes} min`}</span></a>`;

  main.innerHTML = `
  <header class="hub-head">
    <div>
      <p class="eyebrow accent reveal" style="--i:0">${esc(m.level)} · ${esc(m.code)}</p>
      <h1 class="reveal" style="--i:1">${esc(m.name)}</h1>
      <p class="lede reveal" style="--i:2">${esc(m.tagline)}</p>
      ${m.versionNote ? `<p class="version-note reveal" style="--i:3">${esc(m.versionNote)}</p>` : ''}
      <dl class="facts reveal" style="--i:3;margin-top:var(--s-5)">
        <div><dt>Questions</dt><dd>${m.format.questions}</dd></div>
        <div><dt>Time</dt><dd>${m.format.minutes} min</dd></div>
        <div><dt>Passing score</dt><dd>${m.format.pass}</dd></div>
        <div><dt>Fee</dt><dd>${esc(m.format.fee)}</dd></div>
      </dl>
    </div>
    <div class="next reveal" style="--i:4">
      <span class="eyebrow accent">${esc(n.kicker)}</span>
      <h2>${esc(n.title)}</h2>
      <p class="meta">${esc(n.meta)}</p>
      <div class="row"><a class="btn primary" href="${n.href}">${esc(n.cta)} ${icon('arrow')}</a><a class="btn quiet small" href="#/${ex.key}/notes">or browse all notes</a></div>
    </div>
  </header>

  <section class="section reveal" style="--i:5" aria-labelledby="route-h">
    <div class="section-head"><h2 id="route-h" style="font-size:var(--fs-xl)">Your route</h2><p class="muted small">Overall readiness <strong class="mono">${overall}%</strong> · based on notes read, questions tried and accuracy</p></div>
    <nav class="route" aria-label="Domains"><span class="route-fill" id="routeFill"></span>${stops}</nav>
  </section>

  <div class="hub-grid">
    <section aria-labelledby="dom-h">
      <div class="section-head"><h2 id="dom-h">Domains</h2><a class="link small" href="#/${ex.key}/practice">Practice settings</a></div>
      <ol class="domains">${doms.map(({ d, s, read }) => `<li class="dom">
        <span class="dom-n">${d.n}</span>
        <a class="dom-name" href="#/${ex.key}/notes/d${d.n}" style="text-decoration:none">${esc(d.name)}</a>
        <span class="dom-meta"><span>${d.weight}% of scored content</span><span>${plural(d.tasks.length, 'task')}</span><span>${(ex.byDomain[d.n] || []).length} questions</span></span>
        <div class="dom-bars">
          <div><label>Notes read ${read}/${d.tasks.length}</label><div class="bar"><i style="--v:${pct(read, d.tasks.length)}"></i></div></div>
          <div><label>${s.seen ? `Accuracy ${s.acc}% of ${s.seen}` : 'Not practised yet'}</label><div class="bar ${s.acc != null && s.acc < 60 ? 'bad' : s.acc != null && s.acc >= 80 ? 'ok' : ''}"><i style="--v:${s.acc || 0}"></i></div></div>
        </div>
      </li>`).join('')}</ol>
    </section>

    <aside class="side-stack">
      ${plans['2w'] || plans['4w'] ? `<section>
        <div class="spread"><h2 style="font-size:var(--fs-xl)">Study plan</h2>
          <div class="seg" role="group" aria-label="Plan length">${['2w', '4w'].filter((p) => plans[p]).map((p) => `<button data-plan="${p}" aria-pressed="${plan === p}">${p === '2w' ? '2 weeks' : '4 weeks'}</button>`).join('')}</div></div>
        <ol class="plan" id="planList"></ol>
      </section>` : ''}
      <section>
        <h2 style="font-size:var(--fs-xl)">On exam day</h2>
        <ul class="tactics">${(ex.notes.examday || []).map((t) => `<li>${md(t)}</li>`).join('')}</ul>
      </section>
      <section class="card sunk">
        <h2 style="font-size:var(--fs-lg)">Handy extras</h2>
        <ul class="tactics" style="list-style:none;padding:0">
          <li>${icon('print').replace('<svg', '<svg style="width:16px;height:16px;display:inline;vertical-align:-3px;margin-right:6px"')}<a class="link" href="#/${ex.key}/sheet">One-page cheat sheet</a> to print or save as PDF</li>
          <li>${icon('cards').replace('<svg', '<svg style="width:16px;height:16px;display:inline;vertical-align:-3px;margin-right:6px"')}<a class="link" href="#/${ex.key}/review?tab=cards">Clue flashcards</a> for spare minutes</li>
          <li><a class="link ext" href="${esc(m.guide)}" target="_blank" rel="noopener">Official exam guide</a></li>
        </ul>
      </section>
    </aside>
  </div>`;

  const renderPlan = (p) => {
    const list = main.querySelector('#planList');
    if (list) list.innerHTML = (plans[p] || []).map((s) => `<li><b>${esc(s.when)}</b><span>${md(s.do)}</span></li>`).join('');
  };
  renderPlan(plans[plan] ? plan : '4w');
  main.querySelectorAll('[data-plan]').forEach((b) => b.addEventListener('click', () => {
    store.setPref(`plan-${ex.key}`, b.dataset.plan);
    main.querySelectorAll('[data-plan]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderPlan(b.dataset.plan);
  }));

  // animate the route fill to overall progress through the domain stops
  requestAnimationFrame(() => {
    const fill = main.querySelector('#routeFill');
    if (!fill) return;
    const vertical = matchMedia('(max-width: 760px)').matches;
    const doneStops = doms.filter((x) => x.r >= 80).length;
    const frac = Math.min(1, (doneStops + (doms[doneStops]?.r || 0) / 100) / doms.length);
    const route = main.querySelector('.route');
    const span = vertical ? route.clientHeight - 44 : route.clientWidth - 44;
    setTimeout(() => { if (vertical) fill.style.height = `${span * frac}px`; else fill.style.width = `${span * frac}px`; }, 250);
  });
}
