#!/usr/bin/env node
// Combine the reviewers' json blocks for one round.
// Middle score per dimension, middle recommendation, spread between reviewers,
// and the change against the accepted version when --previous is given.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const scale = ['reject', 'major revision', 'minor revision', 'accept'];
export const noise = 2; // a change smaller than this is within what reviewers differ by

// Middle value; with an even count, the lower of the two middle values.
function middle(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

export function combine(reviews, previous = null) {
  if (!Array.isArray(reviews) || reviews.length < 2) {
    throw new Error('Need at least two reviews; the rubric asks for three.');
  }
  const dimensions = Object.keys(reviews[0].scores ?? {});
  if (dimensions.length === 0) throw new Error('The first review has no scores.');
  for (const review of reviews) {
    const keys = Object.keys(review.scores ?? {});
    const same = keys.length === dimensions.length && dimensions.every(key => keys.includes(key));
    if (!same) throw new Error(`Reviewer ${review.reviewer ?? '?'} scored different dimensions from the first reviewer.`);
    for (const key of dimensions) {
      if (!Number.isInteger(review.scores[key]) || review.scores[key] < 0) {
        throw new Error(`Reviewer ${review.reviewer ?? '?'}: score for "${key}" must be a whole number of 0 or more.`);
      }
    }
    if (!scale.includes(review.recommendation)) {
      throw new Error(`Reviewer ${review.reviewer ?? '?'}: recommendation must be one of ${scale.join(', ')}.`);
    }
  }

  const perDimension = {};
  for (const key of dimensions) {
    const values = reviews.map(review => review.scores[key]);
    perDimension[key] = {
      scores: values,
      middle: middle(values),
      spread: Math.max(...values) - Math.min(...values),
    };
  }
  const total = dimensions.reduce((sum, key) => sum + perDimension[key].middle, 0);
  const majors = reviews.map(review => (review.concerns ?? []).filter(concern => concern.level === 'major'));
  const needs = {};
  for (const concern of majors.flat()) needs[concern.needs ?? 'unstated'] = (needs[concern.needs ?? 'unstated'] ?? 0) + 1;

  const result = {
    reviewers: reviews.map(review => review.reviewer ?? '?'),
    reviewerCount: reviews.length,
    perDimension,
    total,
    reviewerTotals: reviews.map(review => dimensions.reduce((sum, key) => sum + review.scores[key], 0)),
    recommendation: scale[middle(reviews.map(review => scale.indexOf(review.recommendation)))],
    wideSpread: dimensions.filter(key => perDimension[key].spread >= 3),
    majorConcernsRaised: { perReviewer: majors.map(list => list.length), byNeed: needs },
    notes: [],
  };
  if (reviews.length === 2) result.notes.push('Only two reviews: the lower score was taken on each dimension.');
  if (reviews.length % 2 === 0 && reviews.length > 2) result.notes.push('Even number of reviews: the lower middle score was taken.');
  result.notes.push('Major concerns are counted as raised, before merging duplicates between reviewers.');

  if (previous) {
    const change = total - previous.total;
    result.againstAccepted = {
      previousTotal: previous.total,
      change,
      movement: change >= noise ? 'up' : change <= -noise ? 'down' : 'within reviewer noise',
      perDimension: Object.fromEntries(dimensions
        .filter(key => previous.perDimension?.[key])
        .map(key => [key, perDimension[key].middle - previous.perDimension[key].middle])),
    };
  }
  return result;
}

function main(argv) {
  const options = {};
  let folder;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--previous' || argv[index] === '--out') {
      options[argv[index]] = argv[index + 1];
      index += 1;
    } else if (!folder) {
      folder = argv[index];
    }
  }
  if (!folder) {
    console.error('Usage: node combine-scores.mjs <round-folder> [--previous <score.json>] [--out <score.json>]');
    return 2;
  }
  const option = name => options[name];
  try {
    const files = readdirSync(resolve(folder)).filter(name => /^reviewer-.+\.json$/i.test(name)).sort();
    if (files.length === 0) throw new Error(`No reviewer-*.json files in ${folder}.`);
    const reviews = files.map(name => JSON.parse(readFileSync(join(resolve(folder), name), 'utf8')));
    const previousFile = option('--previous');
    const previous = previousFile ? JSON.parse(readFileSync(resolve(previousFile), 'utf8')) : null;
    const result = combine(reviews, previous);
    const text = `${JSON.stringify(result, null, 2)}\n`;
    const out = option('--out');
    if (out) {
      writeFileSync(resolve(out), text);
      // Say the result in one line, so nobody has to open the file to learn it.
      console.log(`Middle total ${result.total} (reviewers ${result.reviewerTotals.join(', ')}), ${result.recommendation}. Written to ${out}.`);
    } else {
      process.stdout.write(text);
    }
    return 0;
  } catch (error) {
    console.error(error.message);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(main(process.argv.slice(2)));
}
