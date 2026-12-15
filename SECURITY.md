# Security notes — v0.16

Tesseract.js 6.0.1 (Apache-2.0) loads after consent. The main script has browser-enforced SRI; worker bytes use fetch integrity plus Web Crypto verification before creating a Blob Worker. Expected hashes are calculated from base64 GitHub blob bytes in the public cdnjs repository:

- tesseract.min.js: sha256-EP/3hIQGd1nEMCigKnLXbQuQ6xcwK7I7WKnsVBC8kos=; Git blob 63f0bd4369eb2a4fea0cb697ebeca5a4f0433ba6; 62961 bytes.
- worker.min.js: sha256-OGRVmQQyOcDrbbCKZQSpLc3CkiAFNfPpM5zXfERDuEI=; Git blob feb48279e8cc12e00a35e350235a5127819b3512; 111162 bytes.

Source: https://github.com/cdnjs/cdnjs/tree/master/ajax/libs/tesseract.js/6.0.1

Core is pinned to tesseract.js-core 6.0.0 on jsDelivr. Language models use Tesseract 6.0.1's default jsDelivr paths; core and language-model bytes do not have end-to-end SRI yet. The CSP restricts scripts, workers, connections and object sources; inline style is permitted for the current UI. Inline application scripts are hashed. WASM compilation is permitted, general JavaScript eval is not. The meta CSP cannot enforce frame-ancestors. Real browser compatibility and the exact CDN response bytes must be independently verified. No receipt uploads are added. Manual entry remains available if verification fails.

The OCR uses per-stage deadlines and a total batch deadline. Native Worker capture is limited to the synchronous call to Tesseract 6.0.1 createWorker; the constructor is restored immediately. Abort and timeout terminate the captured worker, discard late results, and do not automatically import incomplete text. Browser image decoding and synchronous canvas preprocessing cannot be interrupted mid-call; late canvases are released. Browser testing is pending.
