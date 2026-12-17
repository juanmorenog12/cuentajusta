const fs = require("fs"),
  path = require("path");
const [dir, lib] = process.argv.slice(2);
const F = require(path.resolve(lib, "modelo/line-features.js"));
const read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + ".json")));
const data = read("dataset"),
  parser = read("baseline");
const reports = {};
const shadow = process.argv[4] === "shadow";
const enhanced = process.argv[4] === "enhanced";
for (const weight of shadow ? ["1.0"] : ["0.0", "0.25", "1.0"]) {
  const folds = read((enhanced ? "enhanced/" : "") + "w" + weight + "/folds");
  for (const binary of shadow ? [false] : enhanced ? [true] : [false, true]) {
    const evals = [];
    const seen = new Set();
    for (const { test, model } of folds) {
      for (const idx of test) {
        if (seen.has(idx)) throw Error("leak");
        seen.add(idx);
        const r = data[idx],
          b = parser[r.id].role;
        let preds = F.predict(model, r.rows, r.width, r.height);
        if (binary) {
          const orig = F.extract(r.rows, r.width, r.height);
          preds = (enhanced ? require("./enrich.cjs")(r.rows, orig) : orig).map(
            (features) => {
              const s = model.bias.slice();
              for (const f of new Set(features)) {
                const weights = model.weights[f];
                if (weights) weights.forEach((v, i) => (s[i] += v));
              }
              const max = Math.max(...s);
              return {
                label: model.classes[s.indexOf(max)],
                p: 1 / s.reduce((a, v) => a + Math.exp(v - max), 0),
              };
            },
          );
        }
        if (shadow) {
          const ref = read("w0.0/folds").find((f) => f.test.includes(idx));
          if (!ref || JSON.stringify(ref.test) !== JSON.stringify(test))
            throw Error("fold mismatch");
          const base = F.predict(ref.model, r.rows, r.width, r.height);
          preds = preds.map((p, j) =>
            require("./shadow.cjs")(r.rows[j].text, base[j], p),
          );
        }
        preds.forEach(({ label, p }, j) => {
          const { text, label: gold } = r.rows[j];
          if (!gold) return;
          const end = text.trim().match(/(\d[.,]\d{2})\)?-?\s*[A-Z]{0,2}\s*$/);
          const fixed = text
            .trim()
            .match(/(\d+[.,]\d{2})\)?-?\s*[A-Z]{0,2}\s*$/);
          const nonzero = (m) => Boolean(m && /[1-9]/.test(m[1]));
          evals.push({
            gold,
            label,
            p,
            base: b[j] === "ITEM",
            old: nonzero(end),
            fixed: nonzero(fixed),
            amount: /\d[.,]\d{2}\s*[A-Z]{0,2}\s*$/.test(text.trim()),
          });
        });
      }
    }
    if (evals.length !== 3483 || seen.size !== 172) throw Error("incomplete");
    const stats = {};
    for (const slice of ["old", "fixed", "amount"]) {
      const rows = evals.filter((x) => x[slice]),
        alerts = rows.filter((x) => x.base && x.label !== "ITEM" && x.p >= 0.8);
      stats[slice] = {
        n: rows.length,
        fp: rows.filter((x) => x.label === "ITEM" && x.gold !== "ITEM").length,
        fn: rows.filter((x) => x.label !== "ITEM" && x.gold === "ITEM").length,
        parserFP: rows.filter((x) => x.base && x.gold !== "ITEM").length,
        parserFN: rows.filter((x) => !x.base && x.gold === "ITEM").length,
        alerts: alerts.length,
        falseAlerts: alerts.filter((x) => x.gold === "ITEM").length,
      };
    }
    stats.correct = evals.filter((x) => x.gold === x.label).length;
    for (const c of ["TIP", "FEE", "DISCOUNT", "ITEM_DETAIL"]) {
      stats[c] = {
        correct: evals.filter((x) => x.gold === c && x.label === c).length,
        actual: evals.filter((x) => x.gold === c).length,
        predicted: evals.filter((x) => x.label === c).length,
      };
    }
    reports[weight + (binary ? "-binary" : "-js")] = stats;
  }
}
console.log(JSON.stringify(reports, null, 2));
