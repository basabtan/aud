---
name: paper
description: Guide and audit an academic paper from first idea to submission-ready, in four stages (intake sheet, ceiling check, build loop, release check). Use whenever the user wants to start, plan, write, revise, score, review or check a journal paper, manuscript, article or thesis chapter; asks whether a paper is ready, good enough, or at a given journal level such as Q1; wants a paper assessed against a journal's requirements, a reporting checklist or their own criteria; brings in a version of a paper made by another AI tool; or asks what to do next on a paper. Use it even when they only say "let's start the next paper" or "improve this manuscript". Not for auditing web pages or applications; those belong to the aud skills.
---

# Paper

Most of the back and forth on a paper comes from things that were never settled
before the writing started: which journal and which ranking, what the data can
actually prove, which facts only someone else holds, who owns which part, and
which tool keeps the master copy. A scoring loop cannot fix any of those. It
just scores the same gap again each round.

So this skill settles first and writes second. It has four stages. Each stage
ends in a file kept with the paper, so a new session, or a different tool, can
pick up exactly where the last one stopped.

| Stage | Question it answers | Ends in |
|---|---|---|
| 1. Intake | What are we building, for whom, with what, and who does what? | `intake.md` |
| 2. Ceiling check | What can this evidence support, how good can the paper get, and what shape will it take? | `ceiling.md`, `claims.json`, `outline.md` |
| 3. Build loop | Is this version better than the last accepted one? | `audits/YYYY-MM-DD-round-N/` |
| 4. Release check | Is every claim backed, and what is left for the author? | `audits/YYYY-MM-DD-release/` |

## Where a paper's files live

Everything goes in one folder for the paper, the paper root. Create it with
`node scripts/new-paper.mjs --root <folder>`; the script copies the templates
from `assets/` and never overwrites a file that exists.

```text
<paper-root>/
  intake.md          the one-page sheet, filled once
  ceiling.md         what the evidence supports, and the go or no-go
  claims.json        the lock: checked numbers, exact group names, wording ruled out
  outline.md         sections, word budgets, main text or supplement
  page.md            the page brief, only if the paper gets a page
  rubric.md          dimensions, weights and anchors, frozen before round 0
  benchmarks.md      five recent papers from the target journal
  requirements.md    the journal's own checklist, item by item
  versions.md        the only list of versions, from every tool
  handover.md        running state, open limits, AI-use log
  analysis/          the scripts that compute results (made when first needed)
  results/           the files those scripts produce; every number traces here
  requests/          questions sent to other people, and their replies
  audits/
    YYYY-MM-DD-round-N/    reviewer reports, score, round report
    YYYY-MM-DD-release/
    latest.md
```

Preserve every run; add `-02`, `-03` for a second run on the same date, and
update `audits/latest.md` after each one. Never store a paper's files in the
repository that distributes this skill.

## Pick the stage

Read `handover.md` and `versions.md` first if they exist; they say where the
paper stands. Then:

| Situation | Go to |
|---|---|
| No `intake.md`, or `scripts/check-intake.mjs` reports open "needed first" items | Stage 1 |
| Intake complete, no verdict in `ceiling.md` | Stage 2 |
| Verdict is go, but `claims.json` or `outline.md` is still a blank template | Stage 2, last step |
| Ceiling verdict is go, the author wants the paper improved | Stage 3 |
| The author asks "is it ready?" or wants to submit | Stage 4 |
| A version arrives from another tool | "A version made elsewhere", below |
| The author wants another tool to try the paper | "Handing the paper to another tool", below |
| The paper's page needs building, changing or updating | `references/companion-page.md`, with `page.md` as the specification |
| An existing manuscript, no files from this skill | Stage 1, filled from the manuscript |

Do not start drafting or scoring while a "needed first" intake item is open.
It is tempting, because a first scored round feels like progress. It is the
main way a paper ends up polished for the wrong journal or built on a number
nobody could confirm.

