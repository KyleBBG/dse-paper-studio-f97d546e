# Project memory

## Product intent & audience

- **DSE Paper Studio**: a tool for composing HKDSE-style exam papers (e.g., English reading papers) with A4 layout, instruction frames, marks, question blocks, and print/PDF-ready preview.
- Users author papers in an editor and see a faithful preview; papers persist via localStorage drafts and JSON import/export.

## Brand personality & voice

- Precision exam-tool feel: formal, structured, exam-board-like output (HKDSE conventions, e.g., Part A / Part B labels, marks totals).
- UI copy is terse and functional; studio chrome stays visually subordinate to the paper itself.

## Visual design & UX direction

- A4 paper simulation in preview with established CSS classes that must remain untouched: `.frame-instruction`, `.frame-marks`, `.question-marks`, `.truth-table`.
- Studio editor uses an existing tab-style pattern (reused for the new part switcher: click to switch, double-click to rename, X to remove, "+" to add; last part cannot be deleted).
- Prefer minimal targeted edits; new UI should blend with existing HKDSE studio styling rather than introduce new visual systems.

## Decisions, constraints & rationale

- Framework: Vite + React; tests exist (9 passing); typecheck + build used as verification gate.
- Multi-part model: `PaperSettings` retains legacy `part`/`partLabel`/`instruction`/`marksText`/`endLabel` fields as the *active-part* fields, plus an optional `parts` array (`PaperPart`: id, partLabel, subtitle, instruction, marksText, endLabel, blocks, texts?). Old single-part drafts/JSON load as a single Part A — backward compatible with zero migration.
- `activeIndex` (active part) is UI-only state, not persisted.
- Editor/Preview prop shapes kept intact; settings writes (`setSettings`) route to the active part.
- Scope discipline: only `src/lib/paper.ts` and strictly needed studio editor/preview + index-route files are touched; no new packages, no file rewrites, minimal diffs, brief explanations (<3 bullets).

## Open questions & assumptions

- Assumes "active part" fields and the `parts` array stay synchronized (single source of truth semantics not yet pinned down; potential drift risk between legacy fields and `parts`).
- Whether multi-part papers need cross-part page numbering (continuous vs. per-part) was not specified — current behavior recomputes from the active part.
- Rename via double-click is an inferred affordance; discoverability for users may need review.
- Upper bound on number of parts or part-naming rules (auto labels like B1/B2 vs. free-form) not yet confirmed.