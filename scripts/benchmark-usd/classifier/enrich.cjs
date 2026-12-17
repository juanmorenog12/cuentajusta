// Wrap the original extractor. No receipt-specific values or merchant names.
const path = require("path"),
  fs = require("fs");
function enrich(rows, features) {
  const flags = rows.map(({ text }) => {
    const t = text
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const value = /\d[.,]\d{2}\)?-?\s*[a-z]{0,2}\s*$/.test(t);
    const f = [];
    const tags = {
      tip: /\b(?:tips?|gratuity|gratuities|grat|propina)\b/,
      fee: /\b(?:fees?|surcharge|service charge|svc chg|delivery charge|cargo|recargo|convenience charge)\b/,
      discount:
        /\b(?:discount|disc|coupon|promo|promotion|savings|descuento|cupon|comp|employee discount)\b/,
      payment:
        /\b(?:visa|mastercard|debit|cash|tender|change|amex|paid|payment|refund|balance|efectivo|pago)\b/,
      suggestion:
        /\b(?:suggested|suggestion|recommended|guide|example|would be|suggestions)\b/,
      detail: /^\d{1,2}\s*[x@×]\s*\$?\s*\d+[.,]\d{2}$/,
      negative: /(?:-\s*\$?\s*\d+[.,]\d\d|\d[.,]\d\d-|\(\$?\d+[.,]\d\d\))/,
      summary:
        /^(?:sub\s*total|total|sales tax|tax|amount due|balance due|net total)\b/,
    };
    for (const [name, re] of Object.entries(tags))
      if (re.test(t)) {
        f.push(name);
        if (value) f.push(name + "Amt");
      }
    return f;
  });
  return features.map((ff, i) => [
    ...new Set([
      ...ff,
      ...flags[i].map((f) => "role:" + f),
      ...(flags[i + 1] || [])
        .filter((f) => f === "detail")
        .map((f) => "next:" + f),
    ]),
  ]);
}
module.exports = enrich;
if (require.main === module) {
  const [lib, dir] = process.argv.slice(2),
    F = require(path.resolve(lib, "modelo/line-features.js"));
  for (const [src, dst] of [
    ["dataset", "features"],
    ["synth", "sf"],
  ]) {
    const data = JSON.parse(fs.readFileSync(path.join(dir, src + ".json")));
    const out = data.map((r) => ({
      group: r.group,
      labels: r.rows.map((x) => x.label),
      feats: enrich(r.rows, F.extract(r.rows, r.width, r.height)),
    }));
    fs.writeFileSync(
      path.join(dir, "enhanced", dst + ".json"),
      JSON.stringify(out),
    );
  }
}
