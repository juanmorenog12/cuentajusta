import hashlib, json, sys, re
from decimal import Decimal
from pathlib import Path
import pyarrow.parquet as pq


def sha(b):
    return hashlib.sha256(b).hexdigest()


def cents(n):
    v = Decimal(str(n)) * 100
    if v != int(v):
        raise ValueError(n)
    return int(v)


def check(f):
    return (
        all(cents(x["total"]) == x["qty"] * cents(x["unit_price"]) for x in f["lines"])
        and sum(cents(x["total"]) for x in f["lines"]) == cents(f["subtotal"])
        and cents(f["subtotal"]) + sum(cents(t["amount"]) for t in f["taxes"])
        == cents(f["total"])
        and not f["tax_included"]
    )


def main(root, files):
    root = Path(root)
    root.mkdir(exist_ok=True, parents=True)
    seen = set()
    rows = []
    bad = []
    count = 0
    for file in files:
        if not Path(file).name.startswith("train"):
            raise ValueError("train only")
        for batch in pq.ParquetFile(file).iter_batches(
            batch_size=64,
            columns=[
                "id",
                "locale",
                "fields",
                "full_text",
                "image_photo",
                "image_clean",
            ],
        ):
            for s in batch.to_pylist():
                if s["locale"] != "US":
                    continue
                f = json.loads(s["fields"])
                i = s["id"]
                if f["currency"] != "USD" or f["locale"] != "US":
                    continue
                if not re.fullmatch("train-[0-9]+", i):
                    raise ValueError(i)
                count += 1
                photo = s["image_photo"]["bytes"]
                clean = s["image_clean"]["bytes"]
                keys = {i, sha(photo), sha(clean), sha(s["full_text"].encode())}
                if seen & keys or not check(f):
                    bad.append([i, "duplicate" if seen & keys else "arithmetic"])
                    continue
                seen.update(keys)
                group = sha(("billocate-1:" + f["merchant"]).encode())
                fold = "validation" if int(group[:8], 16) % 5 == 0 else "dev"
                for typ, b in [("photo", photo), ("clean", clean)]:
                    name = (
                        i + "-" + typ + (".png" if b.startswith(b"\x89PNG") else ".jpg")
                    )
                    (root / name).write_bytes(b)
                    rows.append(
                        dict(id=i, image=name, sha256=sha(b), fold=fold, kind=typ)
                    )
                (root / (i + ".json")).write_text(
                    json.dumps(dict(fields=f, text=s["full_text"]))
                )
    rows.sort(key=lambda r: sha(("sample1:" + r["id"]).encode()))
    (root / "manifest.json").write_text(json.dumps(rows))
    (root / "audit.json").write_text(
        json.dumps(dict(usd=count, rejected=bad, kept=len(rows) // 2))
    )
    print(count, len(rows) // 2, len(bad))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
