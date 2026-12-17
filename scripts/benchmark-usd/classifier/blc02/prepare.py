"""Convert cached development evidence to Lote 1 rows without using synthetic validation."""

from pathlib import Path
import sys, json, math

silver, cache, out = map(Path, sys.argv[1:4])
fold = sys.argv[4] if len(sys.argv) > 4 else "dev"
assert fold in ("dev", "validation")
receipts = []
for line in silver.read_text().splitlines():
    a = json.loads(line)
    i = a["id"]
    if not i.startswith("train-") or not i[6:].isdigit():
        raise ValueError("id")
    x = json.loads((cache / (i + "-photo.jpg.json")).read_text())
    if (
        x["fold"] != fold
        or x["kind"] != "photo"
        or x["sha256"] != a["sha256"]
        or a["raw"] != x["raw"]
        or x["external"] != 0
    ):
        raise ValueError("source")
    o = x["ocr"]
    rows = []
    p = 0
    labels = dict(a["labels"])
    for line in o["text"].split("\n"):
        start = p + len(line) - len(line.lstrip())
        p += len(line) + 1
        t = line.strip()
        if not t:
            continue
        cs = [c for c in o["map"][start : start + len(t)] if c]
        row = dict(
            text=t,
            label=labels.get(len(rows)),
            conf=sum(c["conf"] for c in cs) / len(cs) if cs else None,
        )
        for k in ("x0", "x1", "y0", "y1"):
            row[k] = (min if k.endswith("0") else max)((c[k] for c in cs), default=None)
        rows.append(row)
    if "\n".join(r["text"] for r in rows) != a["raw"]:
        raise ValueError("misaligned")
    receipts.append(
        dict(
            id=i,
            group="synthetic-" + fold,
            rows=rows,
            width=o["width"],
            height=o["height"],
        )
    )
assert (
    len(receipts)
    == len(set(x["id"] for x in receipts))
    == (100 if fold == "dev" else int(sys.argv[5]) if len(sys.argv) > 5 else 30)
)
if fold == "dev":
    assert sum(bool(r["label"]) for x in receipts for r in x["rows"]) == 787
out.write_text(json.dumps(receipts))
