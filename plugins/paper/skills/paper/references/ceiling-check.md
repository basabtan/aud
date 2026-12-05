# Stage 2: ceiling check

A paper's score is limited by its evidence long before it is limited by its
wording. The ceiling check finds that limit in an hour, so that rounds are not
spent polishing toward a score the data cannot reach. Fill
`<paper-root>/ceiling.md` as you go.

## 1. Inventory the evidence

List every source from intake C1 and C2: what it holds, who made it, how it has
been checked. Open the files; do not rely on their names. Note anything that
is a copy, a transcription or a summary of another source, because two files
that describe the same observations are one piece of evidence, not two.

## 2. Test each claim

Take the claims in intake B4 one at a time. For each:

- What in the evidence supports it?
- What could overturn it? Think of the standard threats for this type of
  paper: who is missing from the data, when things were measured, how
  categories were defined, what was assumed, what else changed at the same
  time.
- Can that threat be ruled out with what is in hand? Answer yes, partly or no.

Then read B3, the contribution, against B5. A contribution that promises what
B5 rules out ("show how much of the change comes from timing" when timing and
cohort move together) is rewritten now, or every reviewer will find it.

A claim whose main threat cannot be ruled out is not dead. It becomes a
narrower claim ("among respondents", "under this assumption", "for these
cases"), and the narrower claim is what the paper should set out to make.

## 3. Pre-mortem review

Start two fresh reviewers. Give each only: the question and contribution (B2,
B3), the claims allowed and ruled out (B4, B5), the type of paper, the target
journal, and section 1 of `ceiling.md`. No draft. Ask each for the five
objections most likely to get this paper rejected as designed, and for each
objection whether it could be answered with better text, with new analysis of
the data in hand, only with a fact from outside, or not at all.

This costs minutes and usually names, before a word is drafted, the concern
that would otherwise be raised in every round.

Reviewers often put ethics approval or consent near the top. Those are the
author's own items (intake D1). Note such an objection in one line of
`ceiling.md` under "Author's own", leave it out of the caps, the verdict and
every report, and use the reviewer's next objection in its place.

## 4. List the facts to ask for

Merge intake C3 with whatever the claim tests and the pre-mortem turned up.
For each fact: who holds it and which claim or dimension it unlocks. Drop
any the data in hand already answers, then rank the rest by the points they
really unlock (section 5) and ask for the top three. Then
write the request (`third-party-request.md`) and put it in the verdict report
in section 8, so that the author's one reply approves the verdict and the
request together, and it goes the same day. Replies take days; do not let the
loop start and finish while the one decisive question is still unasked.

## 5. Work out the caps

For each rubric dimension, estimate the best score reachable with what is in
hand and say what holds it there. Add them up for the expected ceiling now,
and again assuming the outside facts arrive. Compare with the bar in intake
E1. Be honest when the ceiling is under the bar: saying so now is the most
useful thing this stage can do.

These are judgements made before any reviewer has scored a draft, so give
each total as a range, about five points either side. Three reviewers
commonly differ by that much on the same paper.

For the "with the facts" total, check for each fact what it would actually
change. A fact can settle a definition or a missing count. It cannot undo a
limit built into the design, such as two things that always changed together.
Count only the points a fact really unlocks.

The rubric may not be frozen yet at this point. Use the default dimensions in
`assets/rubric.md`, adjusted to the journal, as a working version.

## 6. Give the verdict

One of four, with a one or two sentence reason:

- **Go.** The ceiling clears the bar with what is in hand.
- **Go with a narrower claim.** State the claim the paper will make instead,
  and update intake B3 to B5 once the author agrees.
- **Wait for facts.** Even the narrower claim cannot reach the bar, and the
  outside facts would get it there. The request goes on the author's yes, and
  say what useful work can be done meanwhile without scoring rounds (data
  preparation, the number checker, benchmarks, requirements).

When the bar sits inside the range for what is in hand, choose "go with a
narrower claim", not "wait". Write the narrower claim, send the request the
same day, and widen the claim if the facts arrive. Facts from other people
often never arrive; on one earlier paper the decisive question was still
unanswered at the last version. A "wait" also costs the author a second
decision later, when the verdict changes and the lock and outline have to be
shown.
- **Change journal.** The paper is sound but does not fit the target, or the
  target does not meet the ranking that counts.

## 7. Lock the wording and draft the outline

Only when the verdict is go or go with a narrower claim. Read
`lock-and-outline.md`, then:

- fill the `samples`, `terms`, `banned` and `watch` parts of
  `<paper-root>/claims.json` from sections 1 and 2 and from intake B4 and B5,
  and run `node scripts/check-claims.mjs <paper-root>/claims.json` on it. The
  `numbers` part waits for results files; delete its placeholder entry;
- fill `<paper-root>/outline.md`: limits, sections, tables and figures, and
  what goes to the supplement or is left out.

With "wait for facts" or "change journal", skip this step until the verdict
changes; a shape drawn for the wrong journal is drawn twice.

## 8. Get the author's decision

Report in plain words (`author-reports.md`): the verdict, the expected ceiling
against the bar, the request to the people who hold the missing facts (its
full text, ready to send), and one question. With a go verdict, put the
outline and the ruled-out wording in the same report, in a few lines each, so
that one answer settles the verdict, the request, the shape and the wording.
That answer and the intake batch are the only two things the author is asked
for before the first scored round; if intake E2 lets rounds run without
check-ins, the next report is the first round's.

Record the decision and date in section 7 of `ceiling.md` and at the top of
`outline.md`, send the request if it was approved, and update `handover.md`.
Do not start the build loop on a verdict the author has not seen.
