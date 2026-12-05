#!/usr/bin/env node
// Check a paper's lock (claims.json), and a manuscript's text against it.
// Sample sizes, percentages and decimal numbers in the text must be locked
// values; the agreed terms must be used; wording the design rules out must
// not appear. With no text file it checks the lock alone.

import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isNumeric = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value));
const toNumber = value => Number(String(value).replace(/,/g, ''));
const decimalsOf = value => (String(value).split('.')[1] ?? '').length;

// A phrase matches whole words, across line breaks. A trailing * stands for
// any ending: "caus*" matches cause, causes, caused and causal.
export function phrasePattern(phrase) {
  const words = phrase.trim().split(/\s+/).map(word => escapeRegExp(word).replace(/\\\*/g, '\\w*'));
  return new RegExp(`(?<![\\w-])${words.join('\\s+')}(?![\\w-])`, 'gi');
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

// The reference list holds other people's titles and numbers; stop before it.
function body(text) {
  const heading = /^[ \t]*(?:#+[ \t]*)?(?:\d+\.?[ \t]+)?(?:references|bibliography|works cited)[ \t]*$/im.exec(text);
  return heading ? text.slice(0, heading.index) : text;
}

// Numbers that are labels and not results: links, DOIs, heading and table
// numbers, version-like strings.
function maskLabels(text) {
  return text
    .replace(/https?:\/\/\S+|\b10\.\d{4,9}\/\S+/g, blank)
    .replace(/^[ \t]*(?:#+[ \t]*)?\d+(?:\.\d+)+\.?(?=[ \t])/gm, blank)
    .replace(/\b(?:Tables?|Figures?|Figs?\.?|Sections?|Appendix|Appendices|Equations?|Eqs?\.?|Chapters?)\s+S?\d+(?:\.\d+)*/gi, blank)
    .replace(/(?<![\w.])\d+(?:\.\d+){2,}/g, blank);
}

export function checkText(lock, text, file = 'text') {
  const findings = [];
  const content = body(text.replace(/\r\n?/g, '\n'));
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
  const excerptAt = index => {
    const line = lineOf(index);
    const end = line < lineStarts.length ? lineStarts[line] - 1 : content.length;
    const whole = content.slice(lineStarts[line - 1], end).trim();
    return whole.length > 160 ? `${whole.slice(0, 157)}...` : whole;
  };
  const add = (kind, index, found, message) => findings.push({ kind, file, line: lineOf(index), found, message, excerpt: excerptAt(index) });

  // wording
  for (const entry of lock.banned ?? []) {
    for (const match of content.matchAll(phrasePattern(entry.phrase))) {
      add('banned', match.index, match[0], `"${match[0].replace(/\s+/g, ' ')}" is ruled out: ${entry.because}`);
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
      add('watch', match.index, match[0], `"${match[0].replace(/\s+/g, ' ')}": check that a result stands behind this word.`);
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
  const percent = /(?<![\w.,])(\d[\d,]*(?:\.\d+)?)\s*(?:%|percent\b|per\s+cent\b)/gi;
  for (const match of numbers.matchAll(percent)) {
    if (!values.has(toNumber(match[1]))) add('number', match.index, match[0], `${match[1]}% is not in the lock.`);
  }
  numbers = numbers.replace(percent, blank);
  for (const match of numbers.matchAll(/(?<![\w.,])\d[\d,]*\.\d+/g)) {
    if (!values.has(toNumber(match[0]))) add('number', match.index, match[0], `${match[0]} is not in the lock.`);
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

  const findings = [
    ...checkLock(lock).map(finding => ({ ...finding, file: basename(lockPath) })),
    ...textPaths.flatMap(path => checkText(lock, readFileSync(path, 'utf8'), basename(path))),
  ];
  const summary = summarise(findings);
  if (json) {
    console.log(JSON.stringify({ ...summary, files: textPaths.map(path => basename(path)), findings }, null, 2));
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
  console.log(`\n${summary.faults} fault${summary.faults === 1 ? '' : 's'}, ${summary.toLookAt} word${summary.toLookAt === 1 ? '' : 's'} to look at.`);
  return summary.clean ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(main(process.argv.slice(2)));
}
