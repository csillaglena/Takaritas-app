const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
module.exports = async function (p, out, sync, data) {
  const width = p.viewportSize().width,
    dialog = p.getByRole("dialog"),
    click = (s, scope = p) =>
      scope.getByText(s, { exact: true }).first().click(),
    close = () => dialog.locator(":scope > .icon").click(),
    field = (n) => dialog.locator('[name="' + n + '"]'),
    fill = (n, s) => field(n).fill(s),
    save = () => click("Mentés", dialog);
  const shot = async (label) => {
    await p.screenshot({ path: out + "/" + label + width + ".png" });
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll("[role=dialog]")].every(
            (x) => x.scrollWidth <= x.clientWidth + 1,
          ),
      ),
    );
  };
  async function pdf(label) {
    const file = out + "/" + label + width + ".pdf",
      dl = p.waitForEvent("download");
    await click("PDF letöltése", dialog);
    await (await dl).saveAs(file);
    return execFileSync("pdftotext", [file, "-"]).toString();
  }
  await click("Minta");
  await click("Adatok");
  await fill("address", "Testweg 1");
  await fill("phone", "+0000000");
  await fill("contact", "Demo");
  await fill("hu", "Vigyázz a padlóra");
  await fill("de", "Boden schonen");
  await field("c2").uncheck();
  await save();
  await p.locator('a[href="tel:+0000000"]').waitFor();
  assert(
    (await p.locator('a[href*="maps.apple"]').getAttribute("href")).includes(
      "Testweg%201",
    ),
  );
  await click("Kulcsok");
  await click("Új kulcs");
  await fill("label", "K123");
  await save();
  await dialog.getByText("K123").waitFor();
  await close();
  await click("Beszerzés");
  await click("Új tétel");
  await fill("hu", "Szivacs");
  await save();
  await dialog.getByText("Szivacs").waitFor();
  await close();
  await shot("place");
  await click("Helyettesítés");
  let text = await pdf("cover");
  assert(
    text.includes("Konyha") &&
      text.includes("Vigyázz") &&
      !text.includes("0000000") &&
      !text.includes("K123") &&
      !text.includes("Demo"),
  );
  await dialog.locator("select").selectOption("DE");
  await click("Telefon", dialog);
  await click("Schlüssel bei mir", dialog);
  text = await pdf("private");
  assert(
    text.includes("Küche") &&
      text.includes("Boden schonen") &&
      text.includes("0000000") &&
      text.includes("K123"),
  );
  await close();
  await click("Konyha");
  await click("Fotók · 0");
  await p.context().setOffline(true);
  await dialog.locator("input[type=file]").setInputFiles("docs/icon.png");
  await dialog.locator("img").waitFor();
  await close();
  await p.context().setOffline(false);
  await sync();
  assert(
    Object.values(data().attachments)[0].src.startsWith(
      "data:image/jpeg;base64,",
    ),
  );
  await click("Továbbiak");
  await p.getByText(/Bevásárlólista · 1/).click();
  await click("Megvettem");
  await dialog.getByText("Nincs vásárolnivaló.").waitFor();
  await close();
  await click("Mázli");
  await click("Német mondatok");
  await p.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await click("Másolás", dialog);
  await dialog.getByText("Másolva").waitFor();
  assert.equal(
    await p.evaluate(() => navigator.clipboard.readText()),
    "Ich komme 10 Minuten später.",
  );
  await close();
  await click("Német üzenet fordítása");
  await dialog.locator("textarea").first().fill("Ich komme 10 Minuten später.");
  await click("Fordítás magyarra", dialog);
  assert.equal(
    await dialog.locator("textarea").last().inputValue(),
    "10 percet késem.",
  );
  await p.route("https://api.mymemory.translated.net/**", (route) =>
    route.fulfill({
      json: {
        responseStatus: 200,
        responseData: { translatedText: "Kérlek, töröld le a polcot." },
      },
    }),
  );
  await dialog.locator("textarea").first().fill("Bitte das Regal abwischen.");
  p.once("dialog", (d) => d.accept());
  await click("Fordítás magyarra", dialog);
  await dialog.locator("select").last().selectOption("r");
  await shot("translate");
  await click("Teendő létrehozása", dialog);
  await click("Kezdőlap");
  await click("Minta");
  await click("Munka indítása");
  await click("Konyha");
  await p
    .getByText(/Kérlek, töröld/)
    .first()
    .waitFor();
  await click("Porszívózás");
  await click("Befejezés");
  assert.equal(await dialog.locator("input[type=checkbox]").count(), 3);
  await click("Ajtó", dialog);
  await shot("close");
  await click("Munka befejezése", dialog);
  await click("Német munkalap PDF");
  text = await pdf("report");
  assert(
    text.includes("Staubsaugen") &&
      !text.includes("wischen") &&
      !text.includes("0000000") &&
      !text.includes("K123") &&
      !text.includes("Boden schonen"),
  );
  await click("Staubsaugen", dialog);
  await click("Arbeitszeit", dialog);
  assert(!/Arbeitszeit|Staubsaugen/.test(await pdf("short")));
  await close();
  await sync();
  assert(Object.values(data().visits)[0].checked[3]);
  console.log("Office OK", width);
};
