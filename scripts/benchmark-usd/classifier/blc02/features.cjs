const fs = require("fs"),
  path = require("path"),
  F = require("./blc.js");
const root = process.argv[2];
for (const [src, dst] of [
  ["dataset", "features"],
  ["synth", "sf"],
  ["aug", "af"],
]) {
  const data = JSON.parse(fs.readFileSync(path.join(root, src + ".json")));
  const out = data.map((r) => ({
    group: r.group,
    labels: r.rows.map((x) => x.label),
    feats: F.extract(r.rows, r.width, r.height),
  }));
  fs.writeFileSync(path.join(root, dst + ".json"), JSON.stringify(out));
}
