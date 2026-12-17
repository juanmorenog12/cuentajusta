const assert = require("node:assert/strict"),
  suggest = require("./quantity.cjs");
const raw = "Tea $6.00\n2 x $3.00\nSubtotal $6.00\nTax $0.42\nTotal $6.42";
const p = {
  sub: 600,
  tax: 42,
  total: 642,
  tip: 0,
  fees: [],
  items: [
    { name: "Tea", qty: 1, price: 600 },
    { name: "x", qty: 2, price: 300 },
  ],
};
const result = suggest(raw, p);
assert.deepEqual(result.items, [{ name: "Tea", qty: 2, price: 600 }]);
assert.equal(result.reviewRequired, true);
assert.equal(p.items.length, 2);
for (const change of [
  { total: null },
  { sub: 900 },
  { tax: 45 },
  { tip: 200 },
  { fees: [{ value: 1 }] },
  { formatChoices: [1] },
  { items: p.items.slice(0, 1) },
  { items: p.items.concat(p.items) },
]) {
  const other = { ...p, ...change };
  assert.equal(suggest(raw, other), other);
}
for (const changed of [
  "3 x $3.00",
  "2 x $3.01",
  "2 x $3.00 extra",
  "2 x -$3.00",
  "2 x $0.00",
  "2 $3.00",
  "2 x 3",
  "\n2 x $3.00",
]) {
  assert.equal(suggest(raw.replace("2 x $3.00", changed), p), p);
}
assert.equal(suggest(raw.replace("Tea", "Fee"), p), p);
assert.equal(suggest(raw, result), result);
console.log("Quantity checks passed");
