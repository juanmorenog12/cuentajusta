# Billocate v0.20 — experimental integration and audit history

Development branch only; the public RC2 and its README are not changed. No release or repository rename yet.

## Build and test locally

1. Check out this branch.
2. The six pinned resources and notices are included from `b420fb7`. The installer remains available to reproduce the installation from the verified transfer ZIP.
3. Serve the repository with a static HTTPS/localhost server. Use the existing scan button. The worker uses PP-OCRv6 Small, ONNX Runtime Web 1.31.1, one WASM thread, the RC2 canvas preprocessing, DB detection and CTC recognition with spatial reconstruction.
4. Review the OCR text and explicitly import it. Run `node tests/regression.cjs`, `node tests/audit-corpus.cjs`, `node tests/ocr-lifecycle.cjs` and `node tests/ppocr-alpha.cjs`. With assets installed, also run `node tests/ppocr-models.cjs` (actual WASM inference in Node, no browser or photos).

The six resources and six license/notice files are checked in on this experimental branch. The independent audit confirmed their sizes and SHA-256, redistribution notices, actual Chromium inference, offline PP-OCR, and rejection of three tampered resources. Official PaddlePaddle model archive equivalence remains unverified: do not publish to production before that release gate is closed.

The experimental worker checks all six resources, including executable runtime JS/MJS, before use, caches only verified public assets, and releases its memory by termination. Technical failures use the existing Tesseract path; OCR disagreement or financial mismatch never triggers a second engine. Advanced scan does not auto-import a bill before Smart Review is implemented.

## Release gates
- The independent audit at b420fb7 reproduced 59/63 price and quantity readings, 7/10 correct receipts and zero observed silent errors, median 7.2 s in Chromium. Retest after changes, then evaluate a separate blind lot and real Safari/Android. Both exact ONNX models executed successfully under Node/WASM on synthetic tensors; the recognizer has 18,710 classes (the dictionary includes the space already).
- Verify official PaddlePaddle provenance and retain required licenses before public deployment.
- Add parser field source spans, inverse transforms for crop/rotation/resize, photo identities through page merging, invalidation after text edits, user review controls and global reconciliation. Character evidence is returned by the worker and discarded after the experimental scan; it is not yet tied to fields. Never claim confidence implies correctness.
- Complete Smart Review, UI cleanup, Q-02, brand, PWA/URL migration and independent audit. Keep existing exact-cent financial engine.

No receipt images, raw receipt text, private fixtures, personal information, or secrets are included.

## A-01 / A-03 follow-up
Offline preparation now attempts both engines sequentially under one cancellable run and reports full readiness only if both were cached and the matching dual-engine service worker responds. A legacy controller cannot report full readiness. Partial success is explicit. The browser test now exercises both engines after network shutdown and preserves all five legacy tamper checks. The six dual-preparation mock scenarios pass; run `node tests/ppocr-offline.cjs`. The revised browser test still needs execution in actual Chromium. A-02 (map through merge) remains part of Smart Review.

## Alpha 4 — evidence bridge
The worker evidence is now aligned to the exact merged text (including trimming, reordering and overlap removal). Every character has a source photo index and decoded-original coordinates from the inverse crop, rotation and resize. Evidence remains in RAM and is invalidated on edits, new scans, photo replacement, restoration and page exit. The parser output is unchanged: field-level provenance, review controls and their financial gate still need implementation. Run `node tests/ppocr-evidence.cjs`.

## Alpha 5 — parser provenance
Optional `parseReceipt(text, forced, true)` returns non-enumerable `sourceTrace` with input offsets for recognized fields. It tracks actual source rows including joined price lines; direct amount tokens are supplied only when the final parsed value agrees with the unambiguous source. Multiple tax/tip entries carry distinct records. Inferred/changed fields do not receive direct evidence. Quantity tokens are conservative; missing evidence is not confirmation. The existing app does not yet enable Smart Review. Run `node tests/ppocr-provenance.cjs`.

## Alpha 6 — Smart Review
Advanced scans and technical fallback imports now require field-level review when evidence is missing or below the experimental 0.90 threshold. Confirm or correct line totals, quantities, tax, tip, charges and printed references. Corrections never change unrelated reference totals. Quantity changes clear assignments for that group only with explicit consent. Changes invalidate affected confirmations; restored drafts require new review without storing photos, confidence maps or confirmations. Financial reconciliation, assignment and original-receipt checks still apply. Browser and mobile validation and blind threshold calibration remain required.

Smart Review also flags all financial fields when the imported references do not reconcile. Removing original photos invalidates evidence; stale controls cannot confirm a different revision. Run `node tests/smart-review.cjs` for mock DOM checks. A fresh browser/mobile audit is still required.

## Alpha 7 — audit candidate
The Smart Review feature is implemented. Run the complete legacy and new test suites, plus real Chromium, mobile Safari/Android, tamper tests and unseen private receipts. The 0.90 score is provisional; calibration and official model provenance remain open. The repo name and main/Pages are deliberately unchanged.

