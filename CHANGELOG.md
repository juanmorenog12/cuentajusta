# Billocate v0.20 Beta 1.20 · 2026-12-17

- Offer explicit grouping of adjacent unit price details when printed amounts reconcile. Keep the original on cancellation and require Smart Review on acceptance.
- Public reference build based on Beta 1.19. No BLC weights or training materials.

# v0.20 alpha 10 — development benchmark safety candidate

- Recognize guarded financial aliases, explicit reverse-position tax and reconciled tax tables; reject untrusted payment/header-to-product associations.
- Flag structural risks regardless of token confidence, require explicit whole-receipt review and reopen that acknowledgement after changes. Preserve previous bill on empty import but block confirmation until retry or explicit manual continuation.
- Permit a single button to confirm a pending line amount and its quantity together; preserve separate corrections and financial gates.
- Keep the experimental 0.90 threshold. No OCR engine or dependency changes. Updated shell/cache readiness version.
- Cached development OCR replay, synthetic regression and mock review checks passed; fresh browser photo runs and memory/mobile/holdout gates remain open.

# v0.20 alpha 9 — quantity safety and review usability

- Require confirmation for single-unit readings; localize quantity warnings when exact row provenance permits.
- Show implicit quantity source rows, hide unit count during pending quantity review, expand highlights, improve focus and contrast, prune detached localization nodes. Browser verification and memory profiling pending.

# v0.20 alpha 8 — independent audit fixes

- B-01: enforce quantity review on parser warnings regardless of confidence or reconciled totals; include large and nondivisible quantities.
- I-01: render rotated thumbnails in a bounded canvas rather than overlapping controls.
- Add high-confidence quantity regression tests. Real browser verification pending.

# v0.20 alpha 7 — audit candidate

- Extend review regression checks for tax, fee, disabled charges and stale controls.
- Bump shell/cache readiness identifier after the Smart Review hardening changes.
- Keep final publication gated on independent browser, mobile, model provenance and accuracy validation.

# v0.20 alpha 6 — Smart Review controls

- Add field-level confirmation/correction and original photo excerpts for uncertain OCR readings.
- Invalidate changed fields and require fresh review after restoring scanned drafts. Preserve independent financial reconciliation and exact-cent allocation.
- Add mock-DOM Smart Review tests for corrections, missing total, quantity changes, evidence and drafts. Flag initial reconciliation failures and invalidate removed-photo evidence.
- Add offline app-shell entry and update documentation. Browser audit and calibration remain release gates.

# v0.20 alpha 5 — parser source provenance

- Track optional per-field source ranges without changing parser output or financial arithmetic. Conservative amount/quantity evidence, repeated amounts distinguished by source position.
- Add corpus equivalence tests. Smart Review controls and finalization gate remain pending.

# v0.20 alpha 4 — OCR evidence alignment

- Preserve character evidence through the existing canonical merge and photo ordering (A-02 foundation).
- Invert crop, rotation and scaling to decoded-original photo coordinates. Discard evidence on text edits and other invalidating actions. No evidence saved in drafts.
- Add deterministic tests; field-level Smart Review not enabled yet.

# v0.20 alpha 3 — Billocate brand and interface

- Apply Billocate name, tagline, receipt/check icons and PWA metadata. Preserve existing storage keys and URL.
- Move draft control below manual input and privacy to the footer. Use plain-language offline scan labels and bilingual copy.
- Hide detected unit count in import notice when independent unit verification is required (Q-02).
- Refresh public README and keep the previous user-edited README in historical documentation.

# v0.20 alpha 2 — dual-engine offline preparation

- Prepare and verify both engines in a single cancellable offline setup; distinguish partial preparation from complete readiness (A-01).
- Extend browser test to cover both engines offline and all legacy integrity checks; actual execution pending.
- Correct asset installation documentation after b420fb7 (A-03). Official provenance remains pending.

# v0.20 alpha 1 — experimental Billocate OCR integration

- Added a dedicated PP-OCRv6 Small worker with pinned runtime/model integrity, local cache and character evidence.
- Kept Tesseract as technical fallback and the RC2 parser unchanged. Explicit import until Smart Review is ready.
- Validate 18,710 recognition classes against the already-space-terminated dictionary; provide actual ONNX/WASM smoke tests in Node.
- Assets installed from the verified transfer ZIP; official provenance, actual browser inference, mobile tests, Smart Review and rebranding remain release gates.

