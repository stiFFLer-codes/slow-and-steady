#!/usr/bin/env node
// Slow & Steady data validator. Zero dependencies: `node scripts/validate.mjs [--strict]`
// Checks data/exams.json, data/<exam>/questions.json and data/<exam>/notes.json.
// --strict also enforces the per-domain question targets (used before releases).

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STRICT = process.argv.includes('--strict');
const TARGET = 300;
const BANNED = /examtopics|most voted|community vote|discussion\/|\bvotes?\b/i;
const LEARN_OK = /^https:\/\/(docs\.)?aws\.amazon\.com\/\S+$/;
const TAG_OK = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const BLOCK_TYPES = new Set(['clues', 'table', 'pair', 'list', 'remember', 'trap']);

let errors = 0;
let warnings = 0;
const err = (where, msg) => { errors++; console.error(`  ✗ ${where}: ${msg}`); };
const warn = (where, msg) => { warnings++; console.warn(`  ! ${where}: ${msg}`); };
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

function load(rel) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) return { missing: true };
  try { return { data: JSON.parse(readFileSync(p, 'utf8')) }; }
  catch (e) { err(rel, `invalid JSON (${e.message})`); return { bad: true }; }
}

function strings(obj, out = []) {
  if (typeof obj === 'string') out.push(obj);
  else if (Array.isArray(obj)) obj.forEach((v) => strings(v, out));
  else if (obj && typeof obj === 'object') Object.values(obj).forEach((v) => strings(v, out));
  return out;
}

// ---------- registry
console.log('data/exams.json');
const reg = load('data/exams.json').data;
if (!reg) { console.error('Cannot continue without data/exams.json'); process.exit(1); }
for (const key of reg.order) {
  const ex = reg.exams[key];
  if (!ex) { err('exams.json', `order lists "${key}" but exams.${key} is missing`); continue; }
  const sum = ex.domains.reduce((a, d) => a + d.weight, 0);
  if (sum !== 100) err(`exams.${key}`, `domain weights sum to ${sum}, expected 100`);
  ex.domains.forEach((d, i) => {
    if (d.n !== i + 1) err(`exams.${key}`, `domain ${d.n} out of order`);
    d.tasks.forEach((t) => { if (!t.id.startsWith(`${d.n}.`)) err(`exams.${key}`, `task ${t.id} not under domain ${d.n}`); });
  });
}

