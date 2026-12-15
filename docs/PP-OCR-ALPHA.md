# Billocate v0.20 — experimental integration (alpha 1)

Development branch only; the public RC2 and its README are not changed. No release or repository rename yet.

## Build and test locally

1. Check out this branch.
2. Obtain the previously transferred `ppocrv6-small-assets.zip` (only public model/runtime resources, not receipts).
3. Run `python3 scripts/install-ppocr-assets.py /path/to/ppocrv6-small-assets.zip`.
4. Serve the repository with a static HTTPS/localhost server. Use the existing scan button. The worker uses PP-OCRv6 Small, ONNX Runtime Web 1.31.1, one WASM thread, the RC2 canvas preprocessing, DB detection and CTC recognition with spatial reconstruction.
5. Review the OCR text and explicitly import it. Run `node tests/regression.cjs`, `node tests/audit-corpus.cjs`, `node tests/ocr-lifecycle.cjs` and `node tests/ppocr-alpha.cjs`. With assets installed, also run `node tests/ppocr-models.cjs` (actual WASM inference in Node, no browser or photos).

The six binary files and six notices are intentionally not checked in yet: the official PaddlePaddle archive equivalence has not been independently verified and the current integration channel cannot transfer the large binary files. Installer checks exact sizes/hashes from the transfer; never uploads receipt data.

The experimental worker checks all six resources, including executable runtime JS/MJS, before use, caches only verified public assets, and releases its memory by termination. Technical failures use the existing Tesseract path; OCR disagreement or financial mismatch never triggers a second engine. Advanced scan does not auto-import a bill before Smart Review is implemented.

## Release gates
- Reproduce the 10-photo benchmark in actual Chromium, then a separate blind lot and real Safari/Android. Current code adapts the prototype; the worker loading and new code have not been browser-validated. Both exact ONNX models executed successfully under Node/WASM on synthetic tensors; the recognizer has 18,710 classes (the dictionary includes the space already).
- Verify official PaddlePaddle provenance and retain required licenses before public deployment.
- Add parser field source spans, inverse transforms for crop/rotation/resize, photo identities through page merging, invalidation after text edits, user review controls and global reconciliation. Character evidence is returned by the worker and discarded after the experimental scan; it is not yet tied to fields. Never claim confidence implies correctness.
- Complete Smart Review, UI cleanup, Q-02, brand, PWA/URL migration and independent audit. Keep existing exact-cent financial engine.

No receipt images, raw receipt text, private fixtures, personal information, or secrets are included.
