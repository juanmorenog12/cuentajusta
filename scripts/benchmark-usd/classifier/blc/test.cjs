const assert = require("node:assert/strict"),
  fs = require("fs"),
  F = require("./blc.js");
const m = JSON.parse(fs.readFileSync(process.argv[2]));
assert.equal(m.classes.length, 11);
assert.equal(new Set(m.classes).size, 11);
for (const vector of [m.bias, ...Object.values(m.weights)])
  assert(vector.length === 11 && vector.every(Number.isFinite));
const rows = [
  "ACME",
  "Tea $13.96",
  "2 x $6.98",
  "Subtotal $13.96",
  "Tax $0.70",
  "Total $14.66",
].map((text) => Object.freeze({ text }));
const feats = F.extract(rows);
assert(feats[2].includes("qty:unit"));
assert(!feats[1].includes("qty:unit"));
for (const v of feats) assert.equal(v.length, new Set(v).size);
assert.throws(() => F.predict({ ...m, version: "legacy" }, rows));
assert.deepEqual(F.predict(m, []), []);
const pred = F.predict(m, Object.freeze(rows));
assert.equal(pred.length, rows.length);
for (const r of pred) {
  assert(Math.abs(r.probs.reduce((a, b) => a + b) - 1) < 1e-9);
  assert.equal(r.p, Math.max(...r.probs));
  assert.equal(r.label, m.classes[r.probs.indexOf(r.p)]);
}
assert.equal(pred[2].label, "ITEM_DETAIL");
console.log("BLC checks passed");
