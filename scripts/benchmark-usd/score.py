import csv, json, sys, statistics, math, re
from pathlib import Path
from collections import Counter
from rapidfuzz.distance import Levenshtein
from prepare import cents


def norm(s):
    return " ".join(s.upper().split())


def compare(p, f):
    exp = [(norm(i["name"]), cents(i["total"]), i["qty"]) for i in f["lines"]]
    got = [(norm(i["name"]), i["price"], i["qty"]) for i in p["items"]]
    a = Counter(exp)
    b = Counter(got)

    def common(*cols):
        def bag(rows):
            return Counter(tuple(x[c] for c in cols) for x in rows)

        return sum((bag(exp) & bag(got)).values())

    sub = p["sub"] == cents(f["subtotal"])
    tax = p["tax"] == sum(cents(t["amount"]) for t in f["taxes"])
    total = p["total"] == cents(f["total"])
    exact = (
        a == b
        and sub
        and tax
        and total
        and not p["fees"]
        and not p["tip"]
        and not p.get("formatChoices")
    )
    return dict(
        expected=len(exp),
        predicted=len(got),
        names=common(0),
        amounts=common(1),
        named_amount=common(0, 1),
        named_qty=common(0, 2),
        items=common(0, 1, 2),
        missing_exact=sum((a - b).values()),
        extra_exact=sum((b - a).values()),
        subtotal=int(sub),
        tax=int(tax),
        total=int(total),
        exact=int(exact),
        wrong_without_parser_flag=int(not exact and not p.get("reviewRequired")),
    )


def score(data, replay, out):
    data = Path(data)
    rows = json.loads(Path(replay).read_text())
    lines = []
    totals = {}
    assert rows and len(set(x["id"] for x in rows)) == len(rows)
    for x in rows:
        ref = json.loads((data / (x["id"] + ".json")).read_text())
        a, b = norm(ref["text"]), norm(x["raw"])
        d = dict(
            id=x["id"],
            changes=x["candidate"].get("changes", 0),
            characters=len(a),
            words=len(a.split()),
            char_errors=Levenshtein.distance(a, b),
            word_errors=Levenshtein.distance(a.split(), b.split()),
        )
        for k in ["base", "candidate"]:
            result = compare(x[k], ref["fields"])
            totals.setdefault(k, Counter()).update(result)
            d.update({k + "_" + j: v for j, v in result.items()})
        lines.append(d)
    with open(out + ".csv", "w") as f:
        w = csv.DictWriter(f, fieldnames=lines[0])
        w.writeheader()
        w.writerows(lines)

    def add(k):
        return sum(r[k] for r in lines)

    def transitions(k):
        return sum(
            x[k + "_exact"]
            > x[("base" if k == "candidate" else "candidate") + "_exact"]
            for x in lines
        )

    report = dict(
        n=len(rows),
        **totals,
        changed=sum(bool(x["changes"]) for x in lines),
        details=add("changes"),
        gained=transitions("candidate"),
        lost=transitions("base")
    )
    if "seconds" in rows[0]:
        t = sorted(x["seconds"] for x in rows)
        report.update(
            advanced=sum(x["advanced"] for x in rows),
            median_s=statistics.median(t),
            p95_s=t[math.ceil(0.95 * len(t)) - 1],
            max_renderer_MiB=max(x["hwm"] for x in rows) / 1024,
            cer=add("char_errors") / add("characters"),
            wer=add("word_errors") / add("words"),
        )
    Path(out + ".json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report))


if __name__ == "__main__":
    score(*sys.argv[1:])
