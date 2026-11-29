import { esc, md, icon, pct, plural } from '../lib.js';
import { store } from '../store.js';
import { loadExam, stats, readiness, minutesFor } from '../data.js';
import { mountPath } from '../ui/path.js';
import { runTour, mountAsk } from '../ui/sensei.js';
import { tourLines, tipFor, rankFor } from '../ui/sensei-lines.js';

function nextStep(ex) {
  const k = ex.key;
  const tasks = ex.tasks;
  const firstUnread = tasks.findIndex((t) => !store.isRead(k, t.id));
  if (firstUnread >= 0) {
    const prev = tasks[firstUnread - 1];
    if (prev) {
      const s = stats(k, ex.byTask[prev.id] || []);
      if (s.seen < Math.min(5, s.total)) {
        return { kicker: 'Next step', title: `Practise ${prev.id} · ${prev.name}`, meta: '10 questions on the page you just read', href: `#/${k}/practice?t=${prev.id}`, cta: 'Start 10 questions' };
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
  if (!store.exam(k).mocks.length) return { kicker: 'You have read every page', title: 'Try a half-size mock exam', meta: 'Timed, with no feedback until the end. A calm first look at the summit.', href: `#/${k}/mock`, cta: 'Open mock exam' };
  const weakest = ex.meta.domains.map((d) => ({ d, r: readiness(ex, d.n) })).sort((a, b) => a.r - b.r)[0].d;
  return { kicker: 'Next step', title: `Steady Domain ${weakest.n}: ${weakest.name}`, meta: 'Your lowest readiness right now', href: `#/${ex.key}/practice?d=${weakest.n}`, cta: 'Practise 10 questions' };
}

export default async function hub({ examKey, main, setTitle, onLeave }) {
  const ex = await loadExam(examKey);
  const m = ex.meta;
  setTitle(`${m.name} (${m.code})`);
  const n = nextStep(ex);
  const doms = m.domains.map((d) => ({ d, r: readiness(ex, d.n), s: stats(ex.key, ex.byDomain[d.n] || []), read: d.tasks.filter((t) => store.isRead(ex.key, t.id)).length }));
  const mocks = store.exam(ex.key).mocks;
  const best = mocks.length ? Math.max(...mocks.map((x) => x.score)) : null;
  const overall = Math.round(doms.reduce((a, x) => a + x.r * x.d.weight, 0) / 100);
  const rank = rankFor(overall);
  const plan = store.pref(`plan-${ex.key}`, '4w');
  const plans = ex.notes.plans || {};

  main.innerHTML = `
  <header class="hub-head">
    <div>
      <span class="kicker reveal" style="--i:0">${esc(m.level)} · ${esc(m.code)}</span>
      <h1 class="reveal" style="--i:1">${esc(m.name)}</h1>
      <p class="lede reveal" style="--i:2">${esc(m.tagline)}</p>
      ${m.versionNote ? `<p class="version-note reveal" style="--i:3">${esc(m.versionNote)}</p>` : ''}
      <dl class="facts reveal" style="--i:3;margin-top:var(--s-5)">
        <div><dt>questions</dt><dd>${m.format.questions}</dd></div>
        <div><dt>minutes</dt><dd>${m.format.minutes}</dd></div>
        <div><dt>to pass</dt><dd>${m.format.pass}</dd></div>
        <div><dt>exam fee</dt><dd>${esc(m.format.fee)}</dd></div>
      </dl>
    </div>
    <div class="next reveal" style="--i:4" id="next">
      <span class="kicker">${esc(n.kicker)}</span>
      <h2>${esc(n.title)}</h2>
      <p class="meta">${esc(n.meta)}</p>
      <div class="row"><a class="btn primary" href="${n.href}">${esc(n.cta)} ${icon('arrow')}</a><a class="btn quiet small" href="#/${ex.key}/notes">or browse all notes</a></div>
    </div>
  </header>

  <section class="section reveal" style="--i:5;margin-top:var(--s-7)" aria-labelledby="path-h">
    <div class="pathcard" id="path">
      <span class="stars"></span>
      <div class="path-top">
        <h2 id="path-h" style="font-size:var(--fs-xl)">Your path</h2>
        <span class="rank" title="Overall readiness, from notes read, questions tried and accuracy"><b>${overall}%</b><span><strong>${esc(rank.name)}</strong> · ${esc(rank.note)}</span></span>
      </div>
      <div id="pathHost"></div>
    </div>
  </section>

  <div class="hub-grid">
    <section aria-labelledby="dom-h">
      <div class="section-head"><h2 id="dom-h">Domains</h2><a class="link small" href="#/${ex.key}/practice">Practice settings</a></div>
      <ol class="domains">${doms.map(({ d, s, read }) => `<li class="dom">
        <span class="dom-n">${d.n}</span>
        <a class="dom-name" href="#/${ex.key}/notes/d${d.n}">${esc(d.name)}</a>
        <span class="dom-meta"><span class="pill accent">${d.weight}% of exam</span><span class="pill">${plural(d.tasks.length, 'page')}</span><span class="pill">${(ex.byDomain[d.n] || []).length} questions</span></span>
        <div class="dom-bars">
          <div><label>Pages read ${read}/${d.tasks.length}</label><div class="bar"><i style="--v:${pct(read, d.tasks.length)}"></i></div></div>
          <div><label>${s.seen ? `Accuracy ${s.acc}% of ${s.seen}` : 'Not practised yet'}</label><div class="bar ${s.acc != null && s.acc < 60 ? 'bad' : s.acc != null && s.acc >= 80 ? 'ok' : ''}"><i style="--v:${s.acc || 0}"></i></div></div>
        </div>
      </li>`).join('')}</ol>
    </section>

    <aside class="side-stack">
      ${plans['2w'] || plans['4w'] ? `<section class="side-card">
        <div class="spread"><h2>Study plan</h2>
          <div class="seg" role="group" aria-label="Plan length">${['2w', '4w'].filter((p) => plans[p]).map((p) => `<button data-plan="${p}" aria-pressed="${plan === p}">${p === '2w' ? '2 weeks' : '4 weeks'}</button>`).join('')}</div></div>
        <ol class="plan" id="planList"></ol>
      </section>` : ''}
      <section class="side-card">
        <h2>On exam day</h2>
        <ul class="tactics">${(ex.notes.examday || []).map((t) => `<li>${md(t)}</li>`).join('')}</ul>
      </section>
      <section class="side-card">
        <h2>Handy extras</h2>
        <ul class="extras">
          <li><a href="#/${ex.key}/sheet">${icon('print')} One-page cheat sheet to print or save</a></li>
          <li><a href="#/${ex.key}/review?tab=cards">${icon('cards')} Clue flashcards for spare minutes</a></li>
          <li><a href="${esc(m.guide)}" target="_blank" rel="noopener">${icon('mountain')} Official exam guide ↗</a></li>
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

  onLeave(mountPath(main.querySelector('#pathHost'), ex, doms, { best }));

  // Master Gui: a welcome tour on the first visit, and an "Ask" button after that.
  const firstTask = ex.tasks[0];
  let stopTour = null;
  const tour = () => {
    stopTour = runTour(tourLines(ex, firstTask), {
      beginLabel: `Begin with ${firstTask.id}`,
      onBegin: () => { store.setPref(`intro-${ex.key}`, Date.now()); location.hash = `#/${ex.key}/notes/${firstTask.id}`; },
      onClose: () => store.setPref(`intro-${ex.key}`, Date.now()),
    });
  };
  const weakest = () => {
    const tried = doms.filter((x) => x.s.seen >= 5);
    if (!tried.length) return null;
    const w = tried.sort((a, b) => (a.s.acc ?? 100) - (b.s.acc ?? 100))[0];
    return w.s.acc < 75 ? w.d : null;
  };
  onLeave(mountAsk({ tip: () => tipFor(ex, weakest(), store.started(ex.key)), onReplay: tour }));
  if (!store.pref(`intro-${ex.key}`, 0)) {
    const t = setTimeout(tour, 650);
    onLeave(() => clearTimeout(t));
  }
  onLeave(() => stopTour?.());
}
