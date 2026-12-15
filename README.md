# Cuenta justa v0.18 beta — GEN-001

PWA estática basada en v0.3. Sin servidor de aplicación, pagos, API de pago, cuentas en la aplicación ni analítica propia. No contiene facturas reales. 

## Publicar en GitHub Pages (plan Free)
1. Crea un repositorio NUEVO público, por ejemplo `cuenta-justa`, bajo tu propia cuenta. No uses un repositorio existente. No necesitas GitHub Pro ni introducir datos de pago.
2. Extrae el ZIP y sube los archivos de esta carpeta al nivel raíz del repositorio, incluidos `icons/` y `.nojekyll` si tu interfaz los admite. Confirma los archivos antes de hacer commit.
3. En Settings > Pages, selecciona Deploy from a branch, main, /(root), Save. No crees workflows de pago ni dominios personalizados.
4. Abre el enlace HTTPS que muestra Pages. En Safari, Compartir > Añadir a pantalla de inicio.

## Novedades de v0.11
Tema claro u oscuro, consumo por persona en vivo, validación de nombres únicos y compartir nativo solo en teléfonos compatibles. Opcionalmente activa el borrador local para recuperar los importes y asignaciones; no se guardan imágenes ni texto OCR. Para pruebas locales ejecuta `node tests/regression.cjs`. El modo de pruebas simula el DOM y no sustituye Safari real.

## Idioma / Language
Usa el selector ES/EN en la esquina superior derecha para cambiar entre español e inglés. La preferencia se guarda localmente. El cambio no borra los datos de la cuenta ni traduce los nombres de productos. OCR reconoce inglés y español en ambos modos.

Use the ES/EN flag button in the top-right corner to switch languages. Language and theme preferences are stored locally. Bill data stays in memory unless you explicitly enable the local draft. Both OCR languages remain enabled.

## Cargos adicionales
Cada cargo o descuento muestra su equivalente: importe calculado en dólares cuando se introduce un porcentaje, o porcentaje aproximado del subtotal cuando se introduce un monto fijo.

## Impuestos y propina
Elige $ o % para cada cargo. El porcentaje se calcula sobre el subtotal de productos, antes de impuestos y demás cargos. Los importes leídos por OCR permanecen fijos inicialmente; cambia a porcentaje si quieres que se recalculen al editar productos. El reparto de propina es independiente de su unidad.

## Interfaz y desglose
Navega por Importar, Personas, Productos, Revisar y Resultado, o elige Ver todo. Tras confirmar la revisión, Copiar desglose completo genera un resumen por persona con sus productos, impuestos, propina, recargos y total. Los importes se verifican contra el motor de cálculo.

## Asignación por unidad
Las cantidades reconocidas se separan automáticamente al importar. Cada unidad puede asignarse a una o varias personas, sin alterar el importe total de la línea. Revisa las cantidades y los precios antes de confirmar.

## Recorte opcional
Usa Recortar en una fotografía para ajustar sus cuatro bordes. Aplicar recorte cambia solo la región usada por OCR; Usar original restaura la fotografía completa. El original nunca se modifica ni se almacena en el borrador. Puedes escanear directamente sin recortar.

## Facturas largas
Añade hasta 12 fotos de una sola factura, ordenadas de arriba hacia abajo. Repite 2–3 líneas entre fotos. Revisa las coincidencias y el total antes de confirmar; si hay un error, restaura el texto sin unir o edítalo. Las imágenes se procesan una a una en memoria.

## Alcance y privacidad
La aplicación básica se almacena localmente al cargarla mediante HTTPS. No conserva los datos introducidos al cerrar o recargar salvo que el usuario active voluntariamente el borrador local. El OCR usa Tesseract.js 6.0.1 (Apache-2.0) desde jsDelivr tras confirmación; pueden descargarse también archivos de motor e idiomas de terceros. El código de la app no envía fotografías a servidores; el OCR externo no fue auditado ni se pudo probar integralmente en el entorno de desarrollo. No se garantiza OCR sin conexión. Usa entrada manual o Live Text si falla. No subas fotos de facturas, claves o información personal al repositorio.

Documentación: https://github.com/naptha/tesseract.js ; https://docs.github.com/en/pages

## v0.16
OCR cancelable con límites de espera, SRI del script y worker, CSP, corrección offline con parámetros y mejoras del analizador. El núcleo y los modelos de idioma no tienen aún verificación integral. Ver [SECURITY.md](SECURITY.md). Ejecutar `node tests/regression.cjs` y `node tests/ocr-lifecycle.cjs`; ambas suites son simuladas, no pruebas de navegador.

## v0.17 — Fair Split 2.0
Ejecutar `node tests/regression.cjs`, `node tests/audit-corpus.cjs` y `node tests/ocr-lifecycle.cjs`. El corpus independiente contiene 251 entradas sintéticas; sus snapshots detectan regresiones, no certifican la interpretación. Las opciones OCR pendientes no se guardan en borradores. No se incorporan recibos reales.

## v0.18 — Final Security & Offline OCR
El OCR descarga exclusivamente archivos fijados de `vendor/ocr/`, verifica SHA-256 de cada archivo reconstruido y conserva en una caché independiente las dependencias públicas completas. Selecciona **Preparar OCR sin conexión** antes de salir de cobertura; el navegador puede expulsar la caché. No se almacenan fotos. La descarga inicial del núcleo compatible y los dos idiomas suma unos 9,2 MB sin compresión. Ejecutar también `node tests/ocr-assets.cjs` y `CHROME_BIN=/ruta/chromium node tests/ocr-browser.cjs`.
