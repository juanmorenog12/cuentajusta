#!/usr/bin/env bash
set -euo pipefail
# Run from the tool directory. Keep all data and cache outside the repo.
repo=$(realpath "$1")
data=$(realpath "$2")
dest=$(realpath -m "$3")
count=${4:-100}
jobs=${5:-1}
kind=${6:-photo}
fold=${7:-dev}
[[ "$count" =~ ^[1-9][0-9]*$ && "$jobs" =~ ^[1-9][0-9]*$ ]]
[[ "$kind" == photo || "$kind" == clean ]]
[[ "$fold" == dev || "$fold" == validation ]]
[[ "$dest/" != "$repo/"* && "$data/" != "$repo/"* ]]
mkdir -p "$dest"
pids=()
for ((i=0;i<jobs;i++)); do
 node scan.cjs "$repo" "$data/manifest.json" "$dest/cache" "$count" "$i" "$jobs" "$kind" "$fold" &
 pids+=($!)
done
failed=0
for pid in "${pids[@]}";do wait "$pid" || failed=1;done
((failed==0))
prefix="$dest/$fold-$kind-$count"
node replay.cjs "$repo" "$data" "$dest/cache" "$prefix.raw.json" "$fold" "$kind" "$count"
python score.py "$data" "$prefix.raw.json" "$prefix"
