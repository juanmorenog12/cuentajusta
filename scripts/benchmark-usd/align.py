"""Export conservative silver labels for development only, never validation."""

import json, re, sys
from pathlib import Path
from collections import Counter, defaultdict
from prepare import cents


def norm(s):
    return " ".join(s.upper().split())


def labels(f):
    m = defaultdict(list)

    def add(text, value, label):
        m[
            norm(
                text
                + " $"
                + str(cents(value) // 100)
                + "."
                + str(cents(value) % 100).zfill(2)
            )
        ].append(label)

    for i in f["lines"]:
        add(i["name"], i["total"], "ITEM")
        if i["qty"] > 1:
            add(str(i["qty"]) + " x", i["unit_price"], "ITEM_DETAIL")
    for t in f["taxes"]:
        add(t["label"], t["amount"], "TAX")
    add("SUBTOTAL", f["subtotal"], "SUBTOTAL")
    add("TOTAL", f["total"], "TOTAL")
    return m


data, cache, out = map(Path, sys.argv[1:])
allowed = {
    x["id"]: x
    for x in json.loads((data / "manifest.json").read_text())
    if x["kind"] == "photo" and x["fold"] == "dev"
}
counts = Counter()
with out.open("x") as dest:
    for file in sorted(cache.glob("*.json")):
        x = json.loads(file.read_text())
        i = x["id"]
        if (
            i not in allowed
            or x["sha256"] != allowed[i]["sha256"]
            or x["fold"] != "dev"
        ):
            raise ValueError("development only")
        ref = json.loads((data / (i + ".json")).read_text())
        options = labels(ref["fields"])
        lines = x["raw"].splitlines()
        source = Counter(map(norm, ref["text"].splitlines()))
        target = Counter(map(norm, lines))
        tagged = []
        for n, line in enumerate(lines):
            k = norm(line)
            if source[k] == target[k] == 1 and len(options.get(k, [])) == 1:
                label = options[k][0]
                tagged.append([n, label])
                counts[label] += 1
        dest.write(
            json.dumps(
                dict(
                    id=i,
                    raw=x["raw"],
                    labels=tagged,
                    origin="synthetic-train-dev",
                    sha256=x["sha256"],
                )
            )
            + "\n"
        )
print(json.dumps(dict(counts)))
