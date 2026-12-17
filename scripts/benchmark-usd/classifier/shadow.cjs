// Offline only. Never write amounts, modify an item or display a user-facing warning.
function choose(text, base, challenger) {
  if (!/^\s*(?:[2-9]|[12]\d|30)\s*[x×@]\s*\$?\s*\d+[.,]\d{2}\s*$/i.test(text))
    return base;
  if (
    challenger.label !== "ITEM_DETAIL" ||
    !Number.isFinite(challenger.p) ||
    challenger.p > 1 ||
    challenger.p < 0.8
  )
    return base;
  return challenger;
}
module.exports = choose;
