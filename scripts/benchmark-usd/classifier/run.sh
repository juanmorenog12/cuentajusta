#!/usr/bin/env bash
set -euo pipefail
umask 077
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
LIB=$(realpath "$1")
export APP_REPO=$(realpath "$2")
INPUT=$(realpath "$3")
export WORK=$(realpath -m "$4")
cd "$(dirname "$0")"
mkdir -m 700 "$WORK"
mkdir "$WORK/enhanced"
cp "$LIB/datos/dataset.json" "$WORK/"
cp "$LIB/modelo/line-model.json" "$WORK/original.json"
ln -s "$LIB/datos/ocr" "$WORK/ocr"
node "$LIB/scripts/baseline.cjs"
python prepare.py "$INPUT/dev/silver.jsonl" "$INPUT/dev/cache" "$WORK/synth.json"
node "$LIB/scripts/featurize.cjs" "$WORK/dataset.json" "$WORK/features.json"
node "$LIB/scripts/featurize.cjs" "$WORK/synth.json" "$WORK/sf.json"
python "$LIB/scripts/train.py" 1 > "$WORK/repro.log"
python "$LIB/scripts/compare.py" |sed -n '1,2p' >> "$WORK/repro.log"
node enrich.cjs "$LIB" "$WORK"
for folder in "$WORK" "$WORK/enhanced";do
 for w in 0 0.25 1;do python train.py "$folder" "$w";done
done
cmp "$WORK/original.json" "$WORK/w0.0/model.json"
node eval.cjs "$WORK" "$LIB" > "$WORK/metrics.json"
node eval.cjs "$WORK" "$LIB" enhanced > "$WORK/extra.json"
node eval.cjs "$WORK" "$LIB" shadow > "$WORK/shadow.json"
cp "$INPUT/validation.json" "$WORK/"
node synthetic.cjs "$WORK" "$LIB" > "$WORK/synthetic.json"
node synthetic.cjs "$WORK" "$LIB" shadow > "$WORK/shadow-synth.json"
echo 'Done. Keep the entire work directory private.'
