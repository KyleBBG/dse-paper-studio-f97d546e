# Project memory

## Product intent & audience

- **DSE Paper Studio**: a tool for composing HKDSE-style exam papers (e.g., English reading papers) with A4 layout, instruction frames, marks, question blocks, and print/PDF-ready preview.
- Users author papers in an editor and see a faithful preview; papers persist via localStorage drafts and JSON import/export.

## Brand personality & voice

- Precision exam-tool feel: formal, structured, exam-board-like output (HKDSE conventions, e.g., Part A / Part B labels, marks totals).
- UI copy is terse and functional; studio chrome stays visually subordinate to the paper itself.

## Visual design & UX direction

- A4 paper simulation in preview with established CSS classes that must remain untouched: `.frame-instruction`, `.frame-marks`, `.question-marks`, `.truth-table`, and `@media print` rules.
- Studio editor uses an existing tab-style pattern for parts (click to switch, double-click to rename, X to remove, "+" to add; last part cannot be deleted); reset confirmation uses a standard dialog with Cancel / Confirm Reset actions, Reset button placed next to Load JSON.
- Prefer minimal targeted edits; new UI should blend with existing HKDSE studio styling rather than introduce new visual systems.

## Decisions, constraints & rationale

- Framework: Vite + React; tests exist (9 passing); typecheck + build used as verification gate.
- Multi-part model: `PaperSettings` retains legacy `part`/`partLabel`/`instruction`/`marksText`/`endLabel` fields as the *active-part* fields, plus an optional `parts` array (`PaperPart`: id, partLabel, subtitle, instruction, marksText, endLabel, blocks, texts?). Old single-part drafts/JSON load as a single Part A — backward compatible with zero migration.
- `activeIndex` (active part) is UI-only state, not persisted. Editing a part label (double-click tab or "Part badge" field) flows into that part's header, instruction, and end label.
- Preview renders **all parts sequentially in one continuous paper flow**; footer page numbers continue across parts (each part's start page computed from pages before it, offsetting per part). Each part keeps its own header badge, instruction, and "END OF PART" label.
- Reset action intercepts paper/blocks resets behind a confirmation dialog ("Reset this paper?"); confirm restores starter paper, cancel leaves state untouched.
- Hydration fix: initial part id no longer uses `crypto.randomUUID()` during first render (made deterministic); saved draft is no longer read during initial render.
- Settings writes (`setSettings`) route to the active part; editor/preview prop shapes kept intact.
- Scope discipline: minimal diffs, no new packages, no file rewrites, only files strictly needed; brief explanations (<3 bullets). Inline callbacks that could cause render loops must bail when nothing changed (e.g., page-count wiring).

## Open questions & assumptions

- Assumes "active part" fields and the `parts` array stay synchronized (single source of truth semantics not yet pinned down; potential drift risk between legacy fields and `parts`).
- The reading-passages editor tab still shows only the active part's texts, while the preview shows every part's passages in sequence — whether the editor needs a full multi-part passages view is unconfirmed.
- Rename via double-click is an inferred affordance; discoverability may need review.
- Whether reset should also guard other destructive actions (e.g., removing a part) not yet specified.