# Historial
## 0.18 beta
- T-03: seis dependencias OCR alojadas en el mismo origen, fijadas con SHA-256 y licencias upstream. Los archivos grandes se reconstruyen desde fragmentos binarios; se comprueba la huella completa antes de ejecutar. CSP sin CDN; modelos verificados transferidos al worker y caché de idioma interna deshabilitada.
- T-02: descarga con progreso de bytes, límite de inactividad de 30 s y conservación de archivos completos verificados; preparación offline explícita y caché del bootstrap con SRI. La descarga no consume el presupuesto fijo de reconocimiento. Se comprueba la versión del service worker antes de confirmar la preparación offline.
- U-01: elección explícita entre cantidades/miles también en columnas OCR alineadas cuando ambas lecturas cuadran. Tres variantes nuevas verificadas; corpus previo sin cambios.
- U-02: normalizar cero negativo en el proyector de snapshots para Node.
- 4195 comprobaciones de regresión en DOM simulado, 251 snapshots y 29 verificaciones de ciclo de vida/CSP/offline simuladas; añadido test de integridad de assets y arnés de Chromium. Validación independiente de navegador y dispositivos reales pendiente.
## 0.17 beta
- H-08: redondeo conjunto exacto de productos compartidos mediante flujo integral. Cada fila conserva su importe; cada persona queda en piso/techo del consumo racional acumulado. El consumo en vivo, el cálculo y el desglose utilizan la misma asignación determinista.
- T-01: cuando ambas lecturas (miles y cantidad) son matemáticamente posibles, se muestran antes de importar. No se modifica la cuenta ni se habilita copiar/compartir hasta elegir. Una cabecera de cantidad explícita permite usar esa lectura. La selección todavía requiere revisión general. El borrador no guarda texto OCR ni opciones sin elegir.
- 251 entradas sintéticas de la sexta auditoría incorporadas en tests/fixtures/audit-v016.json, con línea base ejecutada de v0.16. 16 casos requieren selección y no hay diferencias en los valores financieros provisionales. 4183 comprobaciones de regresión en DOM simulado (3000 casos aleatorios nuevos), 25 de OCR/CSP/offline y 251 snapshots de corpus. Falta auditoría real de navegador. Seguridad T-03 y rendimiento T-02 se mantienen para v0.18.
## 0.16 beta
- S-01–S-05: recuperación por subtotal si falla el total, consenso por candidato, aviso de falsa conciliación con cantidades, cabeceras CANT/VALOR, ajustes negativos pendientes y alternativas homogéneas aun por encima de ocho candidatos.
- H-03: cancelación del OCR, límites de descarga/inicialización/preparación/reconocimiento y límite total, terminación del worker y descarte de resultados tardíos.
- H-04: SRI del script y worker de Tesseract 6.0.1, CSP con hashes y núcleo fijado en 6.0.0. Núcleo y datos de idioma aún no tienen SRI de extremo a extremo; ver SECURITY.md.
- H-12: etiquetas españolas de propina e impuestos. H-15: navegación offline canónica para / e index.html con parámetros, sin almacenar las consultas.
- 1170 comprobaciones de regresión (370 fuera de bucles matemáticos) y 25 comprobaciones de ciclo de OCR/CSP/offline, todas simuladas. Falta comprobar el CDN real, CSP, OCR y cancelación en Chromium/Safari; no se declara resuelto H-04 por completo.
## 0.15.3 beta
- Cuarta auditoría P-03/P-06/Q-01–Q-08: confirmación explícita de descuentos para toda la mesa, descuentos personales y genéricos pendientes, conciliación acotada a ocho importes ambiguos en productos, impuestos, propinas, cargos y referencias, grupos iguales/proporcionales y cargos positivos dirigidos, cabeceras de cantidad, avisos y controles accesibles.
- 1145 comprobaciones en DOM simulado; 345 fuera de bucles matemáticos. Pendiente navegador real, OCR real y auditoría independiente. La confirmación global no se guarda en borradores; los importes ambiguos siguen requiriendo revisión.
## 0.15.2 beta
- Tercera auditoría P-01–P-09: importes con espacios ambiguos conciliados con referencias y revisión explícita, productos positivos conservados, descuentos dirigidos a varias personas, descuentos manuales/personales pendientes, subtotales netos, controles accesibles y campos móviles, puntos de relleno y conciliación provisional de cargos incluidos.
- 1113 comprobaciones en DOM simulado; 313 fuera de los bucles matemáticos. Pendiente validación independiente de navegador y accesibilidad. Los formatos ambiguos no son deducibles de manera universal.
## 0.15.1 beta
- Segunda auditoría N-01–N-10: descuentos individuales pendientes hasta selección explícita; importes pegados y agrupados por espacios; guías de propina; vocabulario financiero ampliado; conservación de líneas con precio unitario dudoso; análisis acotado de espacios; pagos y cantidades dudosas.
- 1080 comprobaciones en DOM simulado; 280 fuera de los bucles matemáticos. Pendiente verificación independiente y navegador real.
## 0.15 beta
- Auditoría H-01/H-02/H-05/H-06/H-07: guías de propina acotadas; importes agrupados US/EU sin truncar; protección de nombres numéricos conocidos, avisos de cantidad ambigua y validación de columnas unitarias; etiquetas financieras estrictas, impuestos incluidos informativos y nuevos cargos. H-16: separadores y descuentos explícitos.
- 1031 comprobaciones (231 fuera de los 800 checks matemáticos aleatorios). Pruebas en DOM simulado; navegador real pendiente. No se convierte moneda ni se modifica el cálculo.
## 0.14 beta
- Etiquetas financieras OCR tolerantes a errores comunes, incluso sin subtotal anterior; cantidades laterales dudosas se señalan en avisos.
- Avisos de impuestos y propinas anómalos, diferencia de total y sugerencia de corrección de un cargo cuando una edición plausible y única reconcilia el total. Sin cambios monetarios automáticos.
- Escaneos sin subtotal o total requieren introducir los valores o confirmación manual adicional. Procedencia de importación conservada en borradores opt-in.
- 972 regression checks passed (mock DOM).. Validación en navegador real pendiente.
## 0.13 beta
- Limpieza conservadora de columnas de ruido en nombres; cantidades conservadas, reconocimiento de cargos de grupos y variantes OCR de Total.
- Sugerencia explícita de corrección de un importe anómalo si una sustitución plausible de símbolo monetario reconcilia el subtotal. Nunca modifica importes automáticamente. Diferencias restantes requieren revisión de impuestos, propina y cargos.
- 940 regression checks passed (mock DOM).. Validación en navegador real pendiente.
## 0.12 beta
- Favorece totales iguales para consumos iguales mediante redistribución de centavos entre cargos, preservando importes y cuotas individuales de redondeo. No garantiza igualdad cuando no se puede alcanzar con ajustes locales. Desglose compartido usa las mismas asignaciones.
- 921 regression checks passed (mock DOM)..
## 0.11.4 beta
- Recuperación de ruido aislado mediante separación de columnas OCR, sin depender de una lista cerrada de símbolos. Mantiene rechazo de importes ambiguos y avisos de revisión.
- 117 comprobaciones de regresión en DOM simulado. Sin cambios en motor de cálculo ni recorte.
## 0.11.3 beta
- Recuperación de símbolos monetarios aislados en columnas de ruido OCR, sin aceptar importes ambiguos ni eliminar productos repetidos legítimos.
- 65 comprobaciones de regresión en DOM simulado. Sin cambios en el cálculo ni recorte.
## 0.11.2 beta
- Recuperación conservadora de importes con ruido OCR antes y después del precio; advertencias y texto original conservados.
- Recorte rectangular opcional por foto, controles táctiles y cuatro bordes ajustables; volver al original sin modificar el archivo. Rotación conserva recorte. Procesamiento local en memoria.
- 45 regression checks passed (mock DOM).. Validación real del recorte y OCR en teléfonos pendiente.
## 0.11.1 beta
- Consumo pendiente en naranja con fondo sutil; al llegar a cero se muestra en verde con fondo de confirmación. Contador verde al completar todas las asignaciones. Colores adaptados a ambos temas.
- 28 comprobaciones de regresión en DOM simulado; sin cambios en la aritmética.
## 0.11 beta (development)
- Tema claro/oscuro y preferencia local, compartir desde teléfonos compatibles, consumo en vivo antes de cargos.
- Nombres únicos (sin distinguir mayúsculas y espacios redundantes), aviso por participante y bloqueo de confirmación; nombres automáticos sin colisiones.
- Conversión exacta de recargos o aviso si no es posible, invalidación al cambiar asignaciones/cargos, unión conservadora de precios separados y conciliación de descuentos explícitos.
- Borrador local voluntario sin imágenes ni texto OCR, con restauración y borrado.
- Pruebas permanentes sin dependencias en tests/regression.cjs. Validación visual, OCR real y compartir en Safari pendientes.
## 0.10 beta (development)
- Interfaz en español e inglés, selector de idioma con banderas y preferencia local.
- Traducción de navegación, avisos, mensajes OCR, cargos y desglose para compartir. Conserva nombres, productos y texto original de la factura.
- Motor OCR, parser y aritmética conservados. Validación de navegador real pendiente.
## 0.9.1 beta
- Cada recargo o descuento muestra su equivalencia en dólares o porcentaje del subtotal en tiempo real.
- Conserva la lógica de cálculo y el modo de reparto de cargos. 60 comprobaciones de lógica e integración estática; validación visual en Safari pendiente.
## 0.9 beta
- Impuestos y propina en dólares o porcentaje del subtotal, con equivalencia en tiempo real y conversión que conserva el importe cuando hay subtotal válido.
- Precisión de hasta seis decimales en porcentajes; redondeo de importes en centavos. OCR conserva montos impresos en modo fijo.
- Desglose y resultado identifican porcentajes ingresados; reparto de propina igual o proporcional y cargos existentes conservados.
- 214 comprobaciones de lógica y coherencia; validación de sintaxis. Interfaz y OCR real en Safari pendientes de validar.
## 0.8.2 beta
- Reordenación conservadora de capturas cuando una única foto contiene subtotal y total, sin productos, y las otras contienen productos sin resumen.
- Aviso de orden corregido; casos ambiguos conservan el orden manual y requieren revisión.
- 14 pruebas de lógica superadas; OCR real pendiente de validar.
## 0.8 beta
- Rediseño premium responsive, navegación en cinco pasos, vista completa opcional y total visible en cabecera.
- Texto para compartir con productos por persona, subtotal, propina, impuestos, recargos y total individual; verificación contra el cálculo existente.
- Motor de cálculo, parser, OCR multifoto y separación de unidades sin cambios.
- Caché PWA actualizada. Validación real en Safari y OCR pendientes.
## 0.7 beta
- Separación automática de cantidades importadas en unidades asignables individualmente.
- Conservación exacta de centavos y del subtotal de cada línea; reparto del residuo de redondeo entre unidades.
- 281 comprobaciones de lógica e integración estática superadas. Pruebas reales de OCR y Safari pendientes.
## 0.6 beta
- Cantidades al final del nombre (× 2 o x 2) y conservación del importe total de línea.
- Reconocimiento de recargos SR con porcentaje explícito; se usa el importe impreso.
- Reconstrucción conservadora de nombres cortados tras preposiciones.
- Conserva productos repetidos y verifica diferencias de subtotal y total.
- 14 comprobaciones de parser e integración superadas; OCR real y Safari pendientes.
## 0.5 beta
- Varias fotos de una misma factura (hasta 12), añadidas desde galería o cámara, con orden, giro y eliminación individuales.
- OCR secuencial con un único worker y progreso por foto.
- Unión conservadora de líneas coincidentes en los bordes, revisión de coincidencias y restauración del texto original.
- 11 pruebas de unión de texto superadas y 6 comprobaciones estáticas de integración; OCR y Safari reales pendientes.
- Caché PWA actualizada; no hay servicios nuevos ni costes adicionales.
## 0.4 beta
- Manifest, iconos, service worker con caché restringida y rutas relativas compatibles con GitHub Pages.
- Instrucciones de instalación iOS y aviso sobre modo offline.
- Conserva la lógica de cálculo y lectura de texto de v0.3.
- OCR externo e instalación real en iPhone pendientes de prueba.

