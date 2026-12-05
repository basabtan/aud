# Stage 4: release check

The loop asks "is this version better than the last?". The release check asks
a different question: "is anything in this paper wrong, unsupported or
missing?". A version can win every round and still carry a sentence that a
later fact made untrue. Save the results in
`<paper-root>/audits/YYYY-MM-DD-release/report.md`.

Run it on the accepted version in `versions.md`. Each item is pass, fail or
not applicable with a reason.

## 1. Known faults

"Known faults in the accepted version" in `versions.md` is empty. If it is
not, fix those first through a round; nothing else here matters until they are
gone.

## 2. Claim ledger

List every claim in the title, abstract, principal findings and conclusions.
For each: the exact sentence, where in the results it is supported, and the
table, figure or results file behind it. Then check three things:

- the claim is on the allowed list in intake B4 and not on the ruled-out list
  in B5;
- it is stated no more strongly than its weakest sensitivity check;
- where it rests on an unverified input, the text beside it says so.

A claim with no row to point to is removed or reworded. Every number in a
ledger sentence has an entry in `claims.json`; give its id in the row.

## 3. Numbers and references

- The number checker passes on the final built files.
- `check-claims.mjs` reports no faults on the final text and supplement, and
  each watch word it lists has been looked at.
- The built paper matches `outline.md`: sections, limits, and what sits in the
  supplement.
- `check-references.mjs` passes: every DOI resolves, titles match, no
  retraction notices. For each reference added during the loop, the sentence
  citing it has been compared with what the source actually says.

## 4. Requirements and reporting checklist

- Every row of `requirements.md` is met or author only.
- The reporting checklist is complete, with the page or section for each item,
  ready to upload if the journal asks for it.
- Every page has been rendered and looked at in the journal's format.
- House checks all pass.

## 5. An outside opinion, if the author allows it

The reviewers so far were all started by the tool that wrote the text. One
pass by an independent reviewer is worth having before submission (see
`existing-tools.md`). It means uploading the manuscript to a third party, so
ask the author first, name the service, and say what its page states about
privacy. Score anything it raises with the same rubric before acting on it.

## 6. AI-use statement

Draft the disclosure the journal asks for (intake A4) from the AI-use log in
`handover.md`: which tools, which versions, for what, and what the author
checked personally. Keep it factual. The author edits and owns it.

## 7. Hand over to the author

One short list, in plain words:

- what only the author can supply or decide, most important first;
- questions still out with other people, and since when;
- the limits the paper states openly, so the author is not surprised by them
  in review;
- where the submission files and the reading copy are.

Do not include the items in intake D1 unless the author asks for a reminder.

## Verdict

- **Ready to submit**: every item passes and the bar is met.
- **Ready with the author's items outstanding**: everything in the tool's
  hands passes.
- **Not ready**: say which item failed and what fixes it.

Never call the paper "accepted", "publishable" or of a given journal quartile.
A quartile describes a journal, not a paper, and no checklist or score
predicts a decision. Say what was checked and what it showed.
