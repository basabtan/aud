#!/usr/bin/env node
// Check a reference list against the public Crossref service (and DataCite
// for DOIs Crossref does not hold):
// does each DOI exist, does its title match the one cited, and does a
// retraction or correction notice point at it.
// It does NOT check that a source supports the sentence citing it.
//
// Input: a JSON file holding an array of { "key": "...", "doi": "...", "title": "..." }
// (title optional), or a text file with one DOI per line.
// Exit 0: nothing to fix. Exit 1: at least one problem. Exit 2: bad input or no network.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const endpoint = 'https://api.crossref.org/works/';
const dataciteEndpoint = 'https://api.datacite.org/dois/';
const handleEndpoint = 'https://doi.org/api/handles/';
const agent = 'paper-skill-reference-check/1.0';

export function cleanDoi(value) {
  return String(value ?? '').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
}

function words(title) {
  return new Set(String(title ?? '')
    .toLowerCase()
    .replace(/^retracted( article)?:\s*/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter(word => word.length > 2));
}

// Share of words the two titles have in common, 0 to 1.
export function titleMatch(cited, found) {
  const a = words(cited);
  const b = words(found);
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / Math.max(a.size, b.size);
}

// True when the cited title opens with the whole recorded title, followed by a
// colon or dash, so the record is the short form of the same title.
export function startsWithTitle(cited, found) {
  const norm = value => String(value ?? '').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const a = norm(cited);
  const b = norm(found);
  return b.length > 0 && a.startsWith(b) && /^\s*[:–—-]/.test(a.slice(b.length));
}

export function parseInput(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith('[')) {
    return JSON.parse(trimmed).map((entry, index) => ({
      key: entry.key ?? String(index + 1),
      doi: cleanDoi(entry.doi),
      title: entry.title ?? null,
    }));
  }
  return trimmed.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'))
    .map((line, index) => ({ key: String(index + 1), doi: cleanDoi(line), title: null }));
}

export async function checkReference(reference, fetchImpl = fetch) {
  const result = { key: reference.key, doi: reference.doi, status: 'ok', problems: [] };
  if (!reference.doi) {
    result.status = 'problem';
    result.problems.push('No DOI given. Check this reference by hand at the publisher.');
    return result;
  }
  const response = await fetchImpl(endpoint + encodeURIComponent(reference.doi), { headers: { 'User-Agent': agent } });
  let record;
  if (response.status === 404) {
    // Reports from public bodies (EU, OECD, statistics offices) often register
    // their DOIs with DataCite, not Crossref. Ask there before calling it missing.
    const datacite = await fetchImpl(dataciteEndpoint + encodeURIComponent(reference.doi), { headers: { 'User-Agent': agent } });
    if (!datacite.ok) {
      // Last resort: the DOI system itself says whether the DOI exists at all
      // (some agencies, such as the EU Publications Office, have no open title record).
      const handle = await fetchImpl(handleEndpoint + encodeURIComponent(reference.doi), { headers: { 'User-Agent': agent } });
      const exists = handle.ok && (await handle.json()).responseCode === 1;
      result.status = 'problem';
      result.problems.push(exists
        ? 'The DOI exists, but its agency publishes no title record that can be checked here. Open it and check the title by hand.'
        : 'No registration agency has a record of this DOI. It may be mistyped, or the reference may not exist.');
      return result;
    }
    const attributes = (await datacite.json()).data?.attributes ?? {};
    record = { title: [attributes.titles?.[0]?.title ?? null], issued: { 'date-parts': [[attributes.publicationYear ?? null]] } };
    result.notes = ['Registered with DataCite, not Crossref; retraction notices are not checked there.'];
  } else if (!response.ok) {
    throw new Error(`Crossref answered ${response.status} for ${reference.doi}.`);
  } else {
    record = (await response.json()).message ?? {};
  }
  result.foundTitle = record.title?.[0] ?? null;
  result.year = record.issued?.['date-parts']?.[0]?.[0] ?? null;
  if (reference.title) {
    const full = [result.foundTitle, ...(record.subtitle ?? [])].filter(Boolean).join(': ');
    result.titleMatch = Number(Math.max(titleMatch(reference.title, result.foundTitle), titleMatch(reference.title, full)).toFixed(2));
    // Only when the record has no subtitle: a recorded subtitle that differs
    // from the citation identifies a different publication in the same series.
    if (result.titleMatch < 0.6 && !(record.subtitle ?? []).length && startsWithTitle(reference.title, result.foundTitle)) {
      // A report series often records only the short title ("Saudi Arabia")
      // while the citation gives the full one ("Saudi Arabia: 2016 Article IV ...").
      result.notes = [...(result.notes ?? []), `The record's title is shorter: "${result.foundTitle}". The cited title begins with it.`];
    } else if (result.titleMatch < 0.6) {
      result.problems.push(`The title on record does not match the one cited: "${result.foundTitle}".`);
    }
  }
  for (const notice of record['updated-by'] ?? []) {
    const type = String(notice.type ?? '').toLowerCase();
    if (/retract|withdraw|removal/.test(type)) {
      result.problems.push(`Retraction notice: ${notice.DOI}.`);
    } else if (/concern/.test(type)) {
      result.problems.push(`Expression of concern: ${notice.DOI}.`);
    } else {
      result.notes = [...(result.notes ?? []), `${notice.label ?? notice.type}: ${notice.DOI}`];
    }
  }
  if (result.problems.length) result.status = 'problem';
  return result;
}

export async function checkReferences(references, fetchImpl = fetch) {
  const results = [];
  for (const reference of references) results.push(await checkReference(reference, fetchImpl));
  return results;
}

async function main(argv) {
  const json = argv.includes('--json');
  const file = argv.find(argument => !argument.startsWith('--'));
  if (!file) {
    console.error('Usage: node check-references.mjs <references.json | dois.txt> [--json]');
    return 2;
  }
  let results;
  try {
    results = await checkReferences(parseInput(readFileSync(resolve(file), 'utf8')));
  } catch (error) {
    console.error(`Could not finish the check: ${error.message}`);
    return 2;
  }
  const problems = results.filter(result => result.status === 'problem');
  if (json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    for (const result of results) {
      console.log(`${result.status === 'ok' ? 'ok     ' : 'PROBLEM'}  [${result.key}] ${result.doi || '(no DOI)'}${result.foundTitle ? `  ${result.foundTitle}` : ''}`);
      for (const problem of result.problems) console.log(`           ${problem}`);
      for (const note of result.notes ?? []) console.log(`           note: ${note}`);
    }
    console.log(`${results.length} checked, ${problems.length} with a problem.`);
    console.log('This confirms the references exist. It does not confirm they support the sentences citing them.');
  }
  return problems.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(await main(process.argv.slice(2)));
}
