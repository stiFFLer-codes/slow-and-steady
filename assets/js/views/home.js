import { esc } from '../lib.js';
import { store } from '../store.js';

export default async function home({ reg, main, setTitle }) {
  setTitle('');
  const total = reg.order.reduce((a, k) => a + (reg.exams[k].count || 300), 0);

  const cards = reg.order.map((k, i) => {
    const e = reg.exams[k];
    const st = store.exam(k);
    const answered = Object.keys(st.answers).length;
    const read = Object.keys(st.read).length;
    const tasks = e.domains.reduce((a, d) => a + d.tasks.length, 0);
    const foot = answered || read
      ? `<span><strong>${answered}</strong> answered · <strong>${read}/${tasks}</strong> notes read</span>`
      : `<span>About ${esc(e.prepWeeks)} weeks of prep</span>`;
    return `<a class="notebook reveal" style="--i:${i + 3};--accent:var(--${e.ink})" href="#/${k}">
      <span class="nb-label"><span class="mono">${esc(e.code)}</span><span>${esc(e.level)}</span></span>
      <h3>${esc(e.name)}</h3>
      <p>${esc(e.tagline)}</p>
      <dl class="facts">
        <div><dt>Questions</dt><dd>${e.format.questions}</dd></div>
        <div><dt>Time</dt><dd>${e.format.minutes}m</dd></div>
        <div><dt>Pass</dt><dd>${e.format.pass}</dd></div>
      </dl>
      <span class="nb-foot">${foot}<span class="arrow" aria-hidden="true">→</span></span>
    </a>`;
  }).join('');

  main.innerHTML = `
  <section class="hero">
    <div>
      <p class="eyebrow reveal" style="--i:0">Free · open source · made by people who passed</p>
      <h1 class="display reveal" style="--i:1">Every exam question has a <span class="hl sweep" style="--i:4">tell</span>. <em>Learn to spot it.</em></h1>
      <p class="lede reveal" style="--i:2">Calm, structured notes and ${total.toLocaleString()} practice questions for three AWS certifications. No sign-up, no ads, nothing to install. Your progress stays in this browser.</p>
      <div class="row hero-cta reveal" style="--i:3">
        <button class="btn" data-scroll="pick">Pick your exam</button>
        <button class="btn ghost" data-scroll="how">How it works</button>
      </div>
    </div>
    <figure class="demo reveal" style="--i:3" aria-label="Example: how clue words point to the answer">
      <div class="eyebrow demo-head"><span>Example question</span><span>CLF · 4.1</span></div>
      <p class="demo-stem">A research lab runs simulations that <mark class="hl sweep" style="--i:2">can be stopped and restarted</mark> at any point. The team wants the <mark class="hl sweep" style="--i:3">lowest possible cost</mark> for this compute.</p>
      <div class="demo-ans"><span class="arrow" aria-hidden="true">→</span><div class="demo-pt"><span class="eyebrow">Points to</span><strong>Amazon EC2 Spot Instances</strong></div></div>
      <figcaption class="demo-foot">After you answer, the clue words light up like this, so you learn the pattern, not just the fact.</figcaption>
    </figure>
  </section>

  <section class="section" id="pick">
    <div class="section-head"><h2 class="reveal" style="--i:2">Pick your notebook</h2><p class="muted small">One exam at a time. You can switch whenever you like.</p></div>
    <div class="notebooks">${cards}</div>
  </section>

  <section class="section split">
    <div id="how">
      <h2>How it works</h2>
      <ol class="steps" style="margin-top:var(--s-6);grid-template-columns:1fr">
        <li><h3>Read one task</h3><p>Notes follow the official exam guide, domain by domain and task by task. Each page takes about five minutes.</p></li>
        <li><h3>Practise ten questions</h3><p>Short sessions on what you just read. Every answer explains why, names the trap, and highlights the words that gave it away.</p></li>
        <li><h3>Take a mock when ready</h3><p>Full length and timed like the real exam, or a half-size version when you just want a check-in.</p></li>
      </ol>
    </div>
    <div>
      <h2>Not sure where to start?</h2>
      <div class="chooser" style="margin-top:var(--s-6)">
        <a href="#/clf" style="--accent:var(--ochre)"><span class="if">I am new to AWS or the cloud</span><span class="go" aria-hidden="true">→</span><span class="then">Cloud Practitioner</span></a>
        <a href="#/aif" style="--accent:var(--teal)"><span class="if">I use AI at work but do not build models</span><span class="go" aria-hidden="true">→</span><span class="then">AI Practitioner</span></a>
        <a href="#/mla" style="--accent:var(--ultramarine)"><span class="if">I build, ship or run ML systems</span><span class="go" aria-hidden="true">→</span><span class="then">Machine Learning Engineer</span></a>
      </div>
      <p class="tip">A common path is Cloud Practitioner → AI Practitioner → ML Engineer. After you pass one AWS exam, check your AWS Certification account for a discount on the next.</p>
    </div>
  </section>`;

  main.querySelectorAll('[data-scroll]').forEach((b) => b.addEventListener('click', () => {
    const el = document.getElementById(b.dataset.scroll);
    el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    el?.querySelector('h2, a')?.focus?.({ preventScroll: true });
  }));
}
