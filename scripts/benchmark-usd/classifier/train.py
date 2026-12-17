from pathlib import Path
import json, sys, numpy as np, sklearn
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import GroupKFold

assert sklearn.__version__ == "1.10.0"
root = Path(sys.argv[1])
weight = float(sys.argv[2])
dest = root / ("w" + str(weight))
dest.mkdir(exist_ok=True)
read = lambda f: json.loads((root / f).read_text())


def unpack(data):
    return [
        (dict.fromkeys(f, 1), l, r["group"], i, k)
        for i, r in enumerate(data)
        for k, (f, l) in enumerate(zip(r["feats"], r["labels"]))
        if l
    ]


real = unpack(read("features.json"))
extra = unpack(read("sf.json")) if weight else []
assert len(real) == 3483
assert not extra or all(x[2] == "synthetic-dev" for x in extra)


def train(tr):
    rows = [real[i] for i in tr] + extra
    v = DictVectorizer()
    X = v.fit_transform([r[0] for r in rows])
    m = LogisticRegression(max_iter=3000).fit(
        X,
        [r[1] for r in rows],
        sample_weight=np.r_[np.ones(len(tr)), np.full(len(extra), weight)],
    )
    assert max(m.n_iter_) < 3000
    return {
        "version": (
            "lines-0.1"
            if not weight and (root / "original.json").exists()
            else "lab-" + str(weight)
        ),
        "classes": list(m.classes_),
        "bias": [round(float(x), 4) for x in m.intercept_],
        "weights": {
            name: [round(float(x), 2) if abs(x) >= 0.1 else 0 for x in m.coef_[:, j]]
            for name, j in v.vocabulary_.items()
            if abs(m.coef_[:, j]).max() >= 0.1
        },
    }


g = np.array([r[2] for r in real])
folds = []
for tr, te in GroupKFold(5).split(real, groups=g):
    assert not set(g[tr]) & set(g[te])
    folds.append(dict(test=sorted(set(real[j][3] for j in te)), model=train(tr)))
(dest / "folds.json").write_text(json.dumps(folds))
model = train(range(len(real)))
(dest / "model.json").write_text(json.dumps(model, separators=(",", ":")))
if not weight and (root / "original.json").exists():
    print("same weights", model == read("original.json"))
print("done", weight)
