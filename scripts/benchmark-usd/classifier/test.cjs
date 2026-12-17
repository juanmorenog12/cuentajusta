const assert = require("node:assert/strict"),
  choose = require("./shadow.cjs");
const base = { label: "ITEM", p: 0.9 },
  detail = { label: "ITEM_DETAIL", p: 0.8 };
for (const line of ["2 x $6.98", "3×2,50", "30 @ $1.00"])
  assert.equal(choose(line, base, detail), detail);
for (const line of [
  "Tea 2 x $6.98",
  "2 x $6.98 sauce",
  "1 x $6.98",
  "2 x -$6.98",
  "31 x $6.98",
  "TOTAL $6.98",
  "2 x $6.9",
])
  assert.equal(choose(line, base, detail), base);
for (const second of [
  { label: "TOTAL", p: 1 },
  { label: "ITEM_DETAIL", p: 0.79 },
  { label: "ITEM_DETAIL", p: NaN },
])
  assert.equal(choose("2 x $6.98", base, second), base);