// ---------- per exam
const summary = [];
for (const key of reg.order) {
  const ex = reg.exams[key];
  const taskSet = new Map(ex.domains.flatMap((d) => d.tasks.map((t) => [t.id, d.n])));

  // questions
  const qrel = `data/${key}/questions.json`;
  console.log(qrel);
  const qs = load(qrel);
  if (qs.missing) { err(qrel, 'file missing'); continue; }
  const list = qs.data || [];
  if (!Array.isArray(list)) { err(qrel, 'must be an array'); continue; }
  const ids = new Set();
  const perDomain = {};
  list.forEach((q, i) => {
    const w = `${qrel}[${i}]${q && q.id ? ` ${q.id}` : ''}`;
    if (!q || typeof q !== 'object') return err(w, 'not an object');
    if (!new RegExp(`^${key}-\\d{4}$`).test(q.id || '')) err(w, `id must look like ${key}-0001`);
    if (ids.has(q.id)) err(w, 'duplicate id');
    ids.add(q.id);
    if (!taskSet.has(q.task)) err(w, `unknown task "${q.task}"`);
    else if (taskSet.get(q.task) !== q.domain) err(w, `task ${q.task} is not in domain ${q.domain}`);
    perDomain[q.domain] = (perDomain[q.domain] || 0) + 1;
    if (!isStr(q.stem)) err(w, 'stem is empty');
    const letters = Object.keys(q.options || {});
    if (letters.length < 3 || letters.length > 6) err(w, `needs 3–6 options, has ${letters.length}`);
    letters.forEach((l, j) => { if (l !== 'ABCDEF'[j]) err(w, `option letters must run A, B, C… (found ${letters.join('')})`); if (!isStr(q.options[l])) err(w, `option ${l} is empty`); });
    if (!Array.isArray(q.answer) || !q.answer.length) err(w, 'answer must be a non-empty array');
    else {
      q.answer.forEach((a) => { if (!letters.includes(a)) err(w, `answer ${a} is not an option`); });
      if ([...q.answer].sort().join() !== q.answer.join()) err(w, 'answer letters must be sorted');
      if (q.pick !== q.answer.length) err(w, `pick (${q.pick}) must equal answer count (${q.answer.length})`);
      if ((q.type === 'multi') !== (q.answer.length > 1)) err(w, `type "${q.type}" does not match ${q.answer.length} answer(s)`);
      if (q.answer.length > 1 && !/\(Select (TWO|THREE)\.\)\s*$/.test(q.stem)) warn(w, 'multi-answer stem should end with "(Select TWO.)" or "(Select THREE.)"');
    }
    if (!isStr(q.explain)) err(w, 'explain is empty');
    if (q.trap !== undefined && !isStr(q.trap)) err(w, 'trap must be a non-empty string when present');
    if (!Array.isArray(q.clues)) err(w, 'clues must be an array');
    else q.clues.forEach((c) => { if (!isStr(c) || !q.stem.includes(c)) err(w, `clue "${c}" is not an exact substring of the stem`); });
    if (q.learn !== undefined && !LEARN_OK.test(q.learn)) err(w, `learn must be an https://docs.aws.amazon.com or aws.amazon.com link`);
    if (!['community', 'original'].includes(q.origin)) err(w, 'origin must be "community" or "original"');
    if (q.tags !== undefined && (!Array.isArray(q.tags) || q.tags.some((t) => !TAG_OK.test(t)))) err(w, 'tags must be kebab-case strings');
    if (strings(q).some((s) => BANNED.test(s))) err(w, 'contains source-site text (examtopics / votes / discussion)');
  });

  const targets = Object.fromEntries(ex.domains.map((d) => [d.n, Math.round((d.weight * TARGET) / 100)]));
  const report = (fn) => (STRICT ? err : warn)(qrel, fn);
  if (list.length !== TARGET) report(`${list.length} questions (target ${TARGET})`);
  ex.domains.forEach((d) => {
    const have = perDomain[d.n] || 0;
    if (Math.abs(have - targets[d.n]) > 2) report(`domain ${d.n}: ${have} questions (target ${targets[d.n]} ±2)`);
  });

  // notes
  const nrel = `data/${key}/notes.json`;
  console.log(nrel);
  const nn = load(nrel);
  if (nn.missing) err(nrel, 'file missing');
  else if (nn.data) {
    const n = nn.data;
    if (n.exam !== key) err(nrel, `exam must be "${key}"`);
    ex.domains.forEach((d) => {
      const nd = (n.domains || []).find((x) => x.n === d.n);
      if (!nd) return err(nrel, `domain ${d.n} missing`);
      d.tasks.forEach((t) => {
        const nt = (nd.tasks || []).find((x) => x.id === t.id);
        if (!nt) return err(nrel, `task ${t.id} missing`);
        if (!Array.isArray(nt.blocks) || !nt.blocks.length) return err(nrel, `task ${t.id} has no blocks`);
        nt.blocks.forEach((b, i) => { if (!BLOCK_TYPES.has(b.type)) err(nrel, `task ${t.id} block ${i} has unknown type "${b.type}"`); });
        if (!nt.blocks.some((b) => b.type === 'clues')) warn(nrel, `task ${t.id} has no "clues" block`);
      });
    });
    for (const k of ['keywords', 'pairs', 'traps', 'examday']) if (!Array.isArray(n[k]) || !n[k].length) err(nrel, `${k} must be a non-empty array`);
    if (strings(n).some((s) => /https?:\/\//.test(s))) err(nrel, 'notes must not contain URLs');
    if (strings(n).some((s) => BANNED.test(s))) err(nrel, 'contains source-site text');
  }
  summary.push({ key, code: ex.code, total: list.length, perDomain, targets });
}

console.log('\nQuestions per exam');
for (const s of summary) {
  const doms = Object.keys(s.targets).map((d) => `D${d} ${s.perDomain[d] || 0}/${s.targets[d]}`).join('  ');
  console.log(`  ${s.code.padEnd(8)} ${String(s.total).padStart(4)}   ${doms}`);
}
console.log(`\n${errors ? '✗' : '✓'} ${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
