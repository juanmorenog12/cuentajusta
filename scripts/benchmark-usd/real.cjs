const fs = require("fs"),
  path = require("path"),
  suggest = require("./quantity.cjs");
const [root, file] = process.argv.slice(2);
const harness = fs
  .readFileSync(path.join(root, "tests/regression.cjs"), "utf8")
  .split("function suite(a,check)")[0];
const api = new Function("require", "__dirname", harness + "\nreturn api;")(
  require,
  path.resolve(root, "tests"),
);
const rows = JSON.parse(fs.readFileSync(file)).results;
if (
  rows.length !== 60 ||
  new Set(rows.map((x) => x.id)).size !== 60 ||
  rows.some((x) => !/^DEV-(00[1-9]|0[1-5]\d|060)$/.test(x.id))
)
  throw Error("Only development 001-060");
let changes = 0;
for (const row of rows) {
  const p = api.parseReceipt(row.raw);
  if (suggest(row.raw, p) !== p) changes++;
}
console.log(JSON.stringify({ cached_real_development: rows.length, changes }));
