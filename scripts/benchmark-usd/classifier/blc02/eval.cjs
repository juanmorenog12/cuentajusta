const fs = require("fs"),
  path = require("path");
const [dir, ...weights] = process.argv.slice(2);
const F = require("./blc.js");
const read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + ".json")));
const data = read("dataset"),
  parser = read("baseline");
const reports = {};
for (const weight of weights) {
  const folds = read("w" + weight + "/folds");
  const evals = [];
  const seen = new Set();
  for (const { test, model } of folds) {
    for (const idx of test) {
      if (seen.has(idx)) throw Error("leak");
      seen.add(idx);
      const r = data[idx],
        b = parser[r.id].role;
      let preds = F.predict(model, r.rows, r.width, r.height);
      preds.forEach(({ label, p }, j) => {
        const { text, label: gold } = r.rows[j];
        if (!gold) return;
        const end = text.trim().match(/(\d[.,]\d{2})\)?-?\s*[A-Z]{0,2}\s*$/);
        const fixed = text.trim().match(/(\d+[.,]\d{2})\)?-?\s*[A-Z]{0,2}\s*$/);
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

  const model = read("w" + weight + "/model");
  const synth = {};
  for (const r of read("validation")) {
    if (r.group !== "synthetic-validation") throw Error("Not validation");
    const preds = F.predict(model, r.rows, r.width, r.height);
    r.rows.forEach(({ label }, i) => {
      if (!label) return;
      const c = (synth[label] ??= { n: 0, correct: 0 });
      c.n++;
      c.correct += Number(preds[i].label === label);
    });
  }
  reports[weight] = { ...stats, synth };
}
console.log(JSON.stringify(reports, null, 2));
