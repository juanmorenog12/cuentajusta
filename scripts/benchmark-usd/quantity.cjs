// Offline experiment only. No ground truth or receipt-specific vocabulary.
module.exports = function suggest(raw, p) {
  const same = () => p;
  if (
    p.formatChoices ||
    p.fees.length ||
    p.tip ||
    !Number.isSafeInteger(p.sub) ||
    p.sub <= 0 ||
    !Number.isSafeInteger(p.total) ||
    p.sub + p.tax !== p.total
  )
    return same();
  const rows = raw.split(/\r?\n/).map((s) => s.trim());
  const items = p.items.map((x) => ({ ...x }));
  const norm = (s) => s.replace(/\s+/g, " ").trim().toUpperCase();
  let changes = 0;
  for (let j = 1; j < rows.length; j++) {
    const d = /^([2-9]|[12]\d|30)\s*[x×]\s*\$?(\d{1,5})\.(\d{2})$/i.exec(
      rows[j],
    );
    if (!d) continue;
    const a = /^(.+?)\s+\$?(\d{1,5})\.(\d{2})$/.exec(rows[j - 1]);
    if (!a) return same();
    const q = +d[1],
      unit = 100 * d[2] + Number(d[3]),
      price = 100 * a[2] + Number(a[3]);
    if (!unit || q * unit !== price) return same();
    const matches = items
      .map((x, i) => [x, i])
      .filter(
        ([x, i]) =>
          i > 0 &&
          /^[x×]$/i.test(x.name) &&
          x.price === unit &&
          x.qty === q &&
          items[i - 1].price === price &&
          items[i - 1].qty === 1 &&
          norm(items[i - 1].name) === norm(a[1]),
      );
    if (matches.length !== 1) return same();
    const k = matches[0][1];
    items[k - 1].qty = q;
    items.splice(k, 1);
    changes++;
  }
  if (!changes || items.reduce((n, x) => n + x.price, 0) !== p.sub)
    return same();
  return { ...p, items, changes, reviewRequired: true };
};
