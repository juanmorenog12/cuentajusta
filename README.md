# Billocate: Bill Splitter

**Your bill. Your share.** · GEN-001

Billocate (formerly Cuenta Justa) is a free, privacy-focused web app for splitting receipts. Public test build v0.20 Beta 1.20. Check every item, quantity and charge against the original receipt. Grouping duplicate unit-price details requires your confirmation. The experimental BLC classifier is not included.

## Features
- Scan one or up to 12 receipt photos, with manual cropping and rotation, or enter items manually.
- Assign individual units or shared items to people; split taxes, tips, fees and discounts.
- Smart Review flags uncertain or changed fields, offers explicit confirmation or correction and can show the original photo excerpt.
- Review receipt totals before confirming and copy or share the exact-cent breakdown.
- Spanish and English, light and dark themes, optional local draft without photos or scanned text.
- Local scanning with PP-OCRv6 Small and ONNX Runtime Web, with Tesseract as a technical fallback. Offline preparation verifies and caches both engines; browser storage may be evicted.

## Privacy and limitations
No accounts, payment processing, paid APIs or application analytics. Receipt images are processed locally. The optional draft stores names, items, amounts and allocations on the device, not receipt images or OCR text. Never upload real receipts or personal data to the repository. Matching totals do not prove correct recognition; always review the original.

## Development status
Independent Chromium audit of alpha 1: 59/63 prices and quantities, 7/10 complete receipts, no silent errors observed on ten private test photos. This small sample is not a general accuracy claim. Dual-engine offline preparation, Smart Review, mobile validation, official model provenance and final audit are release gates. See [technical notes](docs/PP-OCR-ALPHA.md), [security](SECURITY.md) and [changelog](CHANGELOG.md). 

## Credits
PP-OCRv6 Small (Apache-2.0), ONNX Runtime Web (MIT), and Tesseract.js (Apache-2.0). Notices are included in the respective vendor directories. Official PaddlePaddle model equivalence remains pending before production release.
