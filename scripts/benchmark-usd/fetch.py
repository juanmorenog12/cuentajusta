"""Download only official train shards, pinned and SHA-256 checked."""

import hashlib, sys, json, subprocess, concurrent.futures
from pathlib import Path

root = Path(sys.argv[1])
root.mkdir(exist_ok=True, parents=True)
files = json.loads(Path(__file__).with_name("train.json").read_text())
rev = "ed46e02b9b1136f6b54847c1d4bce9e94d11e55c"


def get(name):
    target = root / name
    tmp = target.with_suffix(".part")
    if not target.exists():
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "--retry",
                "2",
                "--max-time",
                "300",
                f"https://huggingface.co/datasets/albertobarnabo/synthetic-receipts-ocr/resolve/{rev}/data/{name}",
                "-o",
                str(tmp),
            ],
            check=True,
        )
    with (target if target.exists() else tmp).open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != files[name]:
            raise ValueError(name)
    if not target.exists():
        tmp.replace(target)
    print(name, flush=True)


with concurrent.futures.ThreadPoolExecutor(3) as pool:
    list(pool.map(get, list(files)[: int(sys.argv[2])]))
