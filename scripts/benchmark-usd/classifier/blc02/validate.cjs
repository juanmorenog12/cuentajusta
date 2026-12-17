const fs = require("fs"),
  path = require("path");
const [docsPath, modelPath, legacy] = process.argv.slice(2);
const read = (f) => JSON.parse(fs.readFileSync(f));
const docs = read(docsPath);
if (
  docs.length === 0 ||
  docs.some((r) => r.group !== "synthetic-validation") ||
  new Set(docs.map((d) => d.id)).size !== docs.length
)
  throw Error("Expected unique validation receipts");
function score(F, m) {
  const byLabel = {};
  let labeled = 0,
    rows = 0,
    correct = 0;
  for (const r of docs) {
    const preds = F.predict(
      m,
      r.rows.map(({ label, ...row }) => row),
      r.width,
      r.height,
    );
    rows += preds.length;
    r.rows.forEach(({ label }, i) => {
      if (!label) return;
      labeled++;
      const c = (byLabel[label] ??= { n: 0, correct: 0 });
      c.n++;
      if (preds[i].label === label) {
        correct++;
        c.correct++;
      }
    });
  }
  return { rows, labeled, correct, byLabel };
}
const result = { blc: score(require("./blc.js"), read(modelPath)) };
if (legacy)
  result.reference = score(
    require(path.resolve(legacy, "blc.js")),
    read(path.resolve(legacy, "blc-v0.1.json")),
  );
console.log(JSON.stringify(result, null, 2));
