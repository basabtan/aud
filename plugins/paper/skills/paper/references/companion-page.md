# The page around the paper

A page that shows the paper's files, where it stands and the questions for
other people looks like a side task. On one earlier paper it took about a
quarter of the author's messages and almost half of the back and forth: the
name and logo, which panels the public copy shows, buttons that led to the
wrong files, downloads that asked for a sign-in, a theme that was close to the
reference page but not the same. Each was decided after the page was built,
one message at a time. `assets/page.md`, the page brief, decides them once.

## When

Intake F2 asks whether the paper gets a page. If yes, copy `assets/page.md`
into the paper root (`new-paper.mjs` does this) and fill it in the same intake
batch, not later. Most answers can be proposed from the existing page the
author names: read it, write each answer as `PROPOSED: ...`, and list
them under the batch's "I will assume these" line rather than as questions.
Ask outright only for what neither the existing page nor the author's notes
say, usually who the readers are and what is public. If the page cannot be
opened, propose from the notes and say the page was not seen. The page should cost the batch one or two
questions, not a dozen.

## Building it

- A page is a web page. Build and check it with the web audit skills that
  live beside this one, using the brief as the specification. If they are not
  installed, do the checks in section 7 of the brief by hand, in a real
  browser.
- Copy the reference page's theme and components. Do not recreate them from
  memory; open the reference page's source and reuse it.
- Every number the page shows comes from `versions.md` or a round's
  `score.json`, by script.
- Report the page as published only after the checks in section 7 pass, and
  say which were done.

## Updating it

- Update the page when a version is accepted, not every round. One update
  per accepted version keeps the page honest and the author's inbox short.
- When the author marks up a screenshot, do what is marked and nothing more,
  then add the decision to the brief so it is not asked again.
- A change of layout, branding or who sees what is a change to the brief as
  well as the page. Make both, and show them in the same message.
