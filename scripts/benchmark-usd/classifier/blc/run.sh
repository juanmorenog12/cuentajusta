#!/usr/bin/env bash
set -euo pipefail
umask 077
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
L1=$(realpath "$1")
APP_REPO=$(realpath "$2")
D=$(realpath "$3")
WORK=$(realpath -m "$4")
export WORK APP_REPO
[[ "$WORK/" != "$APP_REPO/"* ]]
mkdir -m700 "$WORK"
cd "$(dirname "$0")"
cp "$L1/datos/dataset.json" "$WORK/"
ln -s "$L1/datos/ocr" "$WORK/ocr"
node "$L1/scripts/baseline.cjs"
python prepare.py "$D/dev/silver.jsonl" "$D/dev/cache" "$WORK/synth.json"
node features.cjs "$WORK"
python train.py "$WORK" 1
cp "$D/validation.json" "$WORK/"
node eval.cjs "$WORK" 1.0 > "$WORK/metrics.json"
node test.cjs "$WORK/w1.0/model.json"