## Alpha 8 — independent Alpha 7 audit follow-up
- B-01: quantity warnings override confidence. Any quantity ambiguity or uncertain unit-price note conservatively requires review of all imported quantity fields; quantities of at least five or line totals not divisible in cents by quantity also require review. A matching subtotal/total is not proof of correct quantities. Corrections preserve exact-cent allocation.
- I-01: CSS rotation no longer transforms the thumbnail over controls. Rotated non-cropped images use the existing bounded canvas renderer. Controls have a minimum 44 px height. Actual browser/mobile layout and hit testing remain to be independently checked.
- The auditor reported 59/63 lines, 7/10 correct receipts, 50/50 Smart Review checks and 61/61 correct excerpts on Alpha 7. The confidence threshold remains 0.90, provisional and not calibrated: all four observed real errors scored at least 0.985. Do not tune on these ten receipts. Official model provenance and real mobile memory measurements remain open.

## Alpha 9 — follow-up to Alpha 8 audit
Alpha 8 passed the independent Chromium verification (B-01/I-01, 12 suites, 50 UI checks, 61 excerpts, offline dual-engine and tamper checks). Alpha 9 conservatively requires review of single-unit readings (N-02), localizes quantity warnings only on unique exact source rows (otherwise all quantities remain mandatory), shows source rows for implicit quantities (O-01), hides the import unit count when review is pending (N-03), expands token highlights (O-03), improves focus/status (O-05), removes internal brand text (O-06), and prunes detached localization nodes as a possible O-10 retention mitigation. Browser focus/contrast, preview geometry, actual memory growth and revised review workload still require measurement. O-07 filtering and threshold calibration are deferred until Benchmark 100. Official model provenance and physical mobile tests remain release gates.


## Alpha 10 — development-only benchmark candidate

The frozen split is 60 development / 20 validation / 20 blind. Only the 60 development texts and aggregate token diagnostics were replayed; no images, reference labels, source IDs, validation membership or blind data are checked in. The audit's 0.90 threshold and both engine/model files remain unchanged.

Parser safety: narrow financial aliases, reverse tax only from an explicitly printed adjacent amount plus reconciliation, a tax table only when printed rate/amount/net/gross agree, and taxable-marker alternatives only when independently printed net plus charges equals total. Metadata and ambiguous product associations raise a mandatory receipt-layout review; the user must compare all rows with the original. An empty import preserves the previous bill but blocks confirmation until explicit continuation or a successful reimport. Two pending fields on the same line can be confirmed together, without bypassing separate corrections.

Replay proposal (local only, input supplied by the auditor):

    node scripts/replay-benchmark-dev.cjs . /private/path/diagnostico/diag-dev-completo.json /tmp/replay.json
    python3 -I /private/path/scripts/score_dev.py /tmp/replay.json /private/path/particiones/desarrollo/reference.json /tmp/score.json

Alpha 9 baseline reproduced the auditor's 60-receipt metrics exactly with this replay (line-level and token-span aggregates; not exact character evidence). Alpha 10 results:

| Metric | Alpha 9 | Alpha 10 replay |
|---|---:|---:|
| Correct line amounts / 232 | 188 | 192 |
| Correct quantities / 232 | 198 | 202 |
| Exact names / 232 | 182 | 186 |
| Missing annotated lines | 28 | 24 |
| Extra nonzero lines | 35 | 25 |
| Correct tax / 60 | 44 | 47 |
| Correct printed total / 60 | 49 | 56 |
| Correct computed product sum / 60 | 39 | 38 |
| Monetary-complete / 60 | 19 | 27 |
| Fully correct / 60 | 19 | 25 |
| Incorrect scored fields without alert | 9 | 0 |
| Correct scored fields flagged | 418 | 446 |

This is not fresh end-to-end OCR and the zero observed false negatives are not a general accuracy guarantee. The computed product sum regressed by one case: misclassified header amounts are no longer treated as reliable items, even when arithmetic happened to reconcile. False positive rate increased (71.9% to 73.5%); the combined-confirmation option preserves review but can reduce clicks when both fields are correct. There were 152 eligible pairs, not measured user tap savings. The scorer's generic interaction estimate before grouped actions is 12.1 vs 12.27. No threshold calibration was performed.

Nine source/mock suites passed, including 4,212 regression checks, 251 independent synthetic receipts and additional Smart Review cases. The real Chromium shell test (tests/alpha10-browser.cjs) was added but cannot run in the development executor because no Chromium executable is installed. Fresh 60-photo scans, independent accept-all scenario and comparison against the above replay, offline/tamper/model tests, 40-scan memory profile, real iOS/Android and official asset provenance remain required. Do not merge into main or publish Pages; validation and blind runs remain auditor-only.

## Alpha 11 development handoff

Based on 5cc496e. No model or confidence threshold changes. Detection uses a 1600 px long-side budget with a full-size retry for sparse or small text. Recognition samples the original canvas. Angled rows are compared with horizontal grouping by box identity. Any changed price association triggers whole-receipt review. Arithmetic proposals are scan-only and never overwrite an existing reference. Paid total verification is mandatory.

Development only, 60 photos, local Node WASM + @napi-rs/canvas with mock DOM Smart Review. 212/232 prices, 58/60 totals, 38/60 financially correct, 37/60 complete, zero detected incorrect clear fields and zero exports without individual confirmation. Estimated 12.25 interventions per receipt. Replaying the supplied Chromium boxes instead yielded 214/232 prices and 39/60 financially correct. Neither is a browser run of this build. Review load remains high. No validation v2 or blind data used.

Next developer should run both browser suites and the development set in Chromium, verify both confirmation paths, rotated evidence, offline behavior and mobile stability. Resolve release blockers only. Keep validation v2 sealed until the candidate commit is frozen and keep blind evaluation for the final release decision.
