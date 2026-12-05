#!/usr/bin/env node
// Check a paper's lock (claims.json), and a manuscript's text against it.
// Sample sizes, percentages and decimal numbers in the text must be locked
// values; the agreed terms must be used; wording the design rules out must
// not appear. With no text file it checks the lock alone.

import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A manuscript may print a minus sign as "-" or as the typographic "−".
const toNumber = value => Number(String(value).trim().replace(/,/g, '').replace(/^−/, '-'));
const isNumeric = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(toNumber(value));

// The value of a number found at `index`, with its sign. A dash straight
// after a digit, letter or bracket is a range or a hyphen, not a minus.
function signedValue(text, index, digits) {
  const sign = text[index - 1];
  const negative = (sign === '-' || sign === '−') && !/[\w)\]%.]/.test(text[index - 2] ?? ' ');
  return negative ? -toNumber(digits) : toNumber(digits);
}
const decimalsOf = value => (String(value).split('.')[1] ?? '').length;

// A phrase matches whole words, across line breaks. A * stands for any
// ending: "caus*" matches cause, causes, caused and causal, also inside
// "heat-caused". A word that starts "non-" is left alone ("non-causal").
export function phrasePattern(phrase) {
  const words = phrase.trim().split(/\s+/).map(word => escapeRegExp(word).replace(/\\\*/g, '\\w*'));
  return new RegExp(`(?<!\\w)(?<!\\bnon-)${words.join('\\s+')}(?!\\w)`, 'gi');
}

