const assert = require("node:assert/strict");
const fs = require("node:fs");
module.exports = async function test(page, out) {
  const dialog = page.getByRole("dialog");
  const click = (label, scope = page) =>
    scope.getByText(label, { exact: true }).first().click();
  const close = () => dialog.locator(":scope > .icon").click();
  const field = (n) => dialog.locator('[name="' + n + '"]').first();
  const save = () => click("Mentés", dialog);
  const path = (step) => out + "/" + step + page.viewportSize().width + ".png";
  const shot = async (label) => {
    await page.screenshot({ path: path(label) });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
  const today = await page.evaluate(() => {
    let d = new Date();
    return new Date(+d - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  });
  const tomorrow = new Date(+new Date(today) + 86400000)
    .toISOString()
    .slice(0, 10);
  await click("Továbbiak");
  await click("Munkahelysablonok");
  await click("Lépcsőház", dialog);
  await field("room").fill("Főbejárat");
  await click("Sablon mentése");
  await close();
  await click("Kezdőlap");
  await click("Új munkahely");
  await field("template").selectOption({ label: "Lakás" });
  assert.equal(await field("template").inputValue(), "flat");
  await field("template").selectOption({ label: "Ház" });
  assert.equal(await field("template").inputValue(), "house");
  await field("template").selectOption({ label: "Étterem" });
  assert.equal(await field("template").inputValue(), "restaurant");
  await field("template").selectOption({ label: "Praxis" });
  assert.equal(await field("template").inputValue(), "practice");
  await field("hu").fill("Napfény");
  await field("template").selectOption("stairs");
  await field("next").fill(today + "T09:00");
  for (const label of [
    "2 naponta",
    "2 naponta + P, Szo, V",
    "Péntek, szombat, vasárnap",
    "Hétvége (szombat és vasárnap)",
  ]) {
    await field("interval").selectOption({ label });
    if (label === "2 naponta + P, Szo, V") {
      assert.equal(await dialog.locator(".combined-preview span").count(), 10);
      await shot("combined");
    }
    assert.equal(
      await field("interval").locator("option:checked").innerText(),
      label,
    );
  }
  await field("interval").selectOption("14");
  await save();
  await page.locator(".today-place").first().click();
  const dl = page.waitForEvent("download");
  await page.getByText("Naptárba mentés", { exact: false }).first().click();
  assert(
    fs.readFileSync(await (await dl).path(), "utf8").includes("TRIGGER:-PT30M"),
  );
  await page.getByText(/Mit vigyek/).click();
  await field("hu").fill("Szivacs");
  await click("Hozzáadás", dialog);
  await dialog.getByText("Szivacs").waitFor();
  await close();
  await click("Főbejárat");
  await click("Helyiség másolása");
  await click("Konyha", dialog);
  await click("Kezdőlap");
  await page.locator(".grid button").filter({ hasText: "Konyha" }).click();
  await page.getByText("Főbejárat", { exact: true }).waitFor();
  await click("Kezdőlap");
  await shot("today");
  await page.locator(".bag").click();
  await dialog.locator(".bag-item").click();
  await dialog.locator("[aria-pressed=true]").waitFor();
  await close();
  await click("Naptár");
  await shot("calendar");
  await dialog.locator(".event").first().click();
  await field("at").fill(tomorrow + "T11:00");
  await field("reason").fill("Új idő");
  await save();
  await dialog.getByText(/Áthelyezett/).waitFor();
  await dialog.locator(".event").first().click();
  await field("action").selectOption("cancel");
  await field("reason").fill("Betegség");
  await save();
  await dialog.getByText(/Lemondva/).waitFor();
  await dialog.locator(".event").first().click();
  page.once("dialog", (d) => d.accept());
  await click("Eredeti időpont visszaállítása", dialog);
  await dialog.getByText(/Tervezett/).waitFor();
  await close();
  await page.locator(".today-place").click();
  await click("Munka indítása");
  await click("Főbejárat");
  for (const [name, value] of [
    ["Ablakpucolás", "periodic"],
    ["Heti munka", "week"],
    ["Csak ma", "once"],
    ["Pótlás", "once"],
  ]) {
    await page
      .getByRole("button", { name: "Hozzáadás • Feladat", exact: true })
      .click();
    await field("hu").fill(name);
    await field("frequency").selectOption(value);
    if (value === "periodic") {
      await field("lastCleaned").fill("2025-01-01");
      await shot("periodic");
    }
    await save();
  }
  await page
    .getByText(/^Ablakpucolás/)
    .first()
    .click();
  await page
    .getByText(/^Heti munka/)
    .first()
    .click();
  await page
    .getByText(/^Csak ma/)
    .first()
    .click();
  await page
    .locator(".item")
    .filter({ hasText: "Pótlás" })
    .locator(".skip")
    .click();
  await shot("tasks");
  await click("Befejezés");
  await click("Munka befejezése", dialog);
  await page.getByText(/Következő alkalomra · Pótlás/).waitFor();
  await click("Kezdőlap");
  assert.equal(await page.locator(".today-place").count(), 0);
  await page.locator(".grid button").filter({ hasText: "Napfény" }).click();
  await click("Időszakos tevékenységek");
  await dialog
    .locator("button")
    .filter({ hasText: "Ablakpucolás" })
    .getByText(/Később/)
    .waitFor();
  await shot("activities");
  await click("Szemétkihordás", dialog);
  assert.equal(await field("frequency").inputValue(), "all");
  await save();
  await page.locator(".activity-panel").getByText("Ma esedékes").waitFor();
  await click("Munka indítása");
  await page.locator(".activity-panel").getByText("Szemétkihordás").click();
  await page
    .locator(".item")
    .filter({ hasText: "Szemétkihordás" })
    .first()
    .waitFor();
  await click("Vissza");
  await click("Főbejárat");
  await page.getByText("Pótlás", { exact: false }).first().waitFor();
  assert.equal(await page.getByText("Csak ma").count(), 0);
  assert.equal(await page.getByText("Heti munka").count(), 0);
  assert.equal(
    await page.locator(".item").filter({ hasText: "Ablakpucolás" }).count(),
    0,
  );
  await click("DE");
  await click("Mehr");
  await click("Kalender");
  await shot("kalender");
  await close();
  console.log("Phase 2 OK", page.viewportSize().width);
};
