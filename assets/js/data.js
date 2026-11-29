// Loads the exam registry and per-exam data (questions + notes), with simple indexes.
import { store } from './store.js';

let registryP = null;
const cache = {};

async function getJSON(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  return res.json();
}

export function registry() {
  if (!registryP) registryP = getJSON('data/exams.json').catch((e) => { registryP = null; throw e; });
  return registryP;
}

export async function loadExam(key) {
  if (cache[key]) return cache[key];
  const reg = await registry();
  const meta = reg.exams[key];
  if (!meta) throw new Error(`Unknown exam "${key}"`);
  const [questions, notes] = await Promise.all([getJSON(`data/${key}/questions.json`), getJSON(`data/${key}/notes.json`)]);

  const tasks = meta.domains.flatMap((d) => d.tasks.map((t) => ({ ...t, domain: d.n, domainName: d.name })));
  const taskById = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const byTask = {}; const byDomain = {};
  for (const q of questions) {
    (byTask[q.task] ||= []).push(q);
    (byDomain[q.domain] ||= []).push(q);
  }
  const noteTask = {};
  for (const d of notes.domains || []) for (const t of d.tasks || []) noteTask[t.id] = t;
  const noteDomain = Object.fromEntries((notes.domains || []).map((d) => [d.n, d]));

  cache[key] = { key, meta, questions, notes, tasks, taskById, byId, byTask, byDomain, noteTask, noteDomain };
  return cache[key];
}

/** Accuracy and coverage for a set of questions, from this browser's history. */
export function stats(key, qs) {
  let seen = 0, right = 0;
  for (const q of qs) {
    const a = store.answer(key, q.id);
    if (a) { seen++; if (a.ok) right++; }
  }
  return { total: qs.length, seen, right, acc: seen ? Math.round((right * 100) / seen) : null, cover: qs.length ? Math.round((seen * 100) / qs.length) : 0 };
}

/** Readiness for a domain: a blend of notes read, coverage and accuracy (0–100). */
export function readiness(ex, n) {
  const d = ex.meta.domains.find((x) => x.n === n);
  const read = d.tasks.filter((t) => store.isRead(ex.key, t.id)).length / d.tasks.length;
  const s = stats(ex.key, ex.byDomain[n] || []);
  const acc = s.acc == null ? 0 : s.acc / 100;
  const cover = Math.min(1, s.seen / Math.max(10, (ex.byDomain[n] || []).length * 0.5));
  return Math.round((read * 0.3 + cover * 0.3 + acc * cover * 0.4) * 100);
}

export function minutesFor(ex, taskId) {
  return ex.noteTask[taskId]?.minutes || 5;
}
