"""Score keyword-bearing product names in the reserved US validation split."""

from pathlib import Path
import sys, json, re

src, dest = map(Path, sys.argv[1:])
regex = re.compile(
    r"\b(?:tips?|gratuity|gratuities|grat|propina|fees?|service|charges?|surcharge|delivery|discounts?|promo|coupon|rebate|savings?|off|void|comp|comps|descuento|cashback)\b",
    re.I,
)
out = []
for e in json.load(open(src / "manifest.json")):
    if e["kind"] != "photo" or e["fold"] != "validation":
        continue
    d = json.load(open(src / (e["id"] + ".json")))
    if not regex.search(d["text"]):
        continue
    names = {" ".join(x["name"].upper().split()) for x in d["fields"]["lines"]}
    rows = []
    for t in d["text"].splitlines():
        if not t.strip():
            continue
        key = " ".join(re.sub(r"\s+\$[\d,.]+\s*$", "", t).upper().split())
        rows.append(
            dict(
                text=t.strip(),
                label="ITEM" if regex.search(t) and key in names else None,
            )
        )
    if any(x["label"] for x in rows):
        out.append(dict(id=e["id"], group="synthetic-validation", rows=rows))
dest.write_text(json.dumps(out))
