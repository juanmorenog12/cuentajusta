# Billocate Line Classifier v0.1

Un único clasificador de 11 clases. El OCR sigue siendo un componente separado. Esta versión es experimental y no se carga en la aplicación. No autoriza ni modifica importes. El código de inferencia no necesita dependencias, red ni modelos adicionales.

## Uso local

Cargar blc.js como script clásico y leer los pesos privados de blc-v0.1.json una sola vez. Cada fila corresponde a una línea del OCR en orden de lectura. Las coordenadas deben estar en el mismo sistema que el ancho y el alto. En Node se puede importar la misma API con require.

```js
const rows = [{text: '2 x $6.98', x0: 20, y0: 250, x1: 142, y1: 270, conf: 0.99}];
const predictions = BillocateBLC.predict(model, rows, 800, 1200);
```

Pasar todas las filas de un recibo juntas para conservar el contexto. Cada resultado incluye label, p y probs en el orden de model.classes. La confianza no está calibrada como probabilidad de acierto financiero.

## Reproducir

En Linux con Node 24 y Python 3.12, instalar requirements.txt en un entorno virtual. Usar el Lote 1 original, la Beta 1.19 en 1b820ba y un directorio de entradas que contenga dev/silver.jsonl y dev/cache del paquete USD y validation.json del paquete del clasificador del Lote 2. Ejecutar solo sobre copias de confianza. Mantener la salida privada, nueva y fuera del repositorio.

```bash
bash run.sh /ruta/lote1 /ruta/beta /ruta/entradas /ruta/salida
node test.cjs /ruta/salida/w1.0/model.json
```

Los archivos intermedios incluyen información privada de entrenamiento. El único archivo de pesos para inferencia es w1.0/model.json. El nombre w1.0 indica el peso relativo de entrenamiento, no la versión del producto. Los cinco ajustes de validación cruzada se descartan para inferencia. Con Playwright y Chromium disponibles se puede ejecutar browser.cjs con los argumentos de pesos y validation.json, definiendo CHROMIUM con la ruta al ejecutable.

## Diseño y evaluación

Se ajusta una regresión logística multiclase con un indicador por rasgo, sin contar repeticiones. Un rasgo de cantidad por precio unitario se escala por cinco durante el ajuste para reducir su penalización relativa. La escala queda absorbida por el coeficiente exportado. Se recortan coeficientes menores de 0,04 en valor absoluto y se redondea a dos decimales. El mismo extractor JS produce los rasgos de entrenamiento y de inferencia.

Se probaron pesos sintéticos de 0,05, 0,25 y 1, manteniendo los desgloses en 1. Se eligió 1 por omitir menos productos entre las variantes empatadas en errores binarios con importes distintos de cero. La selección usa los mismos cinco pliegues agrupados por comercio o formato que la comparación histórica. Las métricas son exploratorias. La medida fixed incluye los importes positivos o negativos que terminan en cero como 10.00. El aviso simulado exige que el analizador haya marcado producto y el clasificador prediga otra clase con confianza mínima de 0,8. No es un aviso activo en la app.

Para la comprobación adicional se usaron las imágenes 31 a 80 de la partición sintética de validación en orden del manifiesto USD completo. Se alinean coincidencias únicas de texto con classifier/heldout.py del directorio superior y prepare.py con argumentos de partición validation y tamaño 50. validate.cjs recibe estas filas, los pesos y opcionalmente el Lote 1 original para comparación. Solo se evalúan las líneas alineadas, lo que favorece las legibles. No equivale a medir la precisión de extracción de facturas.
