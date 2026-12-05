#!/usr/bin/env node
// Create a paper root from the templates in ../assets.
// Never overwrites a file that already exists.

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(skillRoot, 'assets');

// template file -> where it goes inside the paper root
export const layout = {
  'intake.md': 'intake.md',
  'ceiling.md': 'ceiling.md',
  'claims.json': 'claims.json',
  'outline.md': 'outline.md',
  'page.md': 'page.md',
  'rubric.md': 'rubric.md',
  'benchmarks.md': 'benchmarks.md',
  'requirements.md': 'requirements.md',
  'versions.md': 'versions.md',
  'handover.md': 'handover.md',
  'request.md': 'requests/request-template.md',
  'round-report.md': 'audits/round-report-template.md',
  'latest.md': 'audits/latest.md',
};

function isInside(child, parent) {
  const path = relative(parent, child);
  return path === '' || (!path.startsWith('..') && !path.startsWith(sep) && !/^[A-Za-z]:/.test(path));
}

export function createPaper(root) {
  const target = resolve(root);
  if (isInside(target, skillRoot)) {
    throw new Error('A paper cannot live inside the skill itself. Choose a folder that belongs to the paper.');
  }
  const created = [];
  const kept = [];
  for (const [template, destination] of Object.entries(layout)) {
    const to = join(target, destination);
    if (existsSync(to)) {
      kept.push(destination);
      continue;
    }
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(assets, template), to);
    created.push(destination);
  }
  return { root: target, created, kept };
}

function main(argv) {
  const index = argv.indexOf('--root');
  const root = index >= 0 ? argv[index + 1] : undefined;
  if (!root) {
    console.error('Usage: node new-paper.mjs --root <folder for this paper>');
    return 2;
  }
  let result;
  try {
    result = createPaper(root);
  } catch (error) {
    console.error(error.message);
    return 2;
  }
  console.log(`Paper root: ${result.root}`);
  for (const file of result.created) console.log(`  created  ${file}`);
  for (const file of result.kept) console.log(`  kept     ${file} (already there)`);
  if (!result.created.length) console.log('Nothing to create.');
  else if (result.created.includes('intake.md')) console.log('Next: fill intake.md, then run check-intake.mjs.');
  else console.log('Next: the new files are blank templates. See "Pick the stage" in SKILL.md for when each is filled.');
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(main(process.argv.slice(2)));
}
