const assert = require("node:assert/strict");
module.exports = async function (p, out, sun, sync, data) {
  const d = p.getByRole("dialog"),
    click = (s, scope = p) =>
      scope.getByText(s, { exact: true }).first().click(),
    field = (n) => d.locator('[name="' + n + '"]'),
    w = p.viewportSize().width;
  const shot = async (label) => {
    await p.screenshot({ path: out + "/" + label + w + ".png" });
    assert(await d.evaluate((x) => x.scrollWidth <= x.clientWidth + 1), label);
  };
  await click("Új munkahely");
  await field("hu").fill("Minta C");
  await field("next").fill(sun + "T09:00");
  await field("interval").selectOption({ label: "Vasárnaponként" });
  await d.getByLabel("Tervezett idő (perc)").fill("90");
  await click("Mentés", d);
  await click("Naptár");
  await click("Hét", d);
  await d.getByRole("button", { name: "Következő hét" }).click();
  const sunday = d.locator('[data-date="' + sun + '"]');
  await sunday.locator(".event").nth(2).waitFor();
  await shot("week");
  await sunday.scrollIntoViewIfNeeded();
  await shot("sunday");
  assert((await sunday.innerText()).includes("09:00–10:30"));
  await d.locator("summary").click();
  await d.locator("input[type=number]").last().fill("15");
  await sunday.getByText("10:45–17:45").click();
  assert.equal(await field("at").inputValue(), sun + "T10:45");
  await field("at").fill(sun + "T09:30");
  await d.getByText(/Időpontütközés/).waitFor();
  await field("at").fill(sun + "T10:45");
  await click("Új munkahely erre az időpontra", d);
  assert.equal(await field("next").inputValue(), sun + "T10:45");
  await field("hu").fill("Minta D");
  await click("Mentés", d);
  await sync();
  assert.equal(Object.keys(data().places).length, 4);
  await click("Naptár");
  const key = d.locator(".calendar-key button").filter({ hasText: "Minta D" });
  await key.click();
  await d.locator(".round-card select").selectOption("1");
  await d.locator(".flex-choice input").click();
  await click("Kész", d);
  await d
    .locator(".round-line")
    .filter({ hasText: "Minta D" })
    .locator("button")
    .first()
    .click();
  assert.equal(
    await field("parent").inputValue(),
    Object.values(data().places).find((x) => x.hu === "Minta D").id,
  );
  await field("at").fill(sun + "T19:00");
  await click("Mentés", d);
  await d
    .locator(".day-summary")
    .getByText(/19:00 · Minta D/)
    .waitFor();
  await shot("legend");
  await d.locator(":scope > .icon").click();
  await click("Naptár");
  await key.click();
  await click("Időpont és ismétlődés", d);
  assert.equal(await field("hu").inputValue(), "Minta D");
  await d.locator(":scope > .icon").click();
  await click("Naptár");
  await click("Hét", d);
  await d.getByRole("button", { name: "Következő hét" }).click();
  const quick = d.locator(".week-choices button");
  const shift = (n) =>
    new Date(Date.parse(sun) - 86400000 * n).toISOString().slice(0, 10);
  await quick.first().click();
  assert.equal(await field("at").inputValue(), shift(2) + "T10:45");
  await click("Mentés", d);
  await d.locator(".week-choices button:disabled").first().waitFor();
  await quick.last().click();
  assert.equal(await field("at").inputValue(), shift(1) + "T10:45");
  await click("Mentés", d);
  await d.locator(".week-choices button:last-child:disabled").waitFor();
  await shot("flexible");
  await d.locator(":scope > .icon").click();
  await click("DE");
  await click("Kalender");
  await click("Woche", d);
  await d.getByRole("button", { name: "Folgewoche" }).click();
  await sunday.locator(".event").nth(3).waitFor();
  await click("Monat", d);
  if (!(await d.locator('[aria-label="' + sun + '"]').count()))
    await d.getByRole("button", { name: "Folgemonat" }).click();
  await d.locator('[aria-label="' + sun + '"]').click();
  await shot("month");
  console.log("Calendar OK", w);
};
