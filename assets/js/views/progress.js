import { esc, toast, pct } from '../lib.js';
import { store } from '../store.js';

export default async function progress({ reg, main, setTitle }) {
  setTitle('Your progress');
  const render = () => {
    main.innerHTML = `<div class="narrow">
      <span class="kicker reveal" style="--i:0">Stored only in this browser</span>
      <h1 class="reveal" style="--i:1;margin-top:var(--s-3)">Your progress</h1>
      <p class="lede reveal" style="--i:2;margin-top:var(--s-3)">Nothing leaves your device. Export a backup to move your progress to another browser, or to keep it safe before clearing site data.</p>
      ${store.persistent ? '' : '<p class="tip">This browser is blocking storage (private mode or strict settings), so progress will reset when you close the tab.</p>'}
      <div class="exam-progress reveal" style="--i:3;margin-top:var(--s-6)">
        ${reg.order.map((k) => {
          const e = reg.exams[k];
          const st = store.exam(k);
          const ans = Object.values(st.answers);
          const right = ans.filter((a) => a.ok).length;
          const tasks = e.domains.reduce((a, d) => a + d.tasks.length, 0);
          const best = st.mocks.length ? Math.max(...st.mocks.map((m) => m.score)) : null;
          const ink = e.ink;
          return `<section class="ep" style="--accent:var(--${ink});--accent-ink:var(--${ink}-ink);--accent-soft:var(--${ink}-soft)">
            <div class="spread"><div><span class="kicker">${esc(e.code)}</span><h2 style="font-size:var(--fs-xl)">${esc(e.name)}</h2></div>
              <div class="row"><a class="btn small" href="#/${k}">Open</a>${ans.length || Object.keys(st.read).length ? `<button class="btn small quiet" data-reset="${k}">Reset</button>` : ''}</div></div>
            <div class="ep-stats">
              <div><b>${ans.length}</b><span>of ${e.count || 300} questions tried</span></div>
              <div><b>${ans.length ? pct(right, ans.length) + '%' : '–'}</b><span>accuracy (last attempt)</span></div>
              <div><b>${Object.keys(st.read).length}/${tasks}</b><span>note pages read</span></div>
              <div><b>${best ?? '–'}</b><span>best mock estimate</span></div>
            </div>
          </section>`;
        }).join('')}
      </div>
      <section class="section reveal" style="--i:4;margin-top:var(--s-7)">
        <h2 style="font-size:var(--fs-xl)">Backup</h2>
        <div class="row" style="margin-top:var(--s-4)">
          <button class="btn primary" id="exportBtn">Download backup</button>
          <label class="btn" style="cursor:pointer">Restore from file<input type="file" accept="application/json,.json" id="importInp" class="sr-only"></label>
          <button class="btn quiet" id="resetAll">Reset everything</button>
        </div>
      </section>
    </div>`;

    main.querySelector('#exportBtn').addEventListener('click', () => {
      const blob = new Blob([store.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `field-notes-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    main.querySelector('#importInp').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try { store.importJSON(await f.text()); toast('Progress restored'); render(); }
      catch (err) { toast(err.message || 'That file could not be read'); }
    });
    main.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => {
      const e = reg.exams[b.dataset.reset];
      if (confirm(`Reset all ${e.name} progress in this browser? This cannot be undone.`)) { store.reset(b.dataset.reset); render(); toast('Progress reset'); }
    }));
    main.querySelector('#resetAll').addEventListener('click', () => {
      if (confirm('Reset progress for every exam in this browser? This cannot be undone.')) { store.reset(); render(); toast('All progress reset'); }
    });
  };
  render();
}
