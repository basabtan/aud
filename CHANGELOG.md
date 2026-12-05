# Changelog

All notable framework changes are documented here. This project follows
Semantic Versioning for the primary AUD framework; specialist plugins may keep
independent versions.

## [Unreleased]

### Added

- `paper` plugin (0.1.0): a four-stage guide and audit for academic papers
  (intake sheet, ceiling check, build loop, release check) with templates and
  four small scripts. It is independent of the `aud` orchestrator and does not
  change the framework version.
- `paper` plugin (0.2.0): two files written before any prose. `claims.json`
  locks the checked numbers, exact group names and ruled-out wording;
  `outline.md` fixes sections, length and what goes to the supplement. A new
  script, `check-claims.mjs`, checks a built text against the lock.
- `paper` plugin (0.2.1): rules for versions and scores that arrive from
  another tool, handing a paper to another tool, the tone of a request to data
  holders, more proofread items, and page access against file access.
- `paper` plugin (0.3.0): changes from a three-round review against a real
  paper's history. A page brief (`page.md`) settles the page around the paper
  at intake. The author batch asks only what cannot be read off the files and
  lists the rest as assumptions, with the author's own tasks counted at the
  top (41 questions fell to 4 on a backtest). The intake gate keeps the
  ranking open until someone has seen it, reads `page.md`, and finds
  PROPOSED anywhere in an answer. The ceiling check gives ranges, defaults to
  a narrower claim when the bar sits inside the range, and counts only the
  points an outside fact really unlocks. The review bundle carries figures
  and supporting files and no earlier assessment. The reference check asks
  DataCite and the DOI system before calling a DOI missing.

## [0.2.0] - 2026-09-04

### Added

- Versioned shared contracts, validation, fixtures, stable IDs, lifecycle
  protocol, immutable run layout, and persistent-ledger merge behavior.
- Structured adapters for content, place, flow, visual, and functional audits.
- The four-mode `aud` orchestrator with deterministic selection, dependency
  waves, reusable revision-pinned evidence, degraded-mode reporting, and atomic
  persistence.
- Cross-audit synthesis, contradiction preservation, root-cause qualification,
  remediation priority and dependency planning, evidence-backed verification,
  regression findings, and legal lifecycle transitions.
- A versioned 22-case calibration corpus, reliability metrics, drift reports,
  reviewed baselines, and hard/warning quality gates.
- Selective `architecture-maintainability-audit` coverage for dependency
  direction, ownership, coupling, change amplification, and structural test
  seams.

### Changed

- Broad and ambiguous requests now route through `aud`; direct specialist
  commands remain available for narrow explicit requests.
- Audit and verification plans can contain six specialist decisions while
  remaining compatible with immutable five-specialist Phase 3–6 artifacts.
- The primary AUD plugin now follows the public framework release version
  `0.2.0`; previous `6.0.0` and `7.0.0` values were phase markers.

### Compatibility

- Node.js 22–24 on Ubuntu and Windows.
- Existing v1 shared schemas remain supported. Phase 4 emits remediation plan
  v2 and Phase 5 emits verification result v2 while their documented legacy v1
  inputs remain accepted.
- `audit` remains a temporary alias for `functional-audit`.

### Known limitations

- Security/privacy has no specialist until threat-model and data-classification
  foundations and calibration cases exist.
- Architecture analysis is portable and evidence-driven but does not include
  language-specific dependency graph extractors.
- The calibration corpus is synthetic and needs reviewed real-world cases over
  time.

[0.2.0]: https://github.com/basabtan/aud/releases/tag/v0.2.0
