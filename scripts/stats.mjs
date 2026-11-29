#!/usr/bin/env node
// Counts questions per exam and domain, writes `count` into data/exams.json,
// and refreshes the table between the stats markers in README.md.
// usage: node scripts/stats.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const regPath = join(ROOT, 'data/exams.json');
const reg = JSON.parse(readFileSync(regPath, 'utf8'));

const rows = [];
for (const key of reg.order) {
  const ex = reg.exams[key];
  const qs = JSON.parse(readFileSync(join(ROOT, `data/${key}/questions.json`), 'utf8'));
  const notes = JSON.parse(readFileSync(join(ROOT, `data/${key}/notes.json`), 'utf8'));
  ex.count = qs.length;
  const per = ex.domains.map((d) => qs.filter((q) => q.domain === d.n).length);
  const tasks = ex.domains.reduce((a, d) => a + d.tasks.length, 0);
  const originals = qs.filter((q) => q.origin === 'original').length;
  rows.push(`| ${ex.code} ${ex.name} | ${qs.length} | ${per.map((n, i) => `D${i + 1} ${n}`).join(' · ')} | ${tasks} | ${originals} |`);
  console.log(`${ex.code.padEnd(8)} ${qs.length} questions  ${per.join('/')}  ${tasks} task pages  ${notes.keywords.length} clue cards`);
}
writeFileSync(regPath, JSON.stringify(reg, null, 2) + '\n');

const table = ['| Exam | Questions | By domain | Note pages | Original questions |', '| --- | ---: | --- | ---: | ---: |', ...rows].join('\n');
const readmePath = join(ROOT, 'README.md');
const readme = readFileSync(readmePath, 'utf8');
const re = /(<!-- stats:start -->)[\s\S]*?(<!-- stats:end -->)/;
if (re.test(readme)) {
  writeFileSync(readmePath, readme.replace(re, `$1\n${table}\n$2`));
  console.log('README stats table updated');
}
