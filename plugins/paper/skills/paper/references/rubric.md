# Building the rubric, benchmarks and requirements

These three files are written once, before round 0, and then left alone. A
score only means something across rounds, and across tools, if the yardstick
did not move.

## requirements.md — the journal's own rules

Fetch the journal's criteria for publication and its author guide. Turn every
requirement into one row in `requirements.md` and mark it met, not met or
author only. Record the links and the date fetched.

Add the reporting checklist for this type of paper (see `existing-tools.md`
for which one). Where no recognised checklist exists for the field, say so in
the file and build the list from what the benchmark papers report.

## benchmarks.md — what "good" looks like in this journal

Find the five papers published in the target journal in the last five years
that are closest to this one: same kind of question, method or evidence. For
each record the citation, DOI, length of the main text, number of references
and how it states its contribution. Confirm each DOI resolves
(`scripts/check-references.mjs` does this).

The benchmarks do two jobs. They anchor "full marks" to something real, so
reviewers do not score against an imagined ideal. And they set the normal
range for length and references, which stops the paper growing every round.

## rubric.md — dimensions, weights, anchors

Start from `assets/rubric.md`.

- **Dimensions.** Take them from the journal's criteria and the reporting
  checklist. The six defaults suit most empirical papers. A methods paper may
  need "novelty and validation of the method"; a review may need "search and
  selection". Keep it to five to seven.
- **Leave out what the author handles alone.** Items in intake D1 are not
  dimensions. Scoring them drags the total down for a reason nobody in the
  loop can act on, and puts them back in front of the author every round.
- **Weights sum to 100**, heaviest on what the journal says decides
  acceptance.
- **Three anchors per dimension**: what earns full, three-quarter and half
  marks, in concrete terms, naming the benchmark papers that set the standard.
  Vague anchors are the main cause of reviewers disagreeing.
- **House checks.** The author's own rules from intake E4 go in as pass or
  fail checks, reported beside the score. They are not points, so they cannot
  be traded against quality elsewhere.

## Freezing, and changing later

Write the date in the header and treat the three files as fixed from round 0.

A rubric may change only when the target journal changes or the author asks.
When it does: get the author's sign-off, record the change in the rubric's
change log, re-score the accepted version on the new rubric, and mark every
earlier score in `versions.md` as not comparable. Never adjust the rubric to
fit a version that was written against a different one.

## The bar

Intake E1 says what "ready" means. Restate it at the top of the first round
report as a score and a recommendation, so every later report can show now,
bar and gap.
