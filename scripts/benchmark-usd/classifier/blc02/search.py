from pathlib import Path
from collections import Counter
import re, sys, json

data, out = map(Path, sys.argv[1:3])
rx = re.compile(
    r"\b(?:tips?|gratuity|gratuities|grat|propina|fees?|service|charges?|surcharge|delivery|discounts?|promo|coupon|rebate|savings?|off|void|comp|comps|descuento|cashback)\b",
    re.I,
)
seen = {x["id"] for x in json.load(open(out / "synth.json"))}
count = Counter()
words = Counter()
candidates = Counter()
pool = []
for e in json.load(open(data / "manifest.json")):
    if e["kind"] != "photo":
        continue
    d = json.load(open(data / (e["id"] + ".json")))
    f = d["fields"]
    assert f["currency"] == "USD" and f["locale"] == "US"
    count[e["fold"]] += 1
    for k in f:
        if rx.search(k.replace("_", " ")):
            count["field:" + k] += 1
    names = {" ".join(x["name"].upper().split()) for x in f["lines"]}
    hits = False
    for l in d["text"].splitlines():
        m = rx.search(l)
        if not m:
            continue
        hits = True
        words[m[0].upper()] += 1
        key = " ".join(re.sub(r"\s+\$[\d,.]+\s*$", "", l).upper().split())
        if key in names:
            count["product_hits"] += 1
        else:
            candidates[key[:45]] += 1
    if hits:
        count["receipts_with_matches"] += 1
    if e["fold"] == "dev" and e["id"] not in seen:
        pool.append(e)
print(count, words, candidates.most_common(15))
(out / "inventory.json").write_text(
    json.dumps(
        dict(counts=count, keywords=words, other=sum(candidates.values())), indent=2
    )
)
(out / "pool.json").write_text(json.dumps(pool))