## v0.19 RC1 (development candidate)
- Imported receipts require a paid total entered or independently read from a printed total; missing-subtotal acknowledgement does not bypass it.
- Reconcile a repeated charge/category summary only when independent payment and arithmetic evidence agree; payment alone is not promoted to a printed total.
- Tax aliases, tip guide rows, total priority, narrow OCR noise recovery and included service subtotal checks. Capture/crop guidance; OCR engine and assets unchanged.
- 10 anonymized transcriptions checked in simulated DOM, 251 prior snapshots unchanged. Original photos and private corpus excluded from repository; independent Chromium and device tests pending.

- New safeguard from F03 replay: noisy repaired financial labels plus uncertain quantities require independently entered unit count; generic checkboxes are insufficient. Flag persists in drafts, count must be re-entered. Text replay recovered 47/63 lines (was 45), 43/63 quantities (was 41), 3/10 exact calculated totals (was 0), 2/10 exact financial and quantity results (was 0). Real photo re-scan and independent tests pending.

## v0.19 RC2
- Q-01: accept a nonzero balance following a regular total only when it equals that total plus a subsequently recorded unambiguous tip. Explicit grand totals retain priority.
- Q-02: no longer display the detected unit count in the verification panel. Explicit independent entry is still required; this does not make deliberate guessing impossible.
- 4212 simulated DOM checks, 251 prior corpus cases unchanged. RC1 browser/security audit passed; RC2 browser and mobile confirmation pending. No OCR asset changes.