## Stage 1 — Intake

Read `references/intake.md`. In short:

1. Fill everything you can from what already exists: the manuscript, the data
   folder, earlier notes, the journal's website. Check the journal's ranking,
   AI-use policy and fees yourself and record the link and the date. The author
   should not be asked for anything you can look up.
2. Ask the author the rest in one batch, in plain words, with a recommended
   answer wherever you have one. One round of questions, not a drip, and a
   short one: "can wait" items and page details go in a closing list of
   assumptions, and the few things only the author can do are counted at the
   top.
3. Run `node scripts/check-intake.mjs <paper-root>/intake.md`. Open "can wait"
   items are fine. Open "needed first" items are not.

## Stage 2 — Ceiling check

Read `references/ceiling-check.md`. The point is to learn the limit before
spending rounds discovering it. Inventory the evidence, test each intended
claim against what could overturn it, get two fresh reviewers to list the
objections that would sink the paper as designed, and work out which rubric
dimensions are capped by facts nobody has yet.

Two things come out. A verdict for the author: go, go with a narrower claim,
wait for facts, or change journal. And the request to whoever holds the missing
facts (`references/third-party-request.md`), sent now, because replies take
days and rounds take minutes.

When the verdict is go, two more files are written before any prose
(`references/lock-and-outline.md`). `claims.json` locks the exact name and
size of each group, the one term for each thing, and the wording the design
rules out; checked numbers are added to it as the analysis produces them.
`outline.md` fixes what each section is for, how long it may be, and what goes
to the supplement. Show both with the verdict, so one yes from the author
covers all three. Prose that drifts from its numbers and papers that grow and
are then trimmed are two of the commonest ways to lose rounds; both are
settled here.

## Stage 3 — Build loop

Read `references/rubric.md` once to set up round 0, then
`references/loop-rules.md` each round, and use `references/reviewer-brief.md`
unchanged for every reviewer.

The shape of a round: three fresh reviewers who see only the review bundle;
`node scripts/combine-scores.mjs` takes the middle score per dimension; fix by
points at stake; build; check the text against the lock
(`node scripts/check-claims.mjs`), then numbers and references; guard; record. The rules
file covers the parts that are easy to get wrong: when new numbers are allowed,
why every addition needs an equal cut, what the guard may and may not undo, and
when to stop.

## Stage 4 — Release check

Read `references/release-check.md`. A good score is not the same as a paper
that is safe to submit. This stage walks every claim in the abstract and
conclusions back to its evidence, clears the known-faults list, completes the
reporting checklist, drafts the AI-use statement from the log, and hands the
author the short list of what only they can finish.

## Rules that hold in every stage

- **Never invent a source, a number or an author statement.** A reference goes
  in only after its publisher or Crossref record has been checked
  (`scripts/check-references.mjs`) and the source really supports the sentence
  citing it. When a fact is missing, record it as a limit in `handover.md` and
  do not write around it. The record is only worth reading if it is honest.
- **Recompute from the source, never from an earlier chat.** Numbers copied
  from a previous answer drift. Every figure in the manuscript should trace to
  a results file a script produced.
- **The author's own items are the author's.** Whatever `intake.md` lists under
  D1 (by default ethics, funding, competing interests and contributions) is
  never scored, never listed as a gap and never edited. Listing it reads as
  blaming the author for something they have already said is handled.
- **A co-author's text is not yours to touch.** Do not rewrite, fill in or
  annotate another person's wording or their open placeholders (D2).
- **Make the change that was asked for.** Extra panels, sections and caveats
  cost the author a round of removing them.
- **One list of versions, one rubric, one scorer.** See "A version made
  elsewhere". A tool's score of its own work does not count.
- **Text known to be untrue is never the accepted version**, whatever it
  scores. If a later fact contradicts the accepted text, correct it first.
- **Personal details stay where they are.** When a source holds names,
  contact details or ID numbers, never copy them into a working file, an
  export, a message or a commit. Work from a copy without them.
