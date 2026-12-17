# BLC v0.2 · clasificador único de líneas

Experimento de desarrollo de Billocate sobre Beta 1.19, commit 1b820ba. No modifica la app. La inferencia emplea blc.js y un JSON de pesos privados. Con el script cargado, usar BillocateBLC.predict(model, rows, width, height) sobre todas las filas OCR del recibo en orden de lectura. Cada fila contiene text y, si están disponibles, x0, y0, x1, y1 y conf. La clase estimada no autoriza ningún cambio de importe.

## Procedencia y preparación

Se usó train de albertobarnabo/synthetic-receipts-ocr, revisión ed46e02b9b1136f6b54847c1d4bce9e94d11e55c (Apache-2.0), preparado mediante fetch.py y prepare.py de benchmark-usd con los 17 bloques. La búsqueda sobre US/USD comprueba nombres de campos y términos en transcripciones. Ningún campo específico de propinas, cargos o descuentos. Las 197 coincidencias de texto se explicaron por 192 líneas de producto y cinco cabeceras. No se trató un término aislado como evidencia de un cargo.

Se usaron 148 líneas de producto ambiguas de 143 recibos de desarrollo y 900 variantes de texto con un nuevo importe por variante. El generador toma productos y precios de la partición de desarrollo, mantiene el impuesto impreso y aplica un ajuste después del subtotal. Son ejercicios de clasificación y aritmética, no reglas tributarias. En 150 variantes se añadió una guía de propinas con tres sugerencias no cobradas. Solo se etiquetaron los ajustes y las guías. Estas entradas no pasaron por OCR. Los comercios de validación, las 100 imágenes sintéticas ya usadas y el examen ciego quedan fuera del generador.

## Ejecución

Linux, Python 3.12 y Node 24. Instalar requirements.txt en un entorno virtual. Utilizar paquetes de confianza. La carpeta de entradas contiene dev/cache y dev/silver.jsonl del paquete USD y validation.json del clasificador Lote 2. El último argumento apunta a la carpeta preparada de los 17 bloques con manifest.json. Elegir un directorio de trabajo privado y nuevo fuera de Git.

```bash
bash run.sh /ruta/lote1 /ruta/beta119 /ruta/entradas /ruta/trabajo /ruta/usd
python check.py /ruta/usd /ruta/trabajo/ambiguos.json
node validate.cjs /ruta/trabajo/ambiguos.json /ruta/trabajo/w0.5/model.json /ruta/runtime-v01
```

La salida final es w0.5/model.json. El valor 0,5 es el peso por fila añadida frente a 1 en los lotes anteriores. No publicar el directorio de trabajo. Los modelos intermedios por pliegue sirven para evaluar sin entrenar con el comercio o diseño evaluado. No participan en la inferencia. Se probaron 0,02, 0,1 y 0,5 con y sin guías de propina. La selección usó los resultados de desarrollo y es exploratoria. Las mediciones de etiquetas sintéticas alineadas excluyen texto sin coincidencia inequívoca.

Para comprobar la ejecución sin conexión, instalar Playwright y usar browser.cjs con las rutas del JSON de pesos y las filas OCR de validación. CHROMIUM permite especificar el navegador. El tiempo excluye carga de recursos y OCR.
