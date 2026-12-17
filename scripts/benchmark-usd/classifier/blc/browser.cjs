const fs = require("fs"),
  assert = require("node:assert/strict"),
  path = require("path"),
  F = require("./blc.js"),
  { chromium } = require("playwright");
const [modelFile, rowsFile] = process.argv.slice(2);
const [m, docs] = [modelFile, rowsFile].map((f) =>
  JSON.parse(fs.readFileSync(f)),
);
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  try {
    const ctx = await browser.newContext({
      offline: true,
      serviceWorkers: "block",
    });
    let requests = 0;
    ctx.on("request", () => requests++);
    const p = await ctx.newPage();
    await p.addScriptTag({ path: path.join(__dirname, "blc.js") });
    const input = docs.map((d) => ({
      rows: d.rows.map(({ label, ...r }) => r),
      height: d.height,
      width: d.width,
    }));
    const expected = input.map((r) => F.predict(m, r.rows, r.width, r.height));
    const { pred, time } = await p.evaluate(
      ({ m, input }) => {
        const run = () =>
          input.map((r) => BillocateBLC.predict(m, r.rows, r.width, r.height));
        const pred = run();
        let ms = performance.now();
        for (let j = 0; j < 10; j++) run();
        return { pred, time: (performance.now() - ms) / (10 * input.length) };
      },
      { m, input },
    );
    assert.equal(pred.length, expected.length);
    let n = 0;
    expected.forEach((xs, i) => {
      assert.equal(pred[i].length, xs.length);
      xs.forEach((v, j) => {
        n++;
        assert.equal(pred[i][j].label, v.label);
        assert(Math.abs(v.p - pred[i][j].p) < 1e-10);
      });
    });
    assert.equal(requests, 0);
    console.log(
      JSON.stringify({
        chromium: browser.version(),
        documents: docs.length,
        lines: n,
        requests,
        mean_ms: time,
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
