// Progress lives only in this browser (localStorage). Every access is guarded so the
// site still works in private windows or when storage is blocked.

const KEY = 'slowsteady:v1';
const DAY = 86400000;
// Leitner intervals by box (box 1 = due now). Correct answers move a card up a box;
// after box 4 it counts as mastered and leaves the deck.
const INTERVAL = [0, 0, DAY, 3 * DAY, 7 * DAY];

function blank() {
  return { v: 1, theme: 'auto', prefs: { size: 10 }, exams: {} };
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const s = JSON.parse(raw);
    return s && s.v === 1 ? { ...blank(), ...s } : blank();
  } catch {
    return blank();
  }
}

let S = read();
let writable = true;

function save() {
  if (!writable) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { writable = false; }
}

function ex(k) {
  if (!S.exams[k]) S.exams[k] = { answers: {}, read: {}, marks: [], boxes: {}, mocks: [], live: null };
  const e = S.exams[k];
  e.answers ||= {}; e.read ||= {}; e.marks ||= []; e.boxes ||= {}; e.mocks ||= [];
  return e;
}

export const store = {
  get persistent() { return writable; },

  // theme
  get theme() { return S.theme || 'auto'; },
  setTheme(t) { S.theme = t; save(); },

  // prefs
  pref(k, d) { return S.prefs?.[k] ?? d; },
  setPref(k, v) { S.prefs = { ...(S.prefs || {}), [k]: v }; save(); },

  exam(k) { return ex(k); },
  started(k) { const e = S.exams[k]; return !!e && (Object.keys(e.answers || {}).length > 0 || Object.keys(e.read || {}).length > 0); },

  // answers (practice and review; mocks are recorded separately)
  record(k, qid, ok) {
    const e = ex(k);
    const a = e.answers[qid] || { n: 0, c: 0 };
    a.n += 1; if (ok) a.c += 1; a.ok = ok; a.t = Date.now();
    e.answers[qid] = a;
    const b = e.boxes[qid];
    if (!ok) e.boxes[qid] = { b: 1, due: Date.now() };
    else if (b) {
      const nb = b.b + 1;
      if (nb > 4) delete e.boxes[qid];
      else e.boxes[qid] = { b: nb, due: Date.now() + INTERVAL[nb] };
    }
    save();
  },
  answer(k, qid) { return ex(k).answers[qid]; },

  // spaced review
  due(k) { const now = Date.now(); return Object.entries(ex(k).boxes).filter(([, v]) => v.due <= now).map(([id]) => id); },
  boxes(k) { const c = [0, 0, 0, 0]; Object.values(ex(k).boxes).forEach((v) => (c[v.b - 1] += 1)); return c; },

  // notes read state
  markRead(k, task, on = true) { const e = ex(k); if (on) e.read[task] = Date.now(); else delete e.read[task]; save(); },
  isRead(k, task) { return !!ex(k).read[task]; },

  // bookmarks
  toggleMark(k, qid) { const e = ex(k); const i = e.marks.indexOf(qid); if (i >= 0) e.marks.splice(i, 1); else e.marks.push(qid); save(); return i < 0; },
  isMarked(k, qid) { return ex(k).marks.includes(qid); },

  // mocks
  addMock(k, result) { const e = ex(k); e.mocks.push(result); e.mocks = e.mocks.slice(-20); e.live = null; save(); },
  setLive(k, live) { ex(k).live = live; save(); },
  live(k) { return ex(k).live; },

  // data management
  exportJSON() { return JSON.stringify({ ...S, exportedAt: new Date().toISOString(), app: 'field-notes' }, null, 2); },
  importJSON(text) {
    const s = JSON.parse(text);
    if (!s || s.v !== 1 || typeof s.exams !== 'object') throw new Error('This file is not a Slow & Steady progress export.');
    delete s.exportedAt; delete s.app;
    S = { ...blank(), ...s };
    save();
  },
  reset(k) { if (k) delete S.exams[k]; else { const theme = S.theme; S = blank(); S.theme = theme; } save(); },
};
