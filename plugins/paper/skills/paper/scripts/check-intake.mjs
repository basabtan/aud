#!/usr/bin/env node
// List the intake items that are still open.
// Exit 0: nothing "needed first" is open. Exit 1: something is. Exit 2: unreadable sheet.

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const heading = /^### ([A-Z]\d+)\. (.+?) \[(needed first|can wait)\]\s*$/;

export function parseIntake(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const items = [];
  let current = null;
  let inAnswer = false;
  for (const line of lines) {
    const match = heading.exec(line);
    if (match) {
      current = { id: match[1], title: match[2], need: match[3], answer: '' };
      items.push(current);
      inAnswer = false;
      continue;
    }
    if (/^#{1,3} /.test(line)) {
      current = null;
      inAnswer = false;
      continue;
    }
    if (!current) continue;
    if (!inAnswer && /^Answer:/.test(line)) {
      inAnswer = true;
      current.answer = line.replace(/^Answer:/, '').trim();
      continue;
    }
    if (inAnswer) current.answer = `${current.answer}\n${line}`.trim();
  }
  for (const item of items) {
    // PROPOSED: an answer the assistant suggests and the author has not yet confirmed.
    // It counts wherever it appears, not only at the start of the answer.
    item.proposed = /^PROPOSED\b/i.test(item.answer) || /\bPROPOSED\b/.test(item.answer);
    item.open = item.answer === '' || /^TODO\b/i.test(item.answer) || item.proposed;
    // A3 is a look-up: it is settled only when someone has opened the ranking
    // itself. Links and dates alone are not enough, because a search summary
    // carries both. The answer needs a "Seen at the source:" line with who and when.
    if (item.id === 'A3' && !item.open && !sourceSeen(item.answer)) {
      item.open = true;
      item.reason = 'no "Seen at the source:" line with who and when';
    }
  }
  return items;
}

const month = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
const datePattern = new RegExp(`\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2} ${month} \\d{4}\\b|\\b${month} \\d{1,2},? \\d{4}\\b`, 'i');

export function sourceSeen(answer) {
  const seen = /^Seen at the source:(.*)$/im.exec(answer);
  if (!seen || /\bTODO\b/i.test(seen[1]) || !datePattern.test(seen[1])) return false;
  // Someone must be named, not only a date.
  const who = seen[1].replace(datePattern, ' ').replace(/[^\p{L}]+/gu, ' ').trim();
  return /\p{L}{2,}/u.test(who);
}

// F2 "yes" is settled only when the page brief beside the sheet is filled.
export function checkPageBrief(items, pageText) {
  const f2 = items.find(item => item.id === 'F2');
  if (!f2 || f2.open || /^(none|no)\b/i.test(f2.answer)) return items;
  if (pageText === null) {
    f2.open = true;
    f2.reason = 'the paper gets a page, but page.md is missing';
  } else if (/\bTODO\b|\bPROPOSED\b/.test(pageText)) {
    f2.open = true;
    f2.reason = 'the paper gets a page, but page.md still has open answers';
  }
  return items;
}

export function summarise(items) {
  const open = items.filter(item => item.open);
  return {
    total: items.length,
    answered: items.length - open.length,
    proposed: items.filter(item => item.proposed).map(({ id, title }) => ({ id, title })),
    neededFirstOpen: open.filter(item => item.need === 'needed first').map(({ id, title }) => ({ id, title })),
    canWaitOpen: open.filter(item => item.need === 'can wait').map(({ id, title }) => ({ id, title })),
  };
}

function main(argv) {
  const json = argv.includes('--json');
  const file = argv.find(argument => !argument.startsWith('--'));
  if (!file) {
    console.error('Usage: node check-intake.mjs <paper-root>/intake.md [--json]');
    return 2;
  }
  let text;
  try {
    text = readFileSync(resolve(file), 'utf8');
  } catch {
    console.error(`Cannot read ${file}. Create the paper root first with new-paper.mjs.`);
    return 2;
  }
  const items = parseIntake(text);
  if (items.length === 0) {
    console.error('No intake questions found. The headings must keep the form "### A1. Title [needed first]".');
    return 2;
  }
  let pageText = null;
  try {
    pageText = readFileSync(join(dirname(resolve(file)), 'page.md'), 'utf8');
  } catch {
    // no page brief beside the sheet
  }
  checkPageBrief(items, pageText);
  const summary = summarise(items);
  const ready = summary.neededFirstOpen.length === 0;
  if (json) {
    console.log(JSON.stringify({ ready, ...summary }, null, 2));
  } else {
    const waiting = new Set(summary.proposed.map(item => item.id));
    const reasons = new Map(items.filter(item => item.reason).map(item => [item.id, item.reason]));
    const note = item => (waiting.has(item.id) ? '  (proposed, waiting for the author to confirm)' : reasons.has(item.id) ? `  (${reasons.get(item.id)})` : '');
    const line = item => `  ${item.id}  ${item.title}${note(item)}`;
    console.log(`Intake: ${summary.answered} of ${summary.total} answered.`);
    if (summary.neededFirstOpen.length) {
      console.log('Needed first, still open:');
      for (const item of summary.neededFirstOpen) console.log(line(item));
    }
    if (summary.canWaitOpen.length) {
      console.log('Can wait, still open:');
      for (const item of summary.canWaitOpen) console.log(line(item));
    }
    console.log(ready ? 'Ready for the ceiling check.' : 'Not ready: answer the "needed first" items before drafting or scoring.');
  }
  return ready ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(main(process.argv.slice(2)));
}
