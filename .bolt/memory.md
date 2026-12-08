# Project memory

## Product intent & audience

- **DSE Paper Studio**: a tool for composing HKDSE-style exam papers (e.g., English reading papers) with A4 layout, instruction frames, marks, question blocks, and print/PDF-ready preview.
- Users author papers in an editor (Reading Passages / Question-Answer Book tabs) and see a faithful preview; papers persist via localStorage drafts and JSON import/export.

## Brand personality & voice

- Precision exam-tool feel: formal, structured, exam-board-like output (HKDSE conventions, e.g., Part A / Part B labels, marks totals).
- UI copy is terse and functional; studio chrome stays visually subordinate to the paper itself.

## Visual design & UX direction

- A4 paper simulation in preview with established CSS classes that must remain untouched: `.frame-instruction`, `.frame-marks`, `.question-marks`, `.truth-table`, and `@media print` rules.
- `.paper-section` now carries `break-after: avoid; page-break-after: avoid;` for keep-with-next printing.
- Document tab order: Reading Passages on the left (default on load), Question-Answer Book on the right; tab pattern remains click-to-switch, double-click-to-rename, X to remove, "+" to add, last part undeletable.
- Non-blocking reminders use a subtle amber banner with inline quick-action buttons; helper tips (e.g., cover-page/Start page no. advice) live in the preview info area and must be hidden under `@media print`.
- Prefer minimal targeted edits; new UI should blend with existing HKDSE studio styling rather than introduce new visual systems.

## Decisions, constraints & rationale

- Framework: Vite + React + TypeScript + Tailwind; tests used as verification gate alongside typecheck + build.
- Multi-part model: `PaperSettings` retains legacy `part`/`partLabel`/`instruction`/`marksText`/`endLabel` fields as the *active-part* fields, plus an optional `parts` array (`PaperPart`: id, partLabel, subtitle, instruction, marksText, endLabel, blocks, texts?). Old single-part drafts/JSON load as a single Part A — backward compatible with zero migration.
- `activeIndex` (active part) is UI-only state, not persisted. Part label editing flows into that part's header, instruction, and end label.
- Preview renders all parts sequentially in one continuous paper flow; footer page numbers continue across parts; each part keeps its own header badge, instruction, and "END OF PART" label.
- **Tab/reminder**: extra `Text N` section dividers beyond available reading texts trigger an amber banner with "Review texts" (switch tab) and "Add text" quick actions.
- **Auto-sync**: question numbers (skipping `section` dividers), total marks (`autoMarks`), and auto instructions (`autoInstruction`, using `Math.max(texts.length, textSectionCount)`) recalculate on every add/delete/duplicate/reorder/switch, including cross-part offsets; an "Auto" checkbox beside the instruction line disables auto-generation for manual text.
- **Rename auto-sync**: part label renames propagate to `paperLine` (`PART <label>`), `endLabel` (`END OF PART <label>`), `code` and `footerPrefix` (trailing/segment `-<label>` / `-<label>-`). Hand-edited values are flagged customized (via `markCustomized`) and never auto-overwritten afterward.
- **Keep-with-next**: `packPages` / page logic in `src/lib/paper.ts` and `src/components/studio/paper-preview.tsx` evaluates a `section` divider together with the following block; if both don't fit, both move to the next page.
- Hydration fix: initial part id is deterministic (no `crypto.randomUUID()` during first render); saved draft not read during initial render.
- Scope discipline: minimal diffs, no new packages; inline callbacks must bail when nothing changed (e.g., page-count wiring).
- Known gotcha: `$&` in string literals can be mangled during edits (replacement-pattern expansion) — prefer string concatenation in relabel/default-generation code.

## Open questions & assumptions

- Assumes "active part" fields and the `parts` array stay synchronized (single source of truth semantics not yet pinned down; potential drift risk between legacy fields and `parts`).
- Rename via double-click is an inferred affordance; discoverability may need review.
- Whether reset should also guard other destructive actions (e.g., removing a part) not yet specified.
- Customized-field flags: how users discover/reset the Auto behavior for `paperLine`/`code`/`footerPrefix` could be more discoverable.