const out = require("fs").mkdtempSync(
  require("path").join(process.cwd(), ".test-"),
);
const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict"),
  http = require("http"),
  { execFileSync } = require("child_process");
let row = { rev: 0, data: null },
  url;
const user = { id: "local", aud: "authenticated" };
let failure;
const server = http.createServer(async (req, res) => {
  const path = req.url.split("?")[0],
    send = (v) => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(v));
    };
  if (path === "/auth/v1/token" && failure) {
    res.statusCode = failure.status;
    return send(failure.body);
  }
  if (path.startsWith("/auth/"))
    return send(
      path.endsWith("/user")
        ? user
        : {
            user,
            access_token: "test",
            refresh_token: "dummy",
            expires_in: 3600,
            token_type: "bearer",
          },
    );
  if (path === "/rest/v1/cleaning") {
    if (req.headers.authorization !== "Bearer test") {
      res.statusCode = 403;
      return send({});
    }
    if (req.method === "PATCH") {
      let s = "";
      for await (const chunk of req) s += chunk;
      if (new URL(req.url, url).searchParams.get("rev") !== "eq." + row.rev)
        return send([]);
      row = JSON.parse(s);
      return send([{ rev: row.rev }]);
    }
    return send(row);
  }
  const file = path === "/" ? "index.html" : path.slice(1);
  if (!/^[a-z.0-9-]+$/.test(file) || !fs.existsSync("docs/" + file)) {
    res.statusCode = 404;
    res.end();
    return;
  }
  res.setHeader(
    "content-type",
    {
      js: "application/javascript",
      css: "text/css",
      html: "text/html",
      svg: "image/svg+xml",
      png: "image/png",
    }[file.split(".").pop()] || "application/octet-stream",
  );
  res.end(
    file === "config.js"
      ? 'window.project={url:location.origin,key:"public"}'
      : fs.readFileSync("docs/" + file),
  );
});
let browsers = [],
  p;
async function browser(width, height) {
  let b = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  browsers.push(b);
  let ctx = await b.newContext({ viewport: { width, height } });
  ctx.on("page", (page) => {
    page.setDefaultTimeout(15000);
    page.on("pageerror", (e) => console.log(e.message));
  });
  let x = await ctx.newPage();
  await x.goto(url);
  await x.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await x.screenshot({ path: out + "/login" + width + ".png" });
  await x.fill("[name=email]", "test@example.invalid");
  await x.fill("[name=password]", "dummytest");
  const login = x.getByText("Bejelentkezés", { exact: true });
  for (const [status, body, expected] of [
    [
      400,
      { error_code: "invalid_credentials", msg: "Invalid login credentials" },
      "jelszó hibás",
    ],
    [401, { message: "Invalid API key" }, "alkalmazás kulcsát"],
    [429, { msg: "Too many requests" }, "Túl sok kérés"],
  ]) {
    failure = { status, body };
    await login.click();
    await x.getByRole("alert").filter({ hasText: expected }).waitFor();
  }
  failure = null;
  await login.click();
  await x.getByText("Munkahelyek", { exact: true }).waitFor();
  return x;
}
const click = (s) => p.getByText(s, { exact: true }).first().click(),
  fill = (n, s) => p.fill("[name=" + n + "]", s),
  entry = async (s) => {
    await fill("hu", s);
    await click("Mentés");
    await p.locator("[role=dialog]").waitFor({ state: "hidden" });
  },
  synced = async () => {
    await p.waitForTimeout(600);
    await p.locator(".sync").click();
    await p.getByText("Szinkronizálva", { exact: true }).waitFor();
  };
async function run() {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = "http://127.0.0.1:" + server.address().port;
  p = await browser(390, 844);
  const place = "Őrült tűz ä ß";
  await click("Új munkahely");
  await entry(place);
  await click(place);
  await click("Helyiség · Hozzáadás");
  await entry("Fürdőszoba");
  await click("Fürdőszoba");
  await click("Feladat · Hozzáadás");
  await entry("Porszívózás");
  await click("DE");
  await p.getByText("Staubsaugen", { exact: true }).waitFor();
  await click("HU");
  await click("Vissza");
  await click("Munka indítása");
  await synced();
  let laptop = await browser(1366, 850);
  await laptop.getByText("Jelenlegi munka", { exact: true }).click();
  await laptop.getByText("Szünet", { exact: true }).waitFor();
  await p.context().setOffline(true);
  await click("Fürdőszoba");
  await click("Porszívózás");
  await click("Visszavonás");
  await click("Porszívózás");
  await click("Helyiség kész");
  await click("Szünet");
  await p.waitForTimeout(350);
  let ctx = p.context();
  await p.close();
  p = await ctx.newPage();
  await p.goto(url);
  await click("Jelenlegi munka");
  await click("Folytatás");
  await p.screenshot({ path: out + "/work.png" });
  await laptop.getByText("Jegyzet · Hozzáadás", { exact: true }).click();
  await laptop.fill("[name=hu]", "Szivacs");
  await laptop.getByText("Mentés", { exact: true }).click();
  await laptop.waitForTimeout(900);
  await ctx.setOffline(false);
  await synced();
  await p.getByText("Szivacs", { exact: true }).waitFor();
  await click("Befejezés");
  await click("Munka befejezése");
  await p.getByText("✓ Porszívózás", { exact: true }).waitFor();
  await synced();
  assert.equal(row.data.active, null);
  assert.equal(Object.values(row.data.visits)[0].breaks.length, 1);
  await click("Jelenléti");
  for (const l of ["HU", "DE"]) {
    let dl = p.waitForEvent("download");
    await click("PDF " + l);
    let f = await (await dl).path();
    assert(execFileSync("pdftotext", [f, "-"]).toString().includes(place));
  }
  await click("Továbbiak");
  let dl = p.waitForEvent("download");
  await p.locator("button.primary").click();
  let f = await (await dl).path();
  p.once("dialog", (d) => d.accept());
  await p.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: fs.readFileSync(f),
  });
  await synced();
  assert.notEqual(row.data.epoch, "first");
  await laptop.locator(".sync").click();
  await laptop.getByText("Jelenléti", { exact: true }).click();
  await laptop.getByText(place, { exact: true }).waitFor();
  await laptop.screenshot({ path: out + "/laptop.png" });
  console.log(
    "Login, HU/DE, two browsers, offline restart, timers, PDF, restore OK",
  );
}
run()
  .catch(async (e) => {
    console.error(e);
    if (p && !p.isClosed()) console.log(await p.locator("body").innerText());
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const b of browsers) await b.close();
    server.close();
  });