const denial = /\b(?:not|no|cannot|can't|never|neither|nor|without|unable|rather than)\b/i;

// The sentence around a position, to see whether it denies what it names.
function sentenceAround(text, index) {
  const before = text.slice(0, index);
  const starts = [...before.matchAll(/[.!?]\s+|\n\s*\n/g)];
  const start = starts.length ? starts.at(-1).index + starts.at(-1)[0].length : 0;
  const after = /[.!?](?:\s|$)|\n\s*\n/.exec(text.slice(index));
  return text.slice(start, after ? index + after.index : text.length);
}

// Returns a list of reasons the lock cannot be used. Empty means usable.
export function validateLock(lock) {
  if (!lock || typeof lock !== 'object' || Array.isArray(lock)) return ['The lock must be one JSON object.'];
  const problems = [];
  const list = name => {
    const value = lock[name] ?? [];
    if (!Array.isArray(value)) {
      problems.push(`"${name}" must be a list.`);
      return [];
    }
    return value;
  };
  for (const name of ['samples', 'numbers', 'terms', 'banned']) {
    list(name).forEach((entry, index) => {
      if (JSON.stringify(entry).includes('TODO')) problems.push(`${name}, entry ${index + 1}: still has TODO in it. Fill it in or delete the entry.`);
    });
  }
  if (problems.length) return problems;

  const sampleIds = new Set();
  list('samples').forEach((sample, index) => {
    const where = `samples, entry ${index + 1}`;
    if (typeof sample?.id !== 'string' || !sample.id.trim()) problems.push(`${where}: needs an id.`);
    else if (sampleIds.has(sample.id)) problems.push(`${where}: the id "${sample.id}" is used twice.`);
    else sampleIds.add(sample.id);
    if (!Number.isInteger(sample?.n) || sample.n <= 0) problems.push(`${where}: n must be a whole number above zero.`);
    if (typeof sample?.label !== 'string' || !sample.label.trim()) problems.push(`${where}: needs a label, the exact words the paper uses for this group.`);
  });

  const numberIds = new Set();
  list('numbers').forEach((number, index) => {
    const where = `numbers, entry ${index + 1}`;
    if (typeof number?.id !== 'string' || !number.id.trim()) problems.push(`${where}: needs an id.`);
    else if (numberIds.has(number.id)) problems.push(`${where}: the id "${number.id}" is used twice.`);
    else numberIds.add(number.id);
    if (!isNumeric(number?.value)) problems.push(`${where}: value must be a number.`);
    if (typeof number?.source !== 'string' || !number.source.trim()) problems.push(`${where}: needs a source, the results file the number came from.`);
    if (number?.of !== undefined && !sampleIds.has(number.of)) problems.push(`${where}: "of" names a sample that is not in the lock (${number.of}).`);
    if (number?.count !== undefined && (!Number.isInteger(number.count) || number.count < 0)) problems.push(`${where}: count must be a whole number.`);
    if (number?.interval !== undefined && (!Array.isArray(number.interval) || !number.interval.every(isNumeric))) problems.push(`${where}: interval must be a list of numbers.`);
  });

  if (!list('ignore').every(isNumeric)) problems.push('"ignore" must be a list of numbers.');
  list('terms').forEach((term, index) => {
    const fine = typeof term?.use === 'string' && term.use.trim() && Array.isArray(term.not) && term.not.length && term.not.every(word => typeof word === 'string' && word.trim());
    if (!fine) problems.push(`terms, entry ${index + 1}: needs "use" (the agreed term) and "not" (the words it replaces).`);
  });
  list('banned').forEach((entry, index) => {
    if (typeof entry?.phrase !== 'string' || !entry.phrase.trim()) problems.push(`banned, entry ${index + 1}: needs a phrase.`);
    if (typeof entry?.because !== 'string' || !entry.because.trim()) problems.push(`banned, entry ${index + 1}: needs "because", the reason it is ruled out.`);
  });
  list('watch').forEach((entry, index) => {
    if (typeof entry?.phrase !== 'string' || !entry.phrase.trim()) problems.push(`watch, entry ${index + 1}: needs a phrase.`);
  });
  return problems;
}

// Faults inside the lock itself: a percentage that is not its own count's share.
export function checkLock(lock) {
  const findings = [];
  const samples = new Map((lock.samples ?? []).map(sample => [sample.id, sample]));
  for (const number of lock.numbers ?? []) {
    if (number.unit !== '%' || number.count === undefined || number.of === undefined) continue;
    const sample = samples.get(number.of);
    const share = (100 * number.count) / sample.n;
    const tolerance = 0.5 * 10 ** -decimalsOf(number.value) + 1e-9;
    if (Math.abs(share - toNumber(number.value)) > tolerance) {
      findings.push({
        kind: 'lock',
        found: number.id,
        message: `"${number.id}" says ${number.value}%, but ${number.count} of ${sample.n} is ${share.toFixed(Math.max(1, decimalsOf(number.value)))}%.`,
      });
    }
  }
  return findings;
}

const blank = match => match.replace(/[^\n]/g, ' ');

const referenceHeading = /^[ \t]*(?:#+[ \t]*)?(?:\d+\.?[ \t]+)?(?:references|bibliography|works cited)[ \t]*$/i;
const afterReferences = /^[ \t]*(?:#+[ \t]*\S|(?:Tables?|Figures?|Figs?\.?|Appendix|Appendices|Supplement\w*|Supporting)\b)/i;

// The reference list holds other people's titles and numbers, so it is not
// checked. It runs from its heading to the next heading, table or figure.
// Returns the first and last line skipped, or null when there is no list.
export function referenceLines(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const from = lines.findIndex(line => referenceHeading.test(line));
  if (from < 0) return null;
  let to = lines.length - 1;
  for (let index = from + 1; index < lines.length; index += 1) {
    if (afterReferences.test(lines[index])) {
      to = index - 1;
      break;
    }
  }
  return { from: from + 1, to: to + 1 };
}

function withoutReferences(text) {
  const span = referenceLines(text);
  if (!span) return text;
  return text.split('\n').map((line, index) => (index + 1 >= span.from && index + 1 <= span.to ? blank(line) : line)).join('\n');
}

// A line such as "2.1 Setting" is a numbered heading; "41.7 per cent of
// households" at the start of a wrapped line is not.
function maskHeadingNumber(line) {
  const match = /^([ \t]*(?:#+[ \t]*)?)(\d+(?:\.\d+)+\.?)([ \t]+)(.*)$/.exec(line);
  if (!match) return line;
  const rest = match[4].trim();
  const heading = match[1].includes('#')
    || (/^[A-Z]/.test(rest) && rest.split(/\s+/).length <= 8 && !/[.!?,;:]$/.test(rest) && !/[%\d]/.test(rest));
  return heading ? `${match[1]}${' '.repeat(match[2].length)}${match[3]}${match[4]}` : line;
}

// Numbers that are labels and not results: links, DOIs, heading and table
// numbers, version-like strings.
function maskLabels(text) {
  return text
    .split('\n').map(maskHeadingNumber).join('\n')
    .replace(/https?:\/\/\S+|\b10\.\d{4,9}\/\S+/g, blank)
    .replace(/\b(?:Tables?|Figures?|Figs?\.?|Sections?|Appendix|Appendices|Equations?|Eqs?\.?|Chapters?)\s+S?\d+(?:\.\d+)*/gi, blank)
    .replace(/(?<![\w.])\d+(?:\.\d+){2,}/g, blank);
}

export function checkText(lock, text, file = 'text') {
  const findings = [];
  const content = withoutReferences(text.replace(/\r\n?/g, '\n'));
  const lineStarts = [0];
  for (let index = 0; index < content.length; index += 1) if (content[index] === '\n') lineStarts.push(index + 1);
  const lineOf = index => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (lineStarts[middle] <= index) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };
  // the words around the fault, not the start of a long line
  const excerptAt = (index, length) => {
    const from = Math.max(0, index - 70);
    const to = Math.min(content.length, index + length + 70);
    const piece = content.slice(from, to).replace(/\s+/g, ' ').trim();
    return `${content.slice(0, from).trim() ? '...' : ''}${piece}${content.slice(to).trim() ? '...' : ''}`;
  };
  const add = (kind, index, found, message) => findings.push({ kind, file, line: lineOf(index), found, message, excerpt: excerptAt(index, found.length) });

  // wording
  for (const entry of lock.banned ?? []) {
    for (const match of content.matchAll(phrasePattern(entry.phrase))) {
      const word = match[0].replace(/\s+/g, ' ');
      if (denial.test(sentenceAround(content, match.index))) {
        add('watch', match.index, match[0], `"${word}" is ruled out (${entry.because}), but this sentence seems to deny it. Check that it does.`);
      } else {
        add('banned', match.index, match[0], `"${word}" is ruled out: ${entry.because}`);
      }
    }
  }
  for (const term of lock.terms ?? []) {
    for (const other of term.not) {
      for (const match of content.matchAll(phrasePattern(other))) {
        add('term', match.index, match[0], `"${match[0].replace(/\s+/g, ' ')}": the agreed term is "${term.use}".`);
      }
    }
  }
  for (const entry of lock.watch ?? []) {
    for (const match of content.matchAll(phrasePattern(entry.phrase))) {
      add('watch', match.index, match[0], `"${match[0].replace(/\s+/g, ' ')}": ${entry.note ?? 'check that a result stands behind this word.'}`);
    }
  }

  // numbers
  const sizes = new Set([
    ...(lock.samples ?? []).map(sample => sample.n),
    ...(lock.numbers ?? []).filter(number => number.count !== undefined).map(number => number.count),
  ]);
  const values = new Set([
    ...(lock.numbers ?? []).flatMap(number => [number.value, ...(number.interval ?? [])]),
    ...(lock.ignore ?? []),
  ].map(toNumber));

  let numbers = maskLabels(content);
  const sizeList = [...sizes].sort((a, b) => a - b).join(', ') || 'none';
  for (const match of numbers.matchAll(/(?<![A-Za-z])[Nn]\s*=\s*(\d[\d,]*)/g)) {
    if (!sizes.has(toNumber(match[1]))) add('sample-size', match.index, match[0], `${match[0].replace(/\s+/g, ' ')} is not a locked sample size or count (locked: ${sizeList}).`);
  }
  // "between 30 and 45%": the first figure of a range is a percentage too
  for (const match of numbers.matchAll(/(?<![\w.,])(\d{1,3})\s*(?:to|and|or|-|–|—)\s*\d[\d,]*(?:\.\d+)?\s*(?:%|percent\b|per\s+cent\b)/gi)) {
    if (toNumber(match[1]) <= 100 && !values.has(toNumber(match[1]))) add('number', match.index, match[1], `${match[1]}% is not in the lock.`);
  }
  const percent = /(?<![\w.,])(\d[\d,]*(?:\.\d+)?)\s*(?:%|percent\b|per\s+cent\b)/gi;
  const shown = value => String(value).replace('-', '−');
  for (const match of numbers.matchAll(percent)) {
    const value = signedValue(numbers, match.index, match[1]);
    if (!values.has(value)) add('number', match.index, match[0], `${value < 0 ? shown(`-${match[1]}`) : match[1]}% is not in the lock.`);
  }
  numbers = numbers.replace(percent, blank);
  for (const match of numbers.matchAll(/(?<![\w.,])\d[\d,]*\.\d+/g)) {
    const value = signedValue(numbers, match.index, match[0]);
    if (!values.has(value)) add('number', match.index, match[0], `${value < 0 ? shown(`-${match[0]}`) : match[0]} is not in the lock.`);
  }

  return findings.sort((a, b) => a.line - b.line);
}

export function summarise(findings) {
  const faults = findings.filter(finding => finding.kind !== 'watch');
  return { faults: faults.length, toLookAt: findings.length - faults.length, clean: faults.length === 0 };
}

function main(argv) {
  const json = argv.includes('--json');
  const paths = argv.filter(argument => !argument.startsWith('--'));
  if (!paths.length) {
    console.error('Usage: node check-claims.mjs <claims.json> [text file ...] [--json]');
    return 2;
  }
  const [lockPath, ...textPaths] = paths.map(path => resolve(path));
  for (const path of [lockPath, ...textPaths]) {
    if (!existsSync(path)) {
      console.error(`No such file: ${path}`);
      return 2;
    }
  }
  let lock;
  try {
    lock = JSON.parse(readFileSync(lockPath, 'utf8').replace(/^﻿/, ''));
  } catch (error) {
    console.error(`The lock is not readable as JSON: ${error.message}`);
    return 2;
  }
  const problems = validateLock(lock);
  if (problems.length) {
    console.error('The lock is not ready to check against:');
    for (const problem of problems) console.error(`  ${problem}`);
    return 2;
  }

  const texts = textPaths.map(path => ({ file: basename(path), text: readFileSync(path, 'utf8') }));
  const findings = [
    ...checkLock(lock).map(finding => ({ ...finding, file: basename(lockPath) })),
    ...texts.flatMap(({ file, text }) => checkText(lock, text, file)),
  ];
  const notChecked = texts.map(({ file, text }) => ({ file, lines: referenceLines(text) })).filter(entry => entry.lines);
  const summary = summarise(findings);
  if (json) {
    console.log(JSON.stringify({ ...summary, files: texts.map(({ file }) => file), notChecked, findings }, null, 2));
    return summary.clean ? 0 : 1;
  }

  const count = (name, word) => `${(lock[name] ?? []).length} ${word}${(lock[name] ?? []).length === 1 ? '' : 's'}`;
  console.log(`Lock: ${count('samples', 'sample')}, ${count('numbers', 'number')}, ${count('terms', 'agreed term')}, ${count('banned', 'ruled-out phrase')}.`);
  if (!textPaths.length) console.log('No text file given: only the lock itself was checked.');
  let current;
  for (const finding of findings) {
    if (finding.file !== current) {
      current = finding.file;
      console.log(`\n${current}`);
    }
    const where = finding.line ? `line ${finding.line}`.padEnd(10) : ''.padEnd(10);
    console.log(`  ${where}${finding.kind === 'watch' ? 'look at' : 'FAULT  '}  ${finding.message}`);
    if (finding.excerpt) console.log(`            > ${finding.excerpt}`);
  }
  for (const { file, lines } of notChecked) console.log(`\n${file}: reference list not checked (lines ${lines.from} to ${lines.to}).`);
  console.log(`\n${summary.faults} fault${summary.faults === 1 ? '' : 's'}, ${summary.toLookAt} word${summary.toLookAt === 1 ? '' : 's'} to look at.`);
  return summary.clean ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(main(process.argv.slice(2)));
}
