const { chromium } = require("playwright");
const http = require("http"),
  fs = require("fs"),
  path = require("path"),
  crypto = require("crypto");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".onnx": "application/octet-stream",
};
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  if (!(
    ["/index.html", "/sw.js", "/manifest.webmanifest"].includes(p) ||
    p.startsWith("/vendor/") ||
    p.startsWith("/icons/")
  )) {
    r.writeHead(404);
    return r.end();
  }
  const f = path.resolve(repo, "." + p);
  if (
    !f.startsWith(repo + path.sep) ||
    !fs.existsSync(f) ||
    !fs.statSync(f).isFile()
  ) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, {
    "Content-Type": MIME[path.extname(f)] || "application/octet-stream",
  });
  fs.createReadStream(f).pipe(r);
});
function descendants(pid) {
  const all = fs.readdirSync("/proc").filter((x) => /^\d+$/.test(x));
  const par = {};
  for (const p of all) {
    try {
      const st = fs.readFileSync("/proc/" + p + "/stat", "utf8");
      par[p] = st.slice(st.lastIndexOf(")") + 2).split(" ")[1];
    } catch {}
  }
  const res = [],
    q = [String(pid)];
  while (q.length) {
    const x = q.pop();
    for (const p in par)
      if (par[p] === x) {
        res.push(p);
        q.push(p);
      }
  }
  return res;
}
function rendererMem(pid) {
  let best = { hwm: 0, rss: 0 };
  for (const p of descendants(pid)) {
    try {
      const cmd = fs.readFileSync("/proc/" + p + "/cmdline", "utf8");
      if (!cmd.includes("--type=renderer")) continue;
      const st = fs.readFileSync("/proc/" + p + "/status", "utf8");
      const hwm = +/VmHWM:\s+(\d+)/.exec(st)[1],
        rss = +/VmRSS:\s+(\d+)/.exec(st)[1];
      if (hwm > best.hwm) best = { hwm, rss, pid: p };
    } catch {}
  }
  return best;
}
const [repo, inputs, out] = process.argv
  .slice(2, 5)
  .map((p) => path.resolve(p));
const [limit = "100", idx = "0", workers = "1", kind = "photo", fold = "dev"] =
  process.argv.slice(5);
fs.mkdirSync(out, { recursive: true });
(async () => {
  await new Promise((s) => srv.listen(0, "127.0.0.1", s));
  const origin = "http://127.0.0.1:" + srv.address().port;
  const list = JSON.parse(fs.readFileSync(inputs))
    .filter((e) => e.kind === kind && e.fold === fold)
    .slice(0, +limit);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  try {
    for (const [n, e] of list.entries()) {
      const dest = path.join(out, e.image + ".json");
      if (n % workers !== +idx) continue;
      if (fs.existsSync(dest)) {
        const cached = JSON.parse(fs.readFileSync(dest));
        if (
          cached.sha256 !== e.sha256 ||
          cached.fold !== fold ||
          !fs
            .readFileSync(path.join(repo, "index.html"), "utf8")
            .includes("<title>" + cached.version + "</title>")
        )
          throw Error("Mismatched cache. Use a fresh output directory.");
        continue;
      }
      const img = path.resolve(path.dirname(inputs), e.image);
      if (sha(fs.readFileSync(img)) !== e.sha256) throw Error("hash");
      const ctx = await browser.newContext({ serviceWorkers: "block" });
      let external = 0;
      await ctx.route("**/*", (r) => {
        const u = r.request().url();
        if (
          u.startsWith(origin + "/") ||
          u.startsWith("blob:") ||
          u.startsWith("data:")
        )
          r.continue();
        else {
          external++;
          r.abort();
        }
      });
      const page = await ctx.newPage();
      page.on("dialog", (d) => d.accept());
      await page.addInitScript(() => {
        const W = window.Worker;
        window.Worker = class extends W {
          constructor(...a) {
            super(...a);
            this.addEventListener("message", (e) => {
              if (e.data?.value?.map) window.evidence = e.data.value;
            });
          }
        };
      });
      await page.goto(origin + "/");
      await page.setInputFiles("#photo", img);
      const start = Date.now();
      await page.evaluate(async () => {
        await document.getElementById("scan").onclick();
      });
      const seconds = (Date.now() - start) / 1000;
      const data = await page.evaluate(() => {
        const raw = $("raw").value;
        return {
          raw,
          status: $("scanStatus").textContent,
          parsed: parseReceipt(raw),
          ocr: window.evidence,
          version: document.title,
        };
      });
      console.log(e.id, seconds, data.status.slice(0, 35), external);
      if (external) throw Error("external");
      fs.writeFileSync(
        dest + ".tmp",
        JSON.stringify({
          ...e,
          ...data,
          seconds,
          mem: rendererMem(process.pid),
          external,
        }),
      );
      fs.renameSync(dest + ".tmp", dest);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => srv.close());
