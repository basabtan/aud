#!/usr/bin/env node
// List the intake items that are still open.
// Exit 0: nothing "needed first" is open. Exit 1: something is. Exit 2: unreadable sheet.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
    item.proposed = /^PROPOSED\b/i.test(item.answer);
    item.open = item.answer === '' || /^TODO\b/i.test(item.answer) || item.proposed;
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
  const summary = summarise(items);
  const ready = summary.neededFirstOpen.length === 0;
  if (json) {
    console.log(JSON.stringify({ ready, ...summary }, null, 2));
  } else {
    const waiting = new Set(summary.proposed.map(item => item.id));
    const line = item => `  ${item.id}  ${item.title}${waiting.has(item.id) ? '  (proposed, waiting for the author to confirm)' : ''}`;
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
