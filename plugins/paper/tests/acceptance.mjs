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
const references = ['intake', 'ceiling-check', 'lock-and-outline', 'companion-page', 'third-party-request', 'rubric', 'reviewer-brief', 'loop-rules', 'release-check', 'author-reports', 'existing-tools'];
const assets = ['intake.md', 'ceiling.md', 'claims.json', 'outline.md', 'page.md', 'rubric.md', 'benchmarks.md', 'requirements.md', 'versions.md', 'handover.md', 'request.md', 'round-report.md', 'latest.md'];
const scripts = ['new-paper.mjs', 'check-intake.mjs', 'combine-scores.mjs', 'check-references.mjs', 'check-claims.mjs'];
for (const path of [
  join(plugin, '.claude-plugin', 'plugin.json'),
  join(skill, 'SKILL.md'),
  ...references.map(name => join(skill, 'references', `${name}.md`)),
  ...assets.map(name => join(skill, 'assets', name)),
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
  ...assets.map(name => readFileSync(join(skill, 'assets', name), 'utf8')),
].join('\n');
assert.doesNotMatch(everything, /\bzeal\b|\bKAU\b|alumni|kabli|baders/i, 'skill text names a specific paper, person or site');

// --- new-paper: scaffolds, and never overwrites ---------------------------
const { createPaper, layout } = await import(new URL('../skills/paper/scripts/new-paper.mjs', import.meta.url));
const { checkPageBrief, parseIntake, summarise } = await import(new URL('../skills/paper/scripts/check-intake.mjs', import.meta.url));
const { combine } = await import(new URL('../skills/paper/scripts/combine-scores.mjs', import.meta.url));
const { checkReferences, cleanDoi, parseInput, titleMatch } = await import(new URL('../skills/paper/scripts/check-references.mjs', import.meta.url));
const { checkLock, checkText, phrasePattern, referenceLines, summarise: summariseClaims, validateLock } = await import(new URL('../skills/paper/scripts/check-claims.mjs', import.meta.url));

const scratch = mkdtempSync(join(tmpdir(), 'paper-skill-'));
try {
  const root = join(scratch, 'my paper');
  const first = createPaper(root);
  assert.equal(first.created.length, Object.keys(layout).length);
  for (const destination of Object.values(layout)) assert.ok(existsSync(join(root, destination)), `not created: ${destination}`);

  writeFileSync(join(root, 'handover.md'), 'my notes\n');
  const second = createPaper(root);
  assert.equal(second.created.length, 0, 'second run must create nothing');
  rmSync(join(root, 'outline.md'));
  const upgrade = run('new-paper.mjs', ['--root', root]);
  assert.match(upgrade.stdout, /created\s+outline\.md/);
  assert.doesNotMatch(upgrade.stdout, /fill intake\.md/, 'an existing paper must not be told to start the intake again');
  assert.equal(readFileSync(join(root, 'handover.md'), 'utf8'), 'my notes\n', 'an existing file was overwritten');
  assert.throws(() => createPaper(join(skill, 'assets', 'x')), /cannot live inside the skill/);
  assert.equal(run('new-paper.mjs', []).status, 2, 'new-paper without --root must fail');

  // --- check-intake: the gate ---------------------------------------------
  const intakePath = join(root, 'intake.md');
  const blank = parseIntake(readFileSync(intakePath, 'utf8'));
  assert.ok(blank.length >= 20, 'intake template lost questions');
  assert.ok(blank.every(item => item.open), 'a fresh sheet must be all open');
  for (const id of ['A1', 'A2', 'A3', 'B2', 'B3', 'B4', 'B5', 'C1', 'C3', 'D1', 'D4', 'E1', 'F2']) {
    assert.equal(blank.find(item => item.id === id)?.need, 'needed first', `${id} must be needed first`);
  }
  assert.equal(run('check-intake.mjs', [intakePath]).status, 1, 'a blank sheet must not pass the gate');

  // answer every "needed first" item; leave "can wait" open; use CRLF and a multi-line answer
  let filled = readFileSync(intakePath, 'utf8');
  const special = {
    A3: 'settled for A3: Q1, Education, 2025, https://example.org/ranking\nSeen at the source: the assistant, 2026-12-05',
    F2: 'None',
  };
  for (const item of blank.filter(entry => entry.need === 'needed first')) {
    filled = filled.replace(
      new RegExp(`(### ${item.id}\\. [^\\n]*\\n(?:[^#\\n][^\\n]*\\n)*?)Answer: TODO`),
      `$1Answer: ${special[item.id] ?? `settled for ${item.id}\nsecond line`}`,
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
  // PROPOSED later in an answer still holds it open
  const late = summarise(parseIntake(readFileSync(intakePath, 'utf8').replace('second line', 'Recommended answer below.\nPROPOSED: the plan')));
  assert.equal(late.neededFirstOpen.length, 1, 'a PROPOSED line inside an answer must keep it open');

  // the ranking is settled only when someone has seen it: a date and a link or a name
  const unseen = parseIntake(readFileSync(intakePath, 'utf8').replace('Seen at the source: the assistant, 2026-12-05', 'from a search summary, tried 5 December 2026'));
  assert.ok(unseen.find(item => item.id === 'A3').open, 'A3 with a link and a date but no one who saw the ranking must stay open');
  const pending = parseIntake(readFileSync(intakePath, 'utf8').replace('Seen at the source: the assistant, 2026-12-05', 'Seen at the source: TODO, 5 December 2026'));
  assert.ok(pending.find(item => item.id === 'A3').open, 'a TODO in the seen line must stay open');
  const lateTodo = parseIntake(readFileSync(intakePath, 'utf8').replace('Seen at the source: the assistant, 2026-12-05', 'Seen at the source: who TODO, 2026-12-05'));
  assert.ok(lateTodo.find(item => item.id === 'A3').open, 'a TODO anywhere in the seen line must stay open');
  const dateOnly = parseIntake(readFileSync(intakePath, 'utf8').replace('Seen at the source: the assistant, 2026-12-05', 'Seen at the source: 2026-12-05'));
  assert.ok(dateOnly.find(item => item.id === 'A3').open, 'a date with nobody named must stay open');
  const named = parseIntake(readFileSync(intakePath, 'utf8').replace('Seen at the source: the assistant, 2026-12-05', 'Seen at the source: the author, through the library, 5 December 2026'));
  assert.ok(!named.find(item => item.id === 'A3').open, 'A3 seen by a named person on a date must close');

  // a page means the page brief has to be filled too
  const withPagePath = join(root, 'intake-page.md');
  writeFileSync(withPagePath, readFileSync(intakePath, 'utf8').replace('Answer: None', 'Answer: yes, a private page'));
  const pageGate = run('check-intake.mjs', [withPagePath]);
  assert.equal(pageGate.status, 1, 'F2 yes with a blank page.md must not pass');
  assert.match(pageGate.stdout, /F2 .*page\.md still has open answers/);
  const filledPage = checkPageBrief(parseIntake(readFileSync(withPagePath, 'utf8')), '# Page brief\nAnswer: the author only\n');
  assert.ok(!filledPage.find(item => item.id === 'F2').open, 'a filled page brief must close F2');
  assert.ok(checkPageBrief(parseIntake(readFileSync(withPagePath, 'utf8')), null).find(item => item.id === 'F2').open, 'a missing page.md must keep F2 open');
  rmSync(withPagePath);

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
  records['10.1/series'] = { title: ['Saudi Arabia'] };
  records['10.1/series-sub'] = { title: ['Saudi Arabia'], subtitle: ['2016 Article IV consultation'] };
  const datacite = { '10.2/eu-report': { titles: [{ title: 'Graduate tracking across Europe' }], publicationYear: 2020 } };
  const asked = [];
  const stub = async (url, init) => {
    asked.push(init?.headers?.['User-Agent']);
    if (url.includes('doi.org/api/handles/')) {
      const doi = decodeURIComponent(url.split('/handles/')[1]);
      return { status: 200, ok: true, json: async () => ({ responseCode: doi === '10.3/eu-op' ? 1 : 100 }) };
    }
    if (url.includes('api.datacite.org')) {
      const doi = decodeURIComponent(url.split('/dois/')[1]);
      return datacite[doi]
        ? { status: 200, ok: true, json: async () => ({ data: { attributes: datacite[doi] } }) }
        : { status: 404, ok: false, json: async () => ({}) };
    }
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
    { key: 'eu', doi: '10.2/eu-report', title: 'Graduate tracking across Europe' },
    { key: 'eu-op', doi: '10.3/eu-op', title: 'A report with no open title record' },
    { key: 'series', doi: '10.1/series', title: 'Saudi Arabia: 2016 Article IV consultation' },
    { key: 'series-wrong', doi: '10.1/series', title: 'Saudi Arabian labour markets in transition' },
    { key: 'series-sub-wrong', doi: '10.1/series-sub', title: 'Saudi Arabia: 2026 labour market trends and graduate outcomes' },
    { key: 'series-sub-right', doi: '10.1/series-sub', title: 'Saudi Arabia: 2016 Article IV consultation' },
  ])), stub);
  const by = Object.fromEntries(checked.map(result => [result.key, result]));
  assert.equal(by.ok.status, 'ok');
  assert.match(by['wrong-title'].problems[0], /does not match/);
  assert.match(by.retracted.problems[0], /Retraction notice: 10\.1\/notice/);
  assert.equal(by.corrected.status, 'ok', 'a correction is a note, not a problem');
  assert.match(by.corrected.notes[0], /Correction/);
  assert.match(by.invented.problems[0], /No registration agency has a record/);
  assert.match(by['eu-op'].problems[0], /The DOI exists.*check the title by hand/);
  assert.equal(by.eu.status, 'ok', 'a DOI held by DataCite exists');
  assert.match(by.eu.notes[0], /DataCite/);
  assert.equal(by.series.status, 'ok', 'a short series title on record is not a mismatch');
  assert.match(by.series.notes[0], /shorter/);
  assert.equal(by['series-wrong'].status, 'problem', 'a different title that only shares words is still a mismatch');
  assert.equal(by['series-sub-wrong'].status, 'problem', 'a recorded subtitle that differs from the citation is a mismatch');
  assert.equal(by['series-sub-right'].status, 'ok', 'title plus subtitle matching the citation is fine');
  assert.match(by['no-doi'].problems[0], /No DOI/);
  assert.ok(asked.every(agent => agent && !/@/.test(agent)), 'requests must not carry anyone\'s email address');
  await assert.rejects(checkReferences([{ key: 'x', doi: '10.1/down' }], async () => ({ status: 503, ok: false })), /503/);

  // --- check-claims: the lock, and a text held to it -----------------------
  const lockPath = join(root, 'claims.json');
  const template = JSON.parse(readFileSync(lockPath, 'utf8'));
  assert.ok(validateLock(template).some(problem => /still has TODO/.test(problem)), 'a blank lock must not be usable');
  assert.equal(run('check-claims.mjs', [lockPath]).status, 2, 'a blank lock must be reported, not passed');
  assert.ok(readFileSync(join(root, 'outline.md'), 'utf8').includes('Sent to the supplement'), 'outline template lost the supplement table');

  const lock = {
    paper: 'sample',
    samples: [
      { id: 'answered', n: 212, label: 'respondents', source: 'survey.csv, row count' },
      { id: 'rural', n: 34, label: 'rural respondents', source: 'survey.csv, area = rural' },
    ],
    numbers: [
      { id: 'satisfied', value: '61.3', unit: '%', count: 130, of: 'answered', says: 'share satisfied', source: 'results/table1.csv', interval: ['54.6', '67.7'] },
      { id: 'mean-score', value: '3.42', says: 'mean score', source: 'results/table1.csv' },
    ],
    ignore: ['95', '0.05'],
    terms: [{ use: 'non-response', not: ['drop-out', 'attrition'] }],
    banned: [{ phrase: 'caus*', because: 'B5: no causal claim' }, { phrase: 'led to', because: 'B5: no causal claim' }],
    watch: [{ phrase: 'robust' }],
  };
  assert.deepEqual(validateLock(lock), []);
  assert.deepEqual(checkLock(lock), []);
  assert.match(checkLock({ ...lock, numbers: [{ ...lock.numbers[0], count: 120 }] })[0].message, /120 of 212 is 56\.6%/);
  assert.ok(validateLock({ ...lock, numbers: [{ id: 'x', value: '1.0', of: 'nobody', source: 's' }] }).some(problem => /not in the lock/.test(problem)));
  assert.ok(validateLock({ ...lock, banned: [{ phrase: 'due to' }] }).some(problem => /because/.test(problem)));
  assert.ok(validateLock({ ...lock, samples: [lock.samples[0], lock.samples[0]] }).some(problem => /used twice/.test(problem)));

  assert.ok(phrasePattern('caus*').test('It was caused by rain'));
  assert.ok(phrasePattern('caus*').test('heat-caused shortages'));
  assert.ok(!phrasePattern('caus*').test('a non-causal reading because of this'));

  const clean = [
    '## 2.1 Results',
    'Of the respondents (N = 212), 61.3% (95% CI 54.6 to 67.7) were satisfied; the mean score was 3.42.',
    'Rural respondents (n = 34) are shown in Table 2.1 and Figure 3.2. Non-response is discussed below (p < 0.05).',
    'See https://doi.org/10.1234/abc.5.67 for the instrument.',
    '',
    'References',
    '1. A study that caused debate. 45.6% attrition. N = 9.',
  ].join('\r\n');
  assert.deepEqual(checkText(lock, clean), [], 'a text that keeps to the lock must be clean');

  const drifted = [
    'Of the respondents (N = 208), 61.4% were satisfied.',
    'The programme led',
    'to higher scores (3.5), a robust result despite attrition.',
  ].join('\n');
  const found = checkText(lock, drifted, 'manuscript.txt');
  assert.deepEqual(found.map(finding => [finding.kind, finding.line]), [
    ['sample-size', 1], ['number', 1], ['banned', 2], ['term', 3], ['watch', 3], ['number', 3],
  ].sort((a, b) => a[1] - b[1]));
  assert.match(found.find(finding => finding.kind === 'banned').message, /"led to" is ruled out: B5: no causal claim/);
  assert.deepEqual(summariseClaims(found), { faults: 5, toLookAt: 1, clean: false });
  assert.deepEqual(summariseClaims(found.filter(finding => finding.kind === 'watch')), { faults: 0, toLookAt: 1, clean: true });

  // one paragraph per line: the excerpt shows the fault, not the paragraph's opening
  const longLine = `${'Filler words that say nothing at all. '.repeat(8)}In the end 61.4% were satisfied.`;
  assert.match(checkText(lock, longLine)[0].excerpt, /61\.4% were satisfied/);

  // a wrapped line that starts with a number is a result; a numbered heading is not
  const wrapped = ['Satisfaction stood at', '41.7 per cent of respondents, and the mean was', '3.9 on the scale.', '2.1 Setting and sample'].join('\n');
  assert.deepEqual(checkText(lock, wrapped).map(finding => finding.found), ['41.7 per cent', '3.9']);

  // both ends of a range are percentages
  assert.deepEqual(checkText(lock, 'Between 30 and 45% agreed.').map(finding => finding.found), ['30', '45%']);

  // a sentence that denies the ruled-out thing is listed, not failed
  const denied = checkText(lock, 'This design cannot show what causes dissatisfaction. Low income causes it.');
  assert.deepEqual(denied.map(finding => finding.kind), ['watch', 'banned']);
  assert.match(denied[0].message, /seems to deny it/);

  // signs count: a negative result must be locked as negative, and a range dash is not a minus
  const signed = { ...lock, numbers: [...lock.numbers, { id: 'slope', value: '-0.42', says: 'slope', source: 'results/table3.csv', interval: ['−0.61', '-0.23'] }, { id: 'drop', value: '-4.5', unit: '%', says: 'change', source: 'results/table3.csv' }] };
  assert.deepEqual(validateLock(signed), []);
  assert.deepEqual(checkText(signed, 'The slope was -0.42 (−0.61 to -0.23), a change of −4.5%. Scores ranged 3.42–61.3.'), []);
  assert.deepEqual(checkText(signed, 'The slope was 0.42 and the change 4.5%.').map(finding => finding.found), ['4.5%', '0.42']);
  assert.match(checkText(lock, 'The mean was -3.42.')[0].message, /−3\.42 is not in the lock/);

  // a watch word can say what to check
  assert.match(checkText({ ...lock, watch: [{ phrase: 'measured', note: 'say who measured it.' }] }, 'Flow was measured daily.')[0].message, /say who measured it/);

  // tables placed after the reference list are still checked; the list is not
  const tablesLast = ['Results follow.', '', '## References', '1. A paper that caused debate. 45.6% of N = 9.', '2. Another, 12.5%.', '', 'Table 2. Satisfaction: 99.9%, N = 500.'].join('\r\n');
  assert.deepEqual(referenceLines(tablesLast), { from: 3, to: 6 });
  assert.deepEqual(checkText(lock, tablesLast).map(finding => [finding.kind, finding.line]), [['sample-size', 7], ['number', 7]]);
  assert.equal(referenceLines('No list here.'), null);

  writeFileSync(lockPath, JSON.stringify(lock));
  const cleanPath = join(root, 'manuscript.txt');
  const driftedPath = join(root, 'drifted.txt');
  writeFileSync(cleanPath, clean);
  writeFileSync(driftedPath, drifted);
  assert.equal(run('check-claims.mjs', [lockPath]).status, 0, 'a filled lock alone must pass');
  assert.equal(run('check-claims.mjs', [lockPath, cleanPath]).status, 0);
  const failed = run('check-claims.mjs', [lockPath, cleanPath, driftedPath, '--json']);
  assert.equal(failed.status, 1);
  assert.equal(JSON.parse(failed.stdout).faults, 5);
  assert.equal(run('check-claims.mjs', [lockPath, join(root, 'missing.txt')]).status, 2);
  assert.equal(run('check-claims.mjs', [join(root, 'outline.md')]).status, 2, 'a file that is not a lock must be reported');
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

console.log('PASS — paper skill topology, intake gate, score combining, reference check and claims lock validated.');
