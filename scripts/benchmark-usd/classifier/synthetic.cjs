const fs = require("fs"),
  path = require("path");
const [dir, lib] = process.argv.slice(2);
const F = require(path.resolve(lib, "modelo/line-features.js"));
const read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + ".json")));
const shadow = process.argv[4] === "shadow";
const data = read("validation"),
  reports = {};
if (data.length !== 30 || data.some((x) => x.group !== "synthetic-validation"))
  throw Error("validation only");
for (const enhanced of [false, true])
  for (const weight of ["0.0", "0.25", "1.0"]) {
    const key = (enhanced ? "enhanced/" : "") + "w" + weight;
    if (shadow && key !== "w1.0") continue;
    const m = read(key + "/model"),
      c = {};
    for (const r of data) {
      const features = F.extract(r.rows, r.width, r.height);
      const preds = enhanced
        ? require("./enrich.cjs")(r.rows, features).map((ff) => {
            const scores = m.bias.slice();
            for (const f of ff)
              m.weights[f]?.forEach((v, i) => (scores[i] += v));
            return m.classes[scores.indexOf(Math.max(...scores))];
          })
        : F.predict(m, r.rows, r.width, r.height).map((x) => x.label);
      if (shadow) {
        const base = F.predict(read("w0.0/model"), r.rows, r.width, r.height);
        F.predict(m, r.rows, r.width, r.height).forEach((p, i) => {
          preds[i] = require("./shadow.cjs")(r.rows[i].text, base[i], p).label;
        });
      }
      r.rows.forEach(({ label }, i) => {
        if (!label) return;
        const a = (c[label] ??= { n: 0, correct: 0 });
        a.n++;
        a.correct += Number(preds[i] === label);
      });
    }
    reports[key] = c;
  }
console.log(JSON.stringify(reports, null, 2));
