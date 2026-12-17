# Evaluación privada del clasificador de líneas

Experimento fuera de la aplicación. Ejecutar en Linux, Python 3.12 y Node 24 con archivos de confianza. La carpeta de trabajo contiene datos sensibles. Mantenerla fuera de Git, en privado. No publicar los paquetes de entrada, los pesos ni las predicciones.

Usar la Beta 1.19 (1b820ba), el Lote 1 original extraído y las entradas sintéticas. En la carpeta de entradas se espera dev/silver.jsonl y dev/cache del Lote 2, junto a validation.json del paquete de este experimento. El último archivo contiene filas de 30 ejemplos artificiales de validación. Se carga después del entrenamiento. El directorio de salida debe ser nuevo.

```bash
python -m pip install -r requirements.txt
node test.cjs
bash run.sh /ruta/lote1 /ruta/repo /ruta/entradas /ruta/privada/nueva
```

El proceso usa el OCR y las etiquetas del primer lote ya calculados. No requiere fotos ni genera particiones del examen. Reproduce la validación cruzada de cinco partes agrupadas y mantiene los mismos grupos reales al añadir 787 etiquetas provisionales de 100 imágenes de desarrollo. Un peso de 0 excluye lo sintético. Los pesos 0,25 y 1 escalan su contribución a la pérdida. Las métricas se obtienen con predicciones de cada pliegue sobre su parte excluida. El modelo final se entrena aparte. El control de equivalencia binaria de pesos puede ser sensible a la plataforma.

## Lectura de las salidas

- repro.log contiene la referencia de Python con coeficientes completos.
- metrics.json mide en JS los pesos recortados y redondeados por pliegue. El sufijo js mantiene el comportamiento original. El sufijo binary cuenta cada rasgo una vez, en consonancia con el entrenamiento.
- extra.json evalúa rasgos contextuales adicionales. Se trata de una alternativa independiente.
- shadow.json compara el modelo de referencia con una segunda opinión limitada a líneas aisladas de cantidad por precio unitario. Se usa el segundo modelo solo si predice ITEM_DETAIL con confianza mínima de 0,8. Este módulo no modifica el recibo.
- synthetic.json y shadow-synth.json evalúan únicamente las líneas sintéticas alineadas de manera inequívoca. No miden exactitud por factura.
- old replica la detección original de importes distintos de cero. fixed reconoce todos los dígitos enteros en lugar de mirar solo el último. amount incluye importes cero con la expresión del entrenamiento. fp cuenta filas ajenas a productos clasificadas como producto. fn cuenta productos omitidos. alerts requiere que el analizador haya marcado producto y que la clase ganadora del modelo sea otra con confianza mínima de 0,8.

Los pliegues sirvieron para comparar variantes y orientar el diseño. Sus resultados son exploratorios. Reservar el examen ciego para una evaluación independiente. El código no está integrado en la aplicación.