- **Keep the AI-use log current** in `handover.md`: which tool did what, and
  what the author checked personally. Journals ask for this at submission and
  it cannot be reconstructed honestly afterwards.

## A version made elsewhere

Other tools will produce versions, and that is useful: a different model sees
different faults. The trouble starts when each has its own numbering and its
own score, because then nobody can say which version is best.

When a version arrives from outside this loop: give it a row in `versions.md`
marked "candidate", score it with the same rubric, the same brief and three
fresh reviewers, and only then compare. Take what is better in it (often new
evidence or a sharper claim) into the next round from the accepted version. Do
not adopt it wholesale on its own assessment, and do not change rubric to match
the one it was written for.

Two things go wrong quietly here. A version often arrives with a score
attached, sometimes on this paper's own rubric and from "two blind reviewers"
that the writing tool started itself. That is still a tool scoring its own
work: record it in the note column as its own score, and never put it in a
table or on a page beside scores from this loop. And tools reuse numbers, so
two different papers end up called "Version 17". Keep a version's own number
when nothing else in `versions.md` has it, so the files and the list agree.
When the number is taken, give the arrival the next number above the highest
used anywhere, and keep the maker's label in the note. Never renumber
versions already on the list.

## Handing the paper to another tool

When the author wants another tool to try, the package decides what comes
back. Send one instruction file and make sure nothing else in the package
contradicts it; an old brief left in the folder that names a journal or an
analysis will be followed. Say which files are the accepted version, the
number its output must carry, and what to hand back: the files, a list of what
changed, and any value that did not reproduce. Say whether it follows a plan
given to it or sets its own goal: follow the author's stated wish if there is
one, otherwise give it the plan, and say so in one line the author can
overrule. Do
not hold the package back to ask. Do not ask it to score its own result. Give the author the full text to paste in one piece, not a
description of it.

## Talking to the author

Read `references/author-reports.md` before the first report. The short of it:
plain language, the score now against the bar and the gap, what changed, what
is blocked and who holds the key, then one question with your recommendation.
Assume the author is an expert in the subject and not a programmer.

## References

- `references/intake.md` — how to fill the sheet, what to look up yourself, how
  to ask the rest once.
- `references/ceiling-check.md` — evidence inventory, claim tests, pre-mortem
  review, caps and verdict.
- `references/lock-and-outline.md` — filling `claims.json` and `outline.md`
  before any prose, checking text against the lock, and when either may change.
- `references/companion-page.md` — the page around the paper: filling the
  page brief at intake, building and checking the page, when to update it.
- `references/third-party-request.md` — asking data holders: few questions,
  their language, a reason for each, a tested way back.
- `references/rubric.md` — building the fixed rubric, benchmarks and
  requirements; house checks; when a rubric may change.
- `references/reviewer-brief.md` — the brief every reviewer gets, unchanged.
- `references/loop-rules.md` — round steps, new-number protocol, add-and-cut,
  guard, stop rules, continuity.
- `references/release-check.md` — claim ledger, known faults, checklists,
  AI-use statement, handover to the author.
- `references/author-reports.md` — the round report and how to phrase it.
- `references/existing-tools.md` — reporting checklists by paper type, the
  reference check, outside reviewers, publisher AI policies.
- `scripts/new-paper.mjs` — create the paper root from the templates.
- `scripts/check-intake.mjs` — list open intake items; fails while a "needed
  first" item is open.
- `scripts/combine-scores.mjs` — middle score per dimension, spread, change
  against the accepted version.
- `scripts/check-references.mjs` — confirm each DOI exists (Crossref, then
  DataCite, then the DOI system itself), matches its title and has no
  retraction notice. References with no DOI are listed for checking by hand.
- `scripts/check-claims.mjs` — check the lock, and a text against it: sample
  sizes, percentages and decimals not in the lock, replaced terms, ruled-out
  wording.
