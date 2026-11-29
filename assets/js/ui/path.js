// The path on each exam overview: misty hills, a winding trail, one stepping stone per
// domain and the mock exam at the summit. Master Gui stands where you are now.
import { esc, icon } from '../lib.js';
import { guiSVG } from './gui-art.js';

const VERTICAL = '(max-width: 720px)';

function layout(n, vertical) {
  const pts = [];
  if (!vertical) {
    const ys = [68, 44, 64, 40, 60];
    for (let i = 0; i < n; i++) pts.push({ x: 17 + (i * 57) / Math.max(1, n - 1), y: ys[i % ys.length] });
    return { start: { x: 1, y: 84 }, stones: pts, summit: { x: 90, y: 26 } };
  }
  for (let i = 0; i < n; i++) pts.push({ x: i % 2 ? 68 : 36, y: 13 + (i * 64) / Math.max(1, n - 1) });
  return { start: { x: 30, y: 0 }, stones: pts, summit: { x: 50, y: 90 } };
}

/** Smooth path through points (Catmull-Rom converted to cubic Béziers). */
function smooth(points) {
  if (points.length < 2) return '';
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(2)} ${c1.y.toFixed(2)}, ${c2.x.toFixed(2)} ${c2.y.toFixed(2)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

const HILLS_WIDE = `<svg class="hills" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 66 L10 52 L19 60 L31 42 L42 56 L55 38 L66 50 L78 30 L90 14 L100 32 L100 100 L0 100 Z" fill="var(--hill-1)"/>
  <path d="M86.4 21.5 L90 14 L93.2 20.8 L91.4 19.6 L90 21.6 L88.4 19.8 Z" fill="var(--surface)" opacity=".85"/>
  <path d="M0 80 C 14 70, 28 78, 44 72 S 74 62, 100 68 L100 100 L0 100 Z" fill="var(--hill-2)"/>
  <path d="M0 92 C 20 84, 38 94, 58 88 S 84 82, 100 88 L100 100 L0 100 Z" fill="var(--hill-3)"/>
</svg>`;

const HILLS_TALL = `<svg class="hills" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="top:auto;bottom:0;height:220px">
  <path d="M0 40 L18 26 L30 34 L50 8 L70 34 L82 26 L100 40 L100 60 L0 60 Z" fill="var(--hill-1)"/>
  <path d="M45.5 14 L50 8 L54.5 14 L52 13 L50 15 L48 13 Z" fill="var(--surface)" opacity=".85"/>
  <path d="M0 50 C 25 42, 45 52, 70 46 S 92 44, 100 48 L100 60 L0 60 Z" fill="var(--hill-2)"/>
</svg>`;

export function renderPath(host, ex, doms, { best }) {
  const vertical = matchMedia(VERTICAL).matches;
  const { start, stones, summit } = layout(doms.length, vertical);
  const hereIdx = doms.findIndex((x) => x.r < 80);
  const here = hereIdx < 0 ? doms.length : hereIdx;
  const all = [start, ...stones, summit];
  const walked = here > 0 ? all.slice(1, here + 2) : [];
  const f = ex.meta.format;
  const hereP = here < doms.length ? stones[here] : summit;

  host.innerHTML = `<div class="path-stage" style="--h:${140 + doms.length * 150}px">
      ${vertical ? HILLS_TALL : HILLS_WIDE}
      <span class="path-sun" style="left:${vertical ? 84 : 7}%;top:${vertical ? 3 : 14}%" aria-hidden="true"></span>
      <svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="${smooth(all)}"/>
        ${walked.length > 1 ? `<path class="walked" d="${smooth(walked)}"/>` : ''}
      </svg>
      ${doms.map(({ d, r }, i) => `<a class="stone ${r >= 80 ? 'done' : ''} ${i === here ? 'here' : ''}" href="#/${ex.key}/notes/d${d.n}" style="left:${stones[i].x}%;top:${stones[i].y}%;--p:${r}" aria-label="Domain ${d.n}: ${esc(d.name)}, ${r}% ready">
          <span class="stone-dot">${d.n}</span>
          <span class="stone-name">${esc(d.name)}</span>
          <span class="stone-meta">${d.weight}% of exam · ${r}% ready</span>
        </a>`).join('')}
      <a class="stone summit ${here === doms.length ? 'here' : ''}" href="#/${ex.key}/mock" style="left:${summit.x}%;top:${summit.y}%">
        <span class="stone-dot">${icon('flag')}</span>
        <span class="stone-name">Summit: mock exam</span>
        <span class="stone-meta">${best != null ? `Best so far ${best}` : `${f.questions} questions · ${f.minutes} min`}</span>
      </a>
      <div class="path-gui" style="left:${hereP.x + (vertical && hereP.x > 50 ? 13 : vertical ? -12 : -5)}%;top:${hereP.y}%;${vertical && hereP.x > 50 ? 'transform:translate(0,-86%) scaleX(-1)' : ''}">${guiSVG()}</div>
    </div>`;
}

/** Render now and re-render when the layout crosses the phone breakpoint. Returns cleanup. */
export function mountPath(host, ex, doms, opts) {
  renderPath(host, ex, doms, opts);
  const mq = matchMedia(VERTICAL);
  const onChange = () => renderPath(host, ex, doms, opts);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
