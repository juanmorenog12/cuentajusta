const fs = require("fs"),
  path = require("path"),
  suggest = require("./quantity.cjs");
const [root, data, scans, out, fold = "dev", kind = "photo", limit = "100"] =
  process.argv.slice(2);
const read = (p) => JSON.parse(fs.readFileSync(p));
const harness = fs
  .readFileSync(path.join(root, "tests/regression.cjs"), "utf8")
  .split("function suite(a,check)")[0];
const api = new Function("require", "__dirname", harness + "\nreturn api;")(
  require,
  path.resolve(root, "tests"),
);
const results = [];
for (const e of read(path.join(data, "manifest.json"))
  .filter((x) => x.fold === fold && x.kind === kind)
  .slice(0, +limit)) {
  const r =
    scans === "-"
      ? { raw: read(path.join(data, e.id + ".json")).text }
      : read(path.join(scans, e.image + ".json"));
  if (
    scans !== "-" &&
    (r.sha256 !== e.sha256 ||
      r.id !== e.id ||
      r.fold !== fold ||
      r.external !== 0)
  )
    throw Error("Mismatched result");
  const p = api.parseReceipt(r.raw);
  if (r.parsed && JSON.stringify(p.items) !== JSON.stringify(r.parsed.items))
    throw Error("browser mismatch " + e.id);
  results.push({
    id: e.id,
    raw: r.raw,
    seconds: r.seconds,
    hwm: r.mem?.hwm,
    advanced: r.status?.startsWith("Escaneo completado"),
    base: p,
    candidate: suggest(r.raw, p),
  });
}
fs.writeFileSync(out, JSON.stringify(results));
