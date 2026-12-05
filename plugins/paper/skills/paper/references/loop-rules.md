# Stage 3: build loop

A round takes the accepted version, tries to make it better, and proves
whether it did. Read `handover.md` and `versions.md` before every round.

## Round 0, once

1. Confirm the gates: `check-intake.mjs` passes, `ceiling.md` has a go verdict
   and the author's decision.
2. Write `requirements.md`, `benchmarks.md` and `rubric.md` (`rubric.md` in
   this folder) and freeze them.
3. Make the manuscript buildable from a script: text and tables come from one
   builder file and the results files, never from hand edits to a Word file. A
   hand-edited document cannot be diffed, rebuilt or checked.
4. Write a number checker for this paper: a script that pulls every number out
   of the built manuscript and supplement and confirms each against the
   results files or source counts. The analysis's own checks test the
   calculations; this tests the text.
5. Put the working folder under version control and push a backup. A loop
   whose only copy sits on one machine is one accident from gone.
6. Score the starting version with the full review step. That is the baseline
   row in `versions.md`.

## Each round

1. **Review.** Three fresh reviewers, the brief in `reviewer-brief.md`, the
   bundle checked for completeness first.
2. **Score.** `node scripts/combine-scores.mjs <round-folder>
   [--previous <accepted score.json>]`. It takes the middle score per
   dimension, the middle recommendation, flags dimensions where reviewers
   differ by 3 or more, and reports the change against the accepted version.
   Save its output as `score.json` in the round folder.
3. **Sort the concerns.** Merge the three lists. A concern is major when two
   reviewers call it major, or when one does and you have confirmed the fault
   against the manuscript. Tag each with what it needs: text, analysis,
   outside fact, or author decision.
4. **Fix**, by points at stake, the concerns that need text or analysis.
   Concerns that need an outside fact or an author decision are recorded in
   `handover.md` and are not written around.
5. **Proofread the new text** before any reviewer sees it (list below).
6. **Build and check.** Build the next version. Run the analysis checks, the
   number checker and `check-references.mjs`. Render every page and look at
   every page; a table that broke across a page is invisible in the text.
7. **Review and score the new version**, then apply the guard.
8. **Record.** Add the version row to `versions.md`. Write the round report
   from `assets/round-report.md`. Log each edit with before and after text.
   Update `handover.md` (including the AI-use log) and `audits/latest.md`.
   Commit and push.

## New numbers

Changing or adding a statistic is the riskiest thing a round can do, so it has
a protocol:

1. Save a new version of the analysis plan first, saying what will be computed
   and why, before computing it.
2. Compute from the source data with a script. Write a separate checking
   script that reaches the same numbers independently.
3. List every new or changed number with its old value, new value and the
   script that produced it.
4. Report the result whichever way it comes out. Never drop or soften a result
   because it looks weaker.
5. If an existing statistic turns out to be wrong, stop and tell the author.
   Do not fix it silently.

Data typed in from a document or image is entered twice, independently, and
the two entries compared cell by cell.

## Add and cut

Rounds that add a correct, verified result often score lower, because the
paper got longer and the new text claimed more than its own checks allowed.
So:

- For everything added to the main text, cut or move about as much. Keep the
  length and reference count inside the benchmark range.
- A new result gets one display at most. If it needs a table, an older table
  goes to the supplement.
- State a result no more strongly than its weakest sensitivity check. When a
  figure depends on an unverified input or a choice of grouping, give the
  alternatives beside it wherever it is headlined, including in the abstract.

## Proofread list for new text

Faults that reviewers punish and that a number checker cannot see:

- Two separate conditions stated as if they held together.
- A count shown beside a percentage that is not that count's percentage.
- Verdict words with nothing behind them: "robust", "explained", "confirms",
  "a lesser threat".
- "Under any assumption" where it is under a named set of assumptions.
- Process language: version numbers, "added in response to review", file
  names, the names of tools.
- More than a handful of numbers in the abstract.
- Two or three different terms for the same thing.
- A statement the newest facts have made untrue.

## The guard

After scoring a new version, compare it with the accepted one.

- **Accept** when the total rose by 2 or more, or when a major concern closed
  and the total did not fall by 2 or more, and every check passes.
- **Undo** when the total fell by 2 or more, a check failed, or the edits
  introduced a new major concern that you have confirmed. Restore the accepted
  builder, keep the round's builder and results under a "not accepted" name,
  and try a different fix next round.
- **No real change** when the total moved by less than 2 either way and no
  major concern opened or closed. Three reviewers on the same text differ by
  that much. Keep whichever version has fewer confirmed faults.

Two things the guard never undoes: a correction of something untrue, and a
verified analysis itself (only its write-up is rolled back). If the accepted
version now contains a statement known to be false, it stops being acceptable
however it scored; list the fault in `versions.md` and fix it first next round.

When you make a judgement call, say so in the round report in a sentence the
author can overrule.

## When to stop

Stop and report when any of these holds:

1. The bar in intake E1 is met.
2. Every open major concern needs an outside fact or an author decision. More
   rounds cannot help; the next action is a request or a question.
3. Two rounds in a row ended "undo" or "no real change".
4. The budget in intake E3 is spent. Default when none is set: six rounds.

A stop is a result, not a failure. The final report says the score by round,
what still holds it down, the limits, what only the author can add, and where
the files are. A stop rule is overridden only by the author saying so, and the
override covers the rounds they name, not the ones after.

## Continuity

- Long runs hit usage limits. Check the budget before starting three
  reviewers, and save state after every round so a cut-off loses minutes.
- `handover.md` is written for a reader with no memory of this session,
  because that is who reads it next.
- If a companion page shows scores or version numbers, generate them from the
  round's `score.json`. Numbers typed into a page by hand go stale.
