# Existing checklists and tools

Things worth using instead of reinventing. Check each page before relying on
it; services and policies change. Nothing here is bundled or endorsed.

## Reporting checklists by type of paper

The EQUATOR Network (equator-network.org) indexes reporting guidelines. Use
the one that fits intake B1 and build its items into `requirements.md`.

| Type of paper | Checklist |
|---|---|
| Survey study | CROSS; CHERRIES for web surveys |
| Observational study (cohort, case-control, cross-sectional) | STROBE |
| Systematic review or meta-analysis | PRISMA 2020 |
| Randomised trial | CONSORT |
| Qualitative research | SRQR or COREQ |
| Prediction model, including machine learning | TRIPOD+AI |
| Diagnostic accuracy | STARD |
| Case report | CARE |
| Quality improvement | SQUIRE |
| Economic evaluation | CHEERS |

Many fields have no recognised reporting standard, for example decision-method
and operations-research papers and much of engineering and the earth sciences.
Say so in `requirements.md`, and build the list from the journal's author
guide and from what the benchmark papers report: data source, method steps
and parameters, validation, sensitivity analysis, limits, code and data
availability.

## The journal's own rules

The journal's criteria for publication and author guide decide acceptance.
They are the base of the rubric; everything else is support.

## Reference checking

`scripts/check-references.mjs` asks the public Crossref service whether each
DOI exists, whether its title matches the one cited, and whether a retraction
or correction notice points at it. It does not tell you whether the source
supports the sentence that cites it. That check is done by reading the source.

## Checks on reported statistics

- statcheck recomputes p-values from test statistics reported in APA style.
- GRIM and SPRITE test whether a reported mean or standard deviation is
  possible for whole-number data.

These help only when the paper reports results in the form they expect.

## Outside reviewers

Services that review an uploaded manuscript exist and change quickly; search
for current ones at release time. What to look for: a reviewer that did not
write the paper, that checks claims against the paper's own tables and
figures, and that states plainly what it does with uploaded files.

Before using one: get the author's agreement, since the manuscript leaves
their hands; read its privacy terms and tell the author what they say; and
treat its output as one more reviewer, scored on the same rubric.

## Other people's skills for papers

Community skill collections for academic writing and review exist. They are
worth reading for ideas. Check the licence before copying anything, and do not
take a pipeline's score on trust unless it shows how its reviewers were
calibrated.

## Publisher policies on AI help

Policies differ in detail and change, so read the target journal's own page
and record it in intake A4. The common ground at the time of writing:

- An AI tool cannot be an author. The human authors are responsible for
  everything in the paper.
- Use of AI tools in writing or analysis must be disclosed, usually naming the
  tool and what it was used for. Some journals want this in the methods, some
  in the acknowledgments.
- Several ask how the output was checked. This is why the AI-use log in
  `handover.md` records what the author verified personally.
