#!/usr/bin/env node

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const plugin = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(plugin, 'skills', 'paper');
const script = name => join(skill, 'scripts', name);
const run = (name, args) => spawnSync(process.execPath, [script(name), ...args], { encoding: 'utf8' });

// --- topology -------------------------------------------------------------
const references = ['intake', 'ceiling-check', 'third-party-request', 'rubric', 'reviewer-brief', 'loop-rules', 'release-check', 'author-reports', 'existing-tools'];
const assets = ['intake', 'ceiling', 'rubric', 'benchmarks', 'requirements', 'versions', 'handover', 'request', 'round-report', 'latest'];
const scripts = ['new-paper.mjs', 'check-intake.mjs', 'combine-scores.mjs', 'check-references.mjs'];
for (const path of [
  join(plugin, '.claude-plugin', 'plugin.json'),
  join(skill, 'SKILL.md'),
  ...references.map(name => join(skill, 'references', `${name}.md`)),
  ...assets.map(name => join(skill, 'assets', `${name}.md`)),
  ...scripts.map(script),
]) assert.ok(existsSync(path), `missing ${path}`);

assert.equal(JSON.parse(readFileSync(join(plugin, '.claude-plugin', 'plugin.json'), 'utf8')).name, 'paper');
const instructions = readFileSync(join(skill, 'SKILL.md'), 'utf8');
for (const name of references) assert.ok(instructions.includes(`references/${name}.md`), `SKILL.md does not point to references/${name}.md`);
for (const name of scripts) assert.ok(instructions.includes(`scripts/${name}`), `SKILL.md does not point to scripts/${name}`);
for (const phrase of [
  'Intake', 'Ceiling check', 'Build loop', 'Release check',
  'Never invent a source, a number or an author statement.',
  'One list of versions, one rubric, one scorer.',
  'audits/latest.md',
]) assert.ok(instructions.includes(phrase), `SKILL.md lost a boundary: ${phrase}`);
assert.match(instructions, /Never store a paper's files in the\s+repository that distributes this skill\./);
assert.match(instructions.split('---')[1], /Not for auditing web pages or applications/, 'paper must not compete with the aud triggers');

// --- the skill is reusable: nothing about any one paper or person ---------
const everything = [
  instructions,
  ...references.map(name => readFileSync(join(skill, 'references', `${name}.md`), 'utf8')),
  ...assets.map(name => readFileSync(join(skill, 'assets', `${name}.md`), 'utf8')),
].join('\n');
assert.doesNotMatch(everything, /\bzeal\b|\bKAU\b|alumni|kabli|baders/i, 'skill text names a specific paper, person or site');

// --- new-paper: scaffolds, and never overwrites ---------------------------
const { createPaper, layout } = await import(new URL('../skills/paper/scripts/new-paper.mjs', import.meta.url));
const { parseIntake, summarise } = await import(new URL('../skills/paper/scripts/check-intake.mjs', import.meta.url));
const { combine } = await import(new URL('../skills/paper/scripts/combine-scores.mjs', import.meta.url));
const { checkReferences, cleanDoi, parseInput, titleMatch } = await import(new URL('../skills/paper/scripts/check-references.mjs', import.meta.url));

const scratch = mkdtempSync(join(tmpdir(), 'paper-skill-'));
try {
  const root = join(scratch, 'my paper');
  const first = createPaper(root);
  assert.equal(first.created.length, Object.keys(layout).length);
  for (const destination of Object.values(layout)) assert.ok(existsSync(join(root, destination)), `not created: ${destination}`);

  writeFileSync(join(root, 'handover.md'), 'my notes\n');
  const second = createPaper(root);
  assert.equal(second.created.length, 0, 'second run must create nothing');
  assert.equal(readFileSync(join(root, 'handover.md'), 'utf8'), 'my notes\n', 'an existing file was overwritten');
  assert.throws(() => createPaper(join(skill, 'assets', 'x')), /cannot live inside the skill/);
  assert.equal(run('new-paper.mjs', []).status, 2, 'new-paper without --root must fail');

  // --- check-intake: the gate ---------------------------------------------
  const intakePath = join(root, 'intake.md');
  const blank = parseIntake(readFileSync(intakePath, 'utf8'));
  assert.ok(blank.length >= 20, 'intake template lost questions');
  assert.ok(blank.every(item => item.open), 'a fresh sheet must be all open');
  for (const id of ['A1', 'A2', 'A3', 'B2', 'B3', 'B4', 'B5', 'C1', 'C3', 'D1', 'D4', 'E1']) {
    assert.equal(blank.find(item => item.id === id)?.need, 'needed first', `${id} must be needed first`);
  }
  assert.equal(run('check-intake.mjs', [intakePath]).status, 1, 'a blank sheet must not pass the gate');

  // answer every "needed first" item; leave "can wait" open; use CRLF and a multi-line answer
  let filled = readFileSync(intakePath, 'utf8');
  for (const item of blank.filter(entry => entry.need === 'needed first')) {
    filled = filled.replace(
      new RegExp(`(### ${item.id}\\. [^\\n]*\\n(?:[^#\\n][^\\n]*\\n)*?)Answer: TODO`),
      `$1Answer: settled for ${item.id}\nsecond line`,
    );
  }
  writeFileSync(intakePath, filled.replace(/\r?\n/g, '\r\n'));
  const answered = parseIntake(readFileSync(intakePath, 'utf8'));
  const summary = summarise(answered);
  assert.equal(summary.neededFirstOpen.length, 0, JSON.stringify(summary.neededFirstOpen));
  assert.ok(summary.canWaitOpen.length > 0);
  assert.equal(answered.find(item => item.id === 'A1').answer, 'settled for A1\nsecond line');
  const gate = run('check-intake.mjs', [intakePath, '--json']);
  assert.equal(gate.status, 0, gate.stderr);
  assert.equal(JSON.parse(gate.stdout).ready, true);

  // a proposed answer is a suggestion, not a settled one: the gate stays shut
  const proposedPath = join(root, 'intake-proposed.md');
  writeFileSync(proposedPath, readFileSync(intakePath, 'utf8').replace('Answer: settled for A1', 'Answer: PROPOSED: the journal named in the notes'));
  const proposed = summarise(parseIntake(readFileSync(proposedPath, 'utf8')));
  assert.deepEqual(proposed.neededFirstOpen.map(item => item.id), ['A1']);
  assert.deepEqual(proposed.proposed.map(item => item.id), ['A1']);
  const shut = run('check-intake.mjs', [proposedPath]);
  assert.equal(shut.status, 1, 'a sheet resting on a proposed answer must not pass');
  assert.match(shut.stdout, /A1 .*waiting for the author to confirm/);
  assert.equal(run('check-intake.mjs', [join(root, 'missing.md')]).status, 2);
  assert.equal(run('check-intake.mjs', [join(root, 'versions.md')]).status, 2, 'a file with no questions must be reported, not passed');

  // --- combine-scores: middle of three, spread, and noise -----------------
  const review = (reviewer, methods, reporting, recommendation, concerns = []) => ({
    reviewer, scores: { methods, reporting }, recommendation, concerns,
  });
  const three = combine([
    review('A', 15, 12, 'major revision', [{ level: 'major', needs: 'outside-fact' }, { level: 'minor', needs: 'text' }]),
    review('B', 19, 12, 'minor revision', [{ level: 'major', needs: 'text' }]),
    review('C', 16, 11, 'major revision'),
  ]);
  assert.equal(three.perDimension.methods.middle, 16);
  assert.equal(three.perDimension.reporting.middle, 12);
  assert.equal(three.total, 28);
  assert.equal(three.recommendation, 'major revision');
  assert.deepEqual(three.wideSpread, ['methods']);
  assert.deepEqual(three.majorConcernsRaised.perReviewer, [1, 1, 0]);
  assert.deepEqual(three.majorConcernsRaised.byNeed, { 'outside-fact': 1, text: 1 });

  const two = combine([review('A', 15, 12, 'accept'), review('B', 19, 11, 'minor revision')]);
  assert.equal(two.total, 26, 'with two reviews the lower score is taken');
  assert.equal(two.recommendation, 'minor revision');

  assert.equal(combine([review('A', 16, 13, 'major revision'), review('B', 16, 13, 'major revision'), review('C', 16, 13, 'major revision')], three).againstAccepted.movement, 'within reviewer noise');
  assert.equal(combine([review('A', 17, 13, 'major revision'), review('B', 17, 13, 'major revision'), review('C', 17, 13, 'major revision')], three).againstAccepted.movement, 'up');
  assert.equal(combine([review('A', 14, 12, 'major revision'), review('B', 14, 12, 'major revision'), review('C', 14, 12, 'major revision')], three).againstAccepted.movement, 'down');
  assert.throws(() => combine([review('A', 1, 1, 'accept')]), /at least two/);
  assert.throws(() => combine([review('A', 1, 1, 'accept'), { reviewer: 'B', scores: { methods: 1 }, recommendation: 'accept' }]), /different dimensions/);
  assert.throws(() => combine([review('A', 1, 1, 'accept'), review('B', 1.5, 1, 'accept')]), /whole number/);
  assert.throws(() => combine([review('A', 1, 1, 'accept'), review('B', 1, 1, 'publish')]), /recommendation/);

  const round = join(scratch, 'round');
  const previousFile = join(scratch, 'previous.json');
  createPaper(round);
  ['A', 'B', 'C'].forEach((name, index) => writeFileSync(join(round, `reviewer-${name}.json`), JSON.stringify(review(name, 17 + index, 13, 'minor revision'))));
  writeFileSync(previousFile, JSON.stringify(three));
  const combined = run('combine-scores.mjs', ['--previous', previousFile, round, '--out', join(round, 'score.json')]);
  assert.equal(combined.status, 0, combined.stderr);
  const saved = JSON.parse(readFileSync(join(round, 'score.json'), 'utf8'));
  assert.equal(saved.total, 31);
  assert.equal(saved.againstAccepted.change, 3);
  assert.equal(run('combine-scores.mjs', [scratch]).status, 2, 'a folder with no reviews must fail');

  // --- check-references: no network in tests; Crossref is stubbed ---------
  assert.equal(cleanDoi(' https://doi.org/10.1000/ABC '), '10.1000/ABC');
  assert.ok(titleMatch('Reporting survey studies: a consensus checklist', 'A consensus checklist for reporting survey studies') > 0.6);
  assert.ok(titleMatch('Reporting survey studies', 'Thermal conductivity of basalt') < 0.2);
  assert.equal(parseInput('# list\n10.1/a\ndoi: 10.1/b\n').length, 2);

  const records = {
    '10.1/good': { title: ['A consensus checklist for reporting survey studies'], issued: { 'date-parts': [[2021]] } },
    '10.1/retracted': { title: ['RETRACTED: A striking result'], 'updated-by': [{ DOI: '10.1/notice', type: 'retraction', label: 'Retraction' }] },
    '10.1/corrected': { title: ['A careful result'], 'updated-by': [{ DOI: '10.1/erratum', type: 'correction', label: 'Correction' }] },
  };
  const asked = [];
  const stub = async (url, init) => {
    asked.push(init?.headers?.['User-Agent']);
    const doi = decodeURIComponent(url.split('/works/')[1]);
    return records[doi]
      ? { status: 200, ok: true, json: async () => ({ message: records[doi] }) }
      : { status: 404, ok: false, json: async () => ({}) };
  };
  const checked = await checkReferences(parseInput(JSON.stringify([
    { key: 'ok', doi: '10.1/good', title: 'A consensus checklist for reporting survey studies' },
    { key: 'wrong-title', doi: '10.1/good', title: 'Thermal conductivity of basalt' },
    { key: 'retracted', doi: 'https://doi.org/10.1/retracted', title: 'A striking result' },
    { key: 'corrected', doi: '10.1/corrected' },
    { key: 'invented', doi: '10.1/never-existed' },
    { key: 'no-doi', doi: '' },
  ])), stub);
  const by = Object.fromEntries(checked.map(result => [result.key, result]));
  assert.equal(by.ok.status, 'ok');
  assert.match(by['wrong-title'].problems[0], /does not match/);
  assert.match(by.retracted.problems[0], /Retraction notice: 10\.1\/notice/);
  assert.equal(by.corrected.status, 'ok', 'a correction is a note, not a problem');
  assert.match(by.corrected.notes[0], /Correction/);
  assert.match(by.invented.problems[0], /no record of this DOI/);
  assert.match(by['no-doi'].problems[0], /No DOI/);
  assert.ok(asked.every(agent => agent && !/@/.test(agent)), 'requests must not carry anyone\'s email address');
  await assert.rejects(checkReferences([{ key: 'x', doi: '10.1/down' }], async () => ({ status: 503, ok: false })), /503/);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

console.log('PASS — paper skill topology, intake gate, score combining and reference check validated.');
