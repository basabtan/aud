# Stage 1: intake

The intake sheet exists because the costly questions on a paper are cheap to
answer on day one and expensive to discover in round six. Its job is to get
every one of them asked once.

## Order of work

1. **Create the paper root** if there is none:
   `node scripts/new-paper.mjs --root <folder>`.
2. **Read what already exists** before asking anything: the manuscript or
   notes, the data folder, any earlier versions, any assessment from another
   tool. Fill every answer you can and say where each came from.
   While reading, check that the files match what the notes say: the number of
   records, the files that are mentioned, the dates. A data file with 8 rows
   where the notes say 212, or a document that is referred to and not there,
   goes at the top of the questions. It is the cheapest fault to catch and the
   most expensive to build on.
3. **Look up what can be looked up.** These are yours, not the author's:
   - A3, the ranking. Open the ranking the author named in A2 and record the
     quartile, the subject category, the ranking year, the link and today's
     date. Rankings disagree: a journal can sit in the top quartile in one and
     the second in another, and a university usually counts only one. If the
     author has not said which counts, that is the first question to ask, and
     the answer may change the journal.
   - A4, the journal's AI-use policy, from its own page. Record what must be
     disclosed and where.
   - A5, publication fees, from the journal's page.
   - B1, the type of paper, and from it the reporting checklist
     (`existing-tools.md`).
   When a page cannot be opened (a ranking behind a login, a journal page that
   blocks automated reading), do not record a search summary as if it were the
   source. Write the answer as `PROPOSED: <what was seen, and where>` and ask
   the author to confirm it once through their own access. The item stays
   open until someone has seen the source.
4. **Ask the author the rest, once.** One batch, plain words, your recommended
   answer beside each question where you have one, so that most of the reply
   is "yes". Group by section. Do not ask for anything in D1.
   Write each recommended answer into the sheet as `PROPOSED: ...`. The gate
   treats a proposed answer as open, so the sheet cannot pass on your own
   suggestions. When the author says yes, remove the word.
5. **Write the answers in**, in the author's meaning and close to their words
   for B2 to B5. Those four lines are the claim sheet the whole paper is held
   to; a paraphrase that sounds better but shifts the claim causes exactly the
   drift this stage is meant to stop.
6. **Run the gate:** `node scripts/check-intake.mjs <paper-root>/intake.md`.
   Report what is still open. Go on to the ceiling check only when no "needed
   first" item is open.

## Notes on particular items

- **B4 and B5, claims allowed and ruled out.** Push for both lists. The second
  is the more useful: "no causal claim", "no national estimate", "no claim
  about individuals". Reviewers are later told what the design rules out, so
  they do not ask for it.
- **C2, documents already held.** Ask for these by name: questionnaire or
  instrument, codebook, protocol, the source report, earlier analysis files.
  Authors often hold the very document a reviewer will ask for and do not
  think to mention it.
- **C3, facts only someone else holds.** Think like a reviewer: population
  totals behind any percentage, how a sample or list was built, the exact
  wording of an item, when something was measured, permission to share. "None
  known" is an acceptable answer here; the ceiling check tests it.
- **D1, the author's own items.** Record the list and then leave those items
  alone for the rest of the project. Do not score them, do not count them as
  gaps, do not remind the author about them in reports. When the author names
  only some of the usual set ("assume ethics is handled"), record what they
  said, treat the rest of the usual set as theirs too, and note that
  assumption on the sheet. Do not ask about it; asking is bringing it up.
- **D4, tools.** Name which tool keeps `versions.md`. Others may produce
  candidates; only one keeps the list.
- **E1, what "ready" means.** A number on the rubric plus a recommendation,
  for example "80 of 100 and minor revision or better from the middle
  reviewer". Without a stated bar the loop has no place to stop.
- **E2, autonomy.** If the author says rounds may run without check-ins, run
  them and report at a stop rule. If not, end each round with one question.
- **E4, house checks.** The author's own standards. Carry them over from the
  author's previous paper where one exists, and ask only what is new.
- **F2, companion page.** If the paper gets a page, the default is to reuse an
  existing one unchanged. Settle audience, public or private, and branding
  here, because each is otherwise decided after building, one message at a
  time. Who may open the page and who may download its files are two separate
  answers; record both, and check each while signed out. If there will be a
  public and a private page, give them one structure, so that a link or
  button means the same thing on both.

## An existing manuscript

When the author arrives with a draft, the intake still comes first. Fill the
sheet from the draft, then show the author what the draft implies for B2 to B5
and ask whether that is what they mean. A draft's actual claim and the
author's intended claim are often different, and it is far better to learn
that now.
