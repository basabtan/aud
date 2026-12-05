# The lock and the outline

Two files are written before any prose: `claims.json`, the lock, and
`outline.md`. Both exist because faults that reviewers punish are cheap to
prevent at the start and expensive to find in a finished draft.

## The lock: claims.json

Prose drifts. A percentage is retyped one digit off, a group is called three
different things, a sentence says "caused" in a paper whose design cannot show
cause. Each is small, each costs a round, and a reviewer who finds one stops
trusting the rest.

The lock is the one place the paper's numbers and wording are written down.
The builder pulls from it, and `scripts/check-claims.mjs` checks every built
text against it.

| Part | What goes in | When |
|---|---|---|
| `samples` | Each group the paper counts: its size, and the exact words used for it everywhere | Ceiling check |
| `terms` | The one term for each thing, and the other words for it that must not appear | Ceiling check |
| `banned` | Words and phrases the design rules out, each with the line of intake B5 that rules it out | Ceiling check |
| `watch` | Verdict words that are fine only when a result stands behind them | Ceiling check |
| `numbers` | Every result the text states: value, unit, what it is, and the results file it came from | Round 0, then through the new-number protocol |
| `ignore` | Numbers that are conventions and not results, such as a 95 per cent confidence level | As they come up |

### Filling it

- **Samples.** One entry for each group that appears with a count: everyone
  approached, everyone who answered, each subgroup that gets its own figure.
  The label is the wording the paper will use every time. "Respondents" and
  "participants" for the same people reads as two groups. Count each group
  from the file yourself. Where the notes and the file disagree, lock what the
  file holds and put the disagreement to the author. A group whose size nobody
  can count yet is left out and goes on the list of facts to ask for.
- **Terms.** `use` is the one term; `not` lists the other words for it. Give
  both singular and plural, or end the word with `*`.
- **Banned.** Go through intake B5 line by line and ask what a careless
  sentence breaking it would say. "No causal claim" becomes entries such as
  `caus*`, `led to`, `effect of`, `impact of`, `due to`. "No national
  estimate" becomes `nationally`, `the population of`. A `*` stands for any
  ending, here and in `terms` and `watch`. A sentence that denies the thing
  ("this design cannot show what causes it") is not a fault: the script lists
  it to be looked at. Not every B5 line gives a phrase. "No claim about
  individuals" has no word that marks it; leave it to the reviewers and the
  claim ledger, and do not invent a phrase to fill the list.
- **Watch.** Words that are right only sometimes. Each may carry a `note`
  saying what to check, such as `"note": "say who measured it"`; without one
  the script asks whether a result stands behind the word.
- **Numbers.** Enter each from the results file, never from an earlier draft
  or a chat. `value` is written in quotes, exactly as the paper prints it, so
  that "0.80" keeps its zero. A share takes `count` and `of` as well, so the
  script can confirm that the percentage is that count's share of that
  sample. The two ends of a confidence interval or a range go in `interval`.
  A number quoted from someone else's paper is entered too, with the citation
  as its source. Results files belong in `results/` in the paper root, made by
  scripts in `analysis/`.
- **Do not lock anything nobody has checked.** An entry is a statement that
  the value was read from its source. A number that is still PROPOSED stays
  out, and the text that needs it stays unwritten.

Most numbers arrive in round 0. One that is needed sooner may be locked
sooner, by the same route: the new-number protocol in `loop-rules.md`.

### Checking against it

```text
node scripts/check-claims.mjs <paper-root>/claims.json                    the lock alone
node scripts/check-claims.mjs <paper-root>/claims.json manuscript.txt supplement.txt
```

Give it plain text: the same `manuscript.txt` and `supplement.txt` that go in
the review bundle. It reports, with the line:

- a sample size (`N = ...`) that is not a locked size or count;
- a percentage or decimal number that is not in the lock;
- a word listed under a term's `not`;
- a banned phrase;
- a locked percentage that is not its own count's share.

Those are faults and the script exits 1. Watch words, and banned words in a
sentence that seems to deny them, are listed to be looked at and do not fail
it. It exits 2 when the lock is unfinished or unreadable.

What it cannot see: whole numbers written in a sentence ("212 households
answered", "651 litres a day"), numbers inside images, and whether a sentence
means what its number means. The paper's own number checker still pulls every
number out of the built text, whole numbers and table cells included, and
traces each back to the results files; this script adds to it and never
replaces it. The proofread list in `loop-rules.md` still applies. A minus
sign is read as part of the number, so a result printed with the wrong sign
is a fault.

It does not check the reference list, from its heading to the next heading,
table or figure, and it says which lines it left out. It skips table, figure
and section numbers. Keep each sentence's line breaks as they are; it reads
across them.

When it flags a number that is right, the fix is to lock the number with its
source, not to add it to `ignore`.

### Changing the lock

- A new or changed number enters only through the new-number protocol in
  `loop-rules.md`. Change the lock in the same commit as the results file.
- Loosening `banned` or `terms` changes what the paper may say. That is the
  author's decision; ask, and record the answer in `handover.md`.
- Tightening them is always allowed.

## The outline: outline.md

A paper written section by section grows. Each addition is reasonable, the
whole gets long, and later rounds are spent moving tables to the supplement
that could have started there. The outline decides the shape once.

Fill `outline.md` at the end of the ceiling check, once the verdict is go or
go with a narrower claim:

1. **Limits.** The journal's own word, display and reference limits, read now
   from its guide for authors (the page `requirements.md` is later built
   from). If the page cannot be opened, write `PROPOSED:` and what was seen,
   as in the intake. The benchmark ranges are added in round 0 when
   `benchmarks.md` exists; they tighten the limits and do not change the
   shape.
2. **Sections.** One line each on what the section must do, a word budget, and
   the claims and numbers it carries. Refer to a claim by its place in intake
   B4 (B4-1 for the first, B4-2 for the second) and to a number by its id in
   `claims.json`; number ids are added as the numbers are locked. A claim that
   appears in no section is a claim the paper will not actually make; a
   section that carries none needs a reason to exist. The last column says who
   writes the section when it is not this tool (a co-author's section, intake
   D2), and what it waits for when a claim is held back for an outside fact.
3. **Tables and figures.** Each one, what it shows, main text or supplement,
   and why it earns its place. Fit the main-text ones inside the limit before
   writing anything.
4. **Sent to the supplement, and left out.** Say which results are secondary
   and where they go. Breakdowns by subgroup, sensitivity checks and
   alternative codings usually belong in the supplement, with one sentence in
   the main text pointing to them.

Show it to the author in the same report as the ceiling verdict, so that one
yes covers the verdict, the wording and the shape. Record the date at the top.

With an existing draft, write the outline the paper should have, not the one
it has. The differences are the first round's work.

During the loop, a round that adds a result changes the outline first: where
it goes, and what moves out to make room. If nothing can move out, the new
result goes to the supplement.
