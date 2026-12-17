"""Derive text-only training variants. Never use validation or OCR evaluation inputs."""

from pathlib import Path
from collections import Counter
import json, re, sys, random
from decimal import Decimal

data, out = map(Path, sys.argv[1:3])
rng = random.Random(20261217)
pool = json.loads((out / "pool.json").read_text())
allowed = {
    x["id"]
    for x in json.loads((data / "manifest.json").read_text())
    if x["fold"] == "dev"
}
assert all(x["id"] in allowed for x in pool)
assert len(pool) == len({x["id"] for x in pool}) == 9442
assert not {x["id"] for x in pool} & {
    r["id"] for r in json.loads((out / "synth.json").read_text())
}
names = {
    "TIP": [
        "TIP",
        "GRATUITY",
        "Card tip",
        "Automatic gratuity",
        "Propina",
        "GRAT",
        "TIP AMOUNT",
        "Auto Grat",
        "Voluntary Tip",
        "Tips",
    ],
    "FEE": [
        "Service Charge",
        "Delivery Fee",
        "Service Fee",
        "Surcharge",
        "Processing Fee",
        "Serv Chg",
        "Convenience fee",
        "Service",
        "Extra Charge",
        "Fees",
    ],
    "DISCOUNT": [
        "Discount",
        "Coupon",
        "Promo Discount",
        "Amount Off",
        "Employee Discount",
        "Comp",
        "Void",
        "Descuento",
        "Online Offer",
        "Savings",
    ],
}


def money(c):
    return f"{c//100}.{c%100:02}"


def cents(x):
    return int(Decimal(str(x)) * 100)


docs = []
counts = Counter()


def add(rows):
    docs.append(dict(group="synthetic-dev", rows=rows))
    counts.update(x["label"] for x in rows if x.get("label"))


def row(t, l=None):
    return dict(text=t, label=l)


rx = re.compile(
    r"\b(?:tips?|gratuity|gratuities|grat|propina|fees?|service|charges?|surcharge|delivery|discounts?|promo|coupon|rebate|savings?|off|void|comp|comps|descuento|cashback)\b",
    re.I,
)
for e in pool:
    d = json.loads((data / (e["id"] + ".json")).read_text())
    if not rx.search(d["text"]):
        continue
    products = {" ".join(x["name"].upper().split()) for x in d["fields"]["lines"]}
    rows = []
    for t in d["text"].splitlines():
        if not t.strip():
            continue
        key = " ".join(re.sub(r"\s+\$[\d,.]+\s*$", "", t).upper().split())
        rows.append(
            row(t.strip(), "ITEM" if rx.search(t) and key in products else None)
        )
    if any(x["label"] for x in rows):
        add(rows)
neg = len(docs)
for i, e in enumerate(pool[:900]):
    f = json.loads((data / (e["id"] + ".json")).read_text())["fields"]
    rows = [row(f["merchant"]), row(f["date"] + " " + f["time"])]
    for x in f["lines"]:
        rows.append(row(x["name"] + "   $" + money(cents(x["total"]))))
        if x["qty"] > 1:
            rows.append(row(str(x["qty"]) + " x $" + money(cents(x["unit_price"]))))
    sub = sum(cents(x["total"]) for x in f["lines"])
    assert sub == cents(f["subtotal"])
    tax = sum(cents(t["amount"]) for t in f["taxes"])
    assert sub + tax == cents(f["total"])
    lab = list(names)[i % 3]
    name = rng.choice(names[lab])
    rate = rng.choice([10, 15, 18, 20, 22] if lab == "TIP" else [3, 5, 8, 10, 15])
    value = max(1, (sub * rate + 50) // 100)
    if rng.random() < 0.35:
        name += f" {rate}%"
    if rng.random() < 0.5:
        name = name.upper()
    amount = rng.choice(["", "$"]) + money(value)
    if lab == "DISCOUNT":
        amount = rng.choice(["-" + amount, "(" + amount + ")", amount + "-"])
    line = row(name + rng.choice([" ", ":  ", "       "]) + amount, lab)
    rows.append(row("SUBTOTAL  $" + money(sub)))
    if lab == "FEE":
        rows.append(line)
    rows.append(row("TAX  $" + money(tax)))
    if lab != "FEE":
        rows.append(line)
    total = sub + tax + (-value if lab == "DISCOUNT" else value)
    assert total >= 0
    rows.extend(
        [
            row("TOTAL  $" + money(total)),
            row("CARD  $" + money(total)),
            row("Thank you"),
        ]
    )
    if lab == "TIP" and i % 6 == 0:
        rows.append(
            row(
                rng.choice(
                    [
                        "SUGGESTED GRATUITY",
                        "TIP GUIDE",
                        "Suggested tips",
                        "Gratuity options",
                    ]
                ),
                "OTHER",
            )
        )
        for pct in [15, 18, 20]:
            rows.append(
                row(
                    str(pct)
                    + rng.choice(["% tip is $", "% gratuity $", "% Tip = $", "%  $"])
                    + money((sub * pct + 50) // 100),
                    "OTHER",
                )
            )
    add(rows)
(out / "aug.json").write_text(json.dumps(docs))
(out / "training_counts.json").write_text(
    json.dumps(
        dict(
            positive_text_variants=900,
            source_receipts_with_negative_examples=neg,
            labels=counts,
        ),
        indent=2,
    )
)
print(counts)
