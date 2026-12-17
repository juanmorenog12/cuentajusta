# Billocate · evaluación sintética en USD

Herramientas experimentales externas a la app. Base probada en Linux con Chromium 158, Node, Playwright 1.62.1 y Python 3.11+. El commit de Billocate es 1b820ba0a87324c088436b96fc0ea7c99aa71c4c (v0.20 Beta 1.19). La propuesta de cantidad es independiente del clasificador de líneas. No se carga en producción ni escribe pesos.

## Reproducción

Usa un entorno Python aislado, curl, Node con playwright@1.62.1 disponible y Chromium. Ejecuta desde este directorio con una copia de confianza del repositorio. Los scripts de replay ejecutan el arnés JS local. Mantén las salidas fuera del repo y usa un directorio nuevo por revisión de código. Ejemplo para el primer bloque y 100 escaneos de desarrollo con un proceso.

```bash
export REPO=/ruta/a/cuentajusta
export CHROMIUM=/usr/bin/chromium
D=$(mktemp -d)
python -m pip install -r requirements.txt
node test.cjs
python fetch.py "$D/input" 1
python prepare.py "$D/first" "$D"/input/train*.parquet
bash run.sh "$REPO" "$D/first" "$D/scan" 100 1 photo dev
python align.py "$D/first" "$D/scan/cache" "$D/silver.jsonl"
```

Para reanudar, conserva D y repite run.sh con los mismos datos, código y caché. El quinto parámetro controla procesos simultáneos. El sexto acepta clean para diagnosticar la variante sin degradación. Dev y validation están agrupados por nombre exacto de comercio con SHA-256 y semilla fija. Las imágenes hermanas comparten partición. No se garantiza que las plantillas sean distintas. El tamaño solicitado es un máximo. Para ampliar la prueba usa el manifiesto completo desde el principio con otra caché.

```bash
python fetch.py "$D/input" 17
python prepare.py "$D/all" "$D"/input/train*.parquet
for fold in dev validation; do
  node replay.cjs "$REPO" "$D/all" - "$D/$fold.raw.json" "$fold" photo 30000
  python score.py "$D/all" "$D/$fold.raw.json" "$D/$fold"
done
bash run.sh "$REPO" "$D/all" "$D/check" 30 5 photo validation
```

El guion como tercer argumento de replay usa el texto original y omite el OCR. Para el control real opcional, real.cjs recibe el repo y el JSON local de 60 transcripciones DEV-001 a DEV-060. Solo mide si la propuesta altera el resultado.

## Procedencia y límites

[albertobarnabo/synthetic-receipts-ocr](https://huggingface.co/datasets/albertobarnabo/synthetic-receipts-ocr/tree/ed46e02b9b1136f6b54847c1d4bce9e94d11e55c), licencia declarada Apache-2.0. Solo train. Descarga con verificación SHA-256 de los objetos LFS. No publicar imágenes, etiquetas, cachés ni transcripciones. Se filtra US y USD. Se verifican importes en centavos, subtotal y suma con impuestos. Se excluyen duplicados exactos por ID, bytes o transcripción. No se detectan duplicados visuales aproximados.

score.py compara multiconjuntos de nombre normalizado, precio de línea y cantidad, sin depender del orden. Una factura exacta requiere además subtotal, impuesto y total correctos, sin propinas, cargos ni formato ambiguo. Se omiten campos sin referencia. Un nombre mal leído puede sumar una falta y un exceso. CER y WER incluyen separadores impresos, se normalizan espacios y mayúsculas. wrong_without_parser_flag cuenta discrepancias sin reviewRequired en el parser aislado. No mide errores financieros silenciosos de la interfaz. La memoria es el máximo observado de un renderer Linux y los tiempos corresponden al entorno de prueba.

quantity.cjs solo propone agrupar un desglose adyacente cuando cantidad por precio unitario, subtotal y total cuadran y la pareja es inequívoca. Conserva revisión obligatoria. No modifica la salida original. No usar para corregir cobros automáticamente.

align.py genera etiquetas provisionales solo en desarrollo por coincidencia única de línea completa con la transcripción y campos. Índices de línea desde cero. Las líneas sin etiqueta deben excluirse de la pérdida. Revisar las etiquetas y su compatibilidad con el extractor del Lote 1 antes de entrenar. No usar validación para ajustar pesos. La colección no aporta referencias específicas de propinas, cargos o descuentos.

## Ejecución del 17 de diciembre de 2026

De 30.000 registros train, 11.986 cumplieron US y USD. Todos pasaron las comprobaciones aritméticas y de duplicación exacta. Ningún comercio con idéntico nombre cruza las particiones. No se descargó eval.

| Prueba | Base exactas | Propuesta exactas | Pérdidas de exactitud completa |
|---|---:|---:|---:|
| Desarrollo con texto original | 4244/9542 | 8714/9542 | 0 |
| Validación con texto original | 1094/2444 | 2243/2444 | 0 |
| OCR de desarrollo del primer bloque | 47/100 | 89/100 | 0 |
| OCR de validación de los 17 bloques | 7/30 | 21/30 | 0 |

Las imágenes son subconjuntos del análisis de texto. Las 130 pasaron por el motor avanzado en cinco procesos, sin peticiones externas observadas por el navegador. Los totales, impuestos y subtotales coincidieron en las 130 antes y después. En las 30 de validación, 150 de 163 productos coincidieron en nombre, cantidad y precio con la propuesta, frente a 125 antes. En 5 de las 9 facturas inexactas no se activó reviewRequired del analizador. Esto exige comprobar las demás alertas de la interfaz antes de integrar el cambio. Los tiempos medianos fueron 10,38 s en desarrollo y 9,41 s en validación. No son mediciones de móvil.

El control sobre 60 textos reales de desarrollo ya escaneados no cambió resultados. Las 4212 verificaciones del DOM simulado corresponden a la app base. El experimento tiene pruebas propias en test.cjs. No se ha evaluado el clasificador del Lote 1 ni se ha reentrenado. El resultado observado corresponde a una propuesta de análisis de cantidades en recibos sintéticos de comercio minorista.
