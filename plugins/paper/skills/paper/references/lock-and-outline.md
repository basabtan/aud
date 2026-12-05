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
  "participants" for the same people reads as two groups.
- **Banned.** Go through intake B5 line by line and ask what a careless
  sentence breaking it would say. "No causal claim" becomes entries such as
  `caus*`, `led to`, `effect of`, `impact of`, `due to`. "No national
  estimate" becomes `nationally`, `the population of`. A trailing `*` stands
  for any ending. Keep the list to wording that is wrong every time it
  appears; a word that is sometimes right belongs under `watch`.
- **Numbers.** Enter each from the results file, never from an earlier draft
  or a chat. A share takes `count` and `of` as well, so the script can confirm
  that the percentage is that count's share of that sample. Interval ends go
  in `interval`. A number quoted from someone else's paper is entered too,
  with the citation as its source.
- **Do not lock a number nobody has checked.** An entry is a statement that
  the value was read from its source. A number that is still PROPOSED stays
  out, and the text that needs it stays unwritten.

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

Those are faults and the script exits 1. Watch words are listed to be looked
at and do not fail it. It exits 2 when the lock is unfinished or unreadable.

What it cannot see: whole numbers written in a sentence, numbers inside
images, and whether a sentence means what its number means. The paper's own
number checker still traces every locked value back to the results files, and
the proofread list in `loop-rules.md` still applies. The script stops reading
at a "References" heading and skips table, figure and section numbers.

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

1. **Limits.** The journal's own word, display and reference limits. The
   benchmark ranges are added in round 0 when `benchmarks.md` exists; they
   tighten the limits and do not change the shape.
2. **Sections.** One line each on what the section must do, a word budget, and
   the claims and numbers it carries. A claim from intake B4 that appears in
   no section is a claim the paper will not actually make; a section that
   carries none needs a reason to exist.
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
