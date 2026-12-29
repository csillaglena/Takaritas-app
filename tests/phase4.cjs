const assert = require("node:assert/strict"),
  { execFileSync } = require("node:child_process");
module.exports = async function (p, out, sync, data) {
  const w = p.viewportSize().width,
    d = p.getByRole("dialog"),
    click = (s, scope = p) =>
      scope.getByText(s, { exact: true }).first().click(),
    close = () => d.locator(":scope > .icon").click(),
    fill = (n, s) => d.locator('[name="' + n + '"]').fill(s),
    save = () => click("Mentés", d);
  const shot = async (label) => {
    await p.screenshot({ path: out + "/" + label + w + ".png" });
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll("[role=dialog]")].every(
            (x) => x.scrollWidth <= x.clientWidth + 1,
          ),
      ),
      label,
    );
  };
  async function cleanPdf(button) {
    const [dl] = await Promise.all([p.waitForEvent("download"), click(button)]);
    const text = execFileSync("pdftotext", [await dl.path(), "-"]).toString();
    assert(
      text.includes("Minta") &&
        !/€|Titanium|6543|65[.,]43|98[.,]15|8912|89[.,]12/.test(text),
      text,
    );
  }
  await click("Minta");
  await click("Díjazás és időterv");
  await fill("rate", "65.43");
  await fill("minutes", "80");
  await fill("r", "22");
  await save();
  await click("Továbbiak");
  await click("Havi elszámolás");
  await d.getByText(/98,15/).first().waitFor();
  await d.locator(".balance-link").last().click();
  await click("Kifizetve", d);
  await fill("km", "89.12");
  await fill("travel", "40");
  await shot("job");
  await save();
  await click("Új kiadás", d);
  await fill("title", "Titanium");
  await fill("cost", "12.50");
  await save();
  await d
    .getByText(/Titanium/)
    .first()
    .click();
  await d.getByText(/Számlafotó/).click();
  await d.locator("input[type=file]").setInputFiles("docs/icon.png");
  await d.locator("img").waitFor();
  await click("Vissza", d);
  await click("Vissza", d);
  await shot("monthly");
  await close();
  await sync();
  assert(data().payments.v.paid);
  assert.equal(data().payments.v.km100, 8912);
  assert.equal(
    Object.values(data().attachments)[0].parent,
    Object.keys(data().expenses)[0],
  );
  await click("Keresés");
  const input = d.locator("[type=search]");
  await input.fill("fuggony");
  await d
    .getByText(/Függöny/)
    .first()
    .waitFor();
  await input.fill("uveg");
  await d.locator(".balance-link").click();
  await click("Német munkalap PDF");
  await cleanPdf("PDF letöltése");
  await close();
  await click("Jelenléti");
  await cleanPdf("PDF HU");
  await click("Kezdőlap");
  await click("Minta");
  await click("Helyettesítés");
  await cleanPdf("PDF letöltése");
  await close();
  await click("Továbbiak");
  await click("Beállítások");
  await click("Sötét mód");
  await click("Extra nagy betűk");
  await click("Áttekintés és elszámolás", d);
  await click("Kiadások és számlák", d);
  await shot("prefs");
  await close();
  await click("Havi elszámolás");
  await shot("night");
  assert.equal(await d.getByText(/Titanium/).count(), 0);
  await close();
  await click("Beállítások");
  await click("Áttekintés és elszámolás", d);
  await click("Kiadások és számlák", d);
  await close();
  await click("DE");
  await click("Monatsabrechnung");
  await d.getByText(/Titanium/).waitFor();
  await close();
  await click("Start");
  await shot("home");
  console.log("Balance OK", w);
};
