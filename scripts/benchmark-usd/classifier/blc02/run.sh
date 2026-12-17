#!/usr/bin/env bash
set -euo pipefail
umask 077
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
L1=$(realpath "$1")
APP_REPO=$(realpath "$2")
D=$(realpath "$3")
WORK=$(realpath -m "$4")
HF=$(realpath "$5")
export WORK APP_REPO
[[ "$WORK/" != "$APP_REPO/"* ]]
mkdir -m700 "$WORK"
cd "$(dirname "$0")"
cp "$L1/datos/dataset.json" "$WORK/"
ln -s "$L1/datos/ocr" "$WORK/ocr"
node "$L1/scripts/baseline.cjs"
python prepare.py "$D/dev/silver.jsonl" "$D/dev/cache" "$WORK/synth.json"
python search.py "$HF" "$WORK"
python augment.py "$HF" "$WORK"
node features.cjs "$WORK"
python train.py "$WORK" 0.5
cp "$D/validation.json" "$WORK/"
node eval.cjs "$WORK" 0.5 > "$WORK/metrics.json"
node test.cjs "$WORK/w0.5/model.json"
