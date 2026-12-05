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
   If a file holds names, contact details or ID numbers, do not copy them
   into any working file, output or message. Count what the file holds
   without printing them, and make a copy without them before any analysis.
   Whether the paper may use the file at all goes in C5, tagged
   [needed first].
3. **Look up what can be looked up.** These are yours, not the author's.
   When the journal (A1) is still open, propose one first from what you have
   read, then do the look-ups for it and for the second choice: the look-ups
   are what justify the proposal, and the author answers both in one reply.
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
   source. Write what the summaries say, leave A3's "Seen at the source:" line
   as TODO, and put one line in the batch asking the author to open it once
   through their own access. The gate keeps A3 open until that line names who
   saw the ranking and when, so an assumed "yes" cannot close it.
4. **Ask the author the rest, once.** One batch, plain words, your recommended
   answer beside each question where you have one, so that most of the reply
   is "yes". Group by section. Do not ask for anything in D1.
   Write each recommended answer into the sheet as `PROPOSED: ...`. The gate
   treats a proposed answer as open, so the sheet cannot pass on your own
   suggestions. When the author says yes, remove the word.

   **Keep the batch short.** On a test run, a complete-looking batch held 41
   questions and left the author nine separate things to do before the first
   scored round. The aim is one reply to the batch and one yes to the verdict.
   Before sending:
   - Questions are only the "needed first" items you could not settle, plus
     anything in the files that contradicts the notes. Everything else goes
     under one closing line, "I will assume these unless you say otherwise",
     with the list beneath it: every "can wait" answer, every "needed first"
     answer you read off the files or took from a default on the sheet (E1,
     E2), and every page-brief answer read off the existing page or the
     notes. The author's reply to the batch confirms the whole list; then
     remove the word PROPOSED from each. Ask about the page only what neither
     the page nor the notes already say.
   - Which ranking counts (A2) and what that ranking shows (A3) are one ask:
     "open the ranking that counts for you and tell me what it shows".
   - A document the notes mention but the folder lacks is reported at the top
     as a notice. It becomes a question only when its absence changes a
     claim.
   - List every action the batch asks of the author: a look-up, a name, a
     document to find, a permission to confirm. Strike anything you can do
     yourself. Ask for a document only when its absence changes a claim, and
     then by name, one at a time. Put what remains at the top of the batch
     under "Only you can do these (N)". Aim for three or fewer.
   - Anything the author must send (the request to the data holder) waits for
     the verdict, so that one yes covers the verdict and the sending.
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
  totals behind any percentage and where they come from, how a sample or list
  was built and who was left off it, the exact wording of an item, when
  something was measured and whether later entries overwrote it, and, for
  every table the paper will use, which of two similar fields it counts (a
  first job or the current one, say). "None known" is an acceptable answer
  here; the ceiling check tests it.
- **C5, permission.** Two separate questions: may the paper use the data, and
  may it reproduce tables or figures from a published source such as the data
  holder's report. Usually "can wait". Change its tag to [needed first] when
  the paper's design rests on it, for example when a file found in the folder
  would become the main source. Say why in the answer.
- **D2, co-authors.** Search every draft for "the authors", "we" and
  bracketed placeholders such as "[to be added]" before answering D2. Any of
  them can mean co-authors the notes do not name; if they are there, D2 is a
  question, not an assumption. Ask whose they are. Placeholders are never filled or rewritten by
  you, whoever owns them.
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
- **F2, companion page.** "None" is a complete answer. If the paper gets a
  page, fill `page.md` in the same batch, mostly as PROPOSED answers read off
  the existing page the author names (`companion-page.md`). Page decisions
  left until after building are made one message at a time, and on an
  earlier paper they were the largest single source of back and forth.
- **B6, related papers.** Name them. "The other paper" in a later message
  should never need a question back.

## An existing manuscript

When the author arrives with a draft, the intake still comes first. Fill the
sheet from the draft, then show the author what the draft implies for B2 to B5
and ask whether that is what they mean. A draft's actual claim and the
author's intended claim are often different, and it is far better to learn
that now.
