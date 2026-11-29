import { esc, icon, pct } from '../lib.js';
import { store } from '../store.js';
import { guiSVG } from '../ui/gui-art.js';
import { HOME_LINE } from '../ui/sensei-lines.js';

const INK = { clf: 'ember', aif: 'jade', mla: 'indigo' };

/** A mountain scene for a trailhead card. Taller peak = harder exam. */
function mountain(peak) {
  const top = 150 - peak;
  return `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 112 L44 84 L78 100 L120 70 L158 96 L196 78 L240 98 L300 80 L300 150 L0 150 Z" fill="var(--hill-1)"/>
    <path d="M70 150 L150 ${top} L230 150 Z" fill="var(--accent)" opacity=".9"/>
    <path d="M150 ${top} L230 150 L186 150 Z" fill="#000" opacity=".12"/>
    ${peak > 100 ? `<path d="M150 ${top} L136 ${top + 24} L144 ${top + 20} L150 ${top + 27} L157 ${top + 19} L165 ${top + 24} Z" fill="#fff" opacity=".9"/>` : ''}
    <path d="M104 150 Q 132 ${top + 70} 142 ${top + 34} T 150 ${top + 2}" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="1 7" stroke-linecap="round" opacity=".9"/>
    <path d="M150 ${top} v-18" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M150 ${top - 18} l14 5 -14 5 z" fill="var(--ink)"/>
    <path d="M0 136 C 60 124, 120 140, 180 132 S 260 124, 300 130 L300 150 L0 150 Z" fill="var(--hill-2)"/>
  </svg>`;
}

export default async function home({ reg, main, setTitle }) {
  setTitle('');
  const total = reg.order.reduce((a, k) => a + (reg.exams[k].count || 300), 0);
  const peaks = { Foundational: 70, Associate: 124 };

  const cards = reg.order.map((k, i) => {
    const e = reg.exams[k];
    const st = store.exam(k);
    const answered = Object.keys(st.answers).length;
    const read = Object.keys(st.read).length;
    const tasks = e.domains.reduce((a, d) => a + d.tasks.length, 0);
    const peak = (peaks[e.level] || 70) + (k === 'aif' ? 16 : 0);
    return `<a class="trailhead reveal" style="--i:${i + 3};--accent:var(--${INK[k]});--accent-ink:var(--${INK[k]}-ink);--accent-soft:var(--${INK[k]}-soft)" href="#/${k}">
      <div class="scene">${mountain(peak)}<span class="badge pill accent">${esc(e.level)} · ${esc(e.code)}</span></div>
      <div class="body">
        <h3>${esc(e.name)}</h3>
        <p>${esc(e.tagline)}</p>
        <div class="meta"><span class="pill">${e.format.questions} questions</span><span class="pill">${e.format.minutes} min</span><span class="pill">Pass ${e.format.pass}</span></div>
        ${answered || read
          ? `<div style="margin-top:6px"><div class="spread small muted"><span>${read}/${tasks} pages read · ${answered} answered</span><span>${pct(read, tasks)}%</span></div><div class="bar" style="margin-top:6px"><i style="--v:${pct(read, tasks)}"></i></div></div>`
          : `<p class="small muted">About ${esc(e.prepWeeks)} weeks at a calm pace</p>`}
        <span class="go">${answered || read ? 'Continue this path' : 'Start this path'} ${icon('arrow')}</span>
      </div>
    </a>`;
  }).join('');

  main.innerHTML = `
  <section class="hero">
    <div>
      <span class="kicker reveal" style="--i:0">Free, open-source AWS certification prep</span>
      <h1 class="display reveal" style="--i:1">Slow, steady, <span class="tint">certified.</span></h1>
      <p class="lede reveal" style="--i:2">Calm notes, ${total.toLocaleString()} practice questions and a patient tortoise sensei for three AWS certifications. No sign-up, no ads, nothing to install. Your progress stays in this browser.</p>
      <div class="row hero-cta reveal" style="--i:3">
        <button class="btn primary" data-scroll="pick">Choose your path ${icon('arrow')}</button>
        <button class="btn" data-scroll="how">How it works</button>
      </div>
    </div>
    <figure class="dawn reveal" style="--i:2;--gui-scarf:var(--ember)" aria-label="Master Gui, the tortoise sensei, standing on a hill at dawn">
      <span class="stars"></span>
      <span class="path-sun"></span>
      <svg class="hills" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 26 L14 14 L26 22 L42 6 L58 20 L72 10 L86 18 L100 8 L100 60 L0 60 Z" fill="var(--hill-1)"/>
        <path d="M0 38 C 18 28, 34 36, 50 31 S 82 24, 100 30 L100 60 L0 60 Z" fill="var(--hill-2)"/>
        <path d="M0 50 C 22 42, 44 52, 66 46 S 90 42, 100 46 L100 60 L0 60 Z" fill="var(--hill-3)"/>
      </svg>
      <div class="gui-stand">${guiSVG({ label: 'Master Gui' })}</div>
      <div class="bubble"><div class="who">Master Gui</div><p class="say">${esc(HOME_LINE)}</p></div>
    </figure>
  </section>

  <section class="section" id="pick">
    <div class="section-head"><h2 class="reveal" style="--i:2">Choose your path</h2><p class="muted small">Each exam is its own trail. Switch any time.</p></div>
    <div class="trailheads">${cards}</div>
  </section>

  <section class="section split">
    <div id="how">
      <h2>How it works</h2>
      <ol class="steps3" style="margin-top:var(--s-5);grid-template-columns:1fr">
        <li><h3>Read one page</h3><p>Notes follow the official exam guide, domain by domain and task by task. Each page takes about five minutes.</p></li>
        <li><h3>Practise ten questions</h3><p>Short sessions on what you just read. Every answer explains why, names the trap, and lights up the words that gave it away.</p></li>
        <li><h3>Climb to the summit</h3><p>When the stones feel solid, take a mock exam: full length and timed, or half size for a calm check-in.</p></li>
      </ol>
    </div>
    <div>
      <h2>Not sure where to start?</h2>
      <div class="chooser" style="margin-top:var(--s-5)">
        <a href="#/clf" style="--accent:var(--ember);--accent-ink:var(--ember-ink);--accent-soft:var(--ember-soft)"><span class="dot"></span><span class="if">I am new to AWS or the cloud</span><span class="go">${icon('arrow')}</span><span class="then">Cloud Practitioner</span></a>
        <a href="#/aif" style="--accent:var(--jade);--accent-ink:var(--jade-ink);--accent-soft:var(--jade-soft)"><span class="dot"></span><span class="if">I use AI at work but do not build models</span><span class="go">${icon('arrow')}</span><span class="then">AI Practitioner</span></a>
        <a href="#/mla" style="--accent:var(--indigo);--accent-ink:var(--indigo-ink);--accent-soft:var(--indigo-soft)"><span class="dot"></span><span class="if">I build, ship or run ML systems</span><span class="go">${icon('arrow')}</span><span class="then">Machine Learning Engineer</span></a>
      </div>
      <p class="tip">A common route is Cloud Practitioner → AI Practitioner → ML Engineer. After you pass one AWS exam, check your AWS Certification account for a discount on the next.</p>
    </div>
  </section>`;

  main.querySelectorAll('[data-scroll]').forEach((b) => b.addEventListener('click', () => {
    const el = document.getElementById(b.dataset.scroll);
    el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }));
}
