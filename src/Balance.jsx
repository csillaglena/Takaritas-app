import React, { useState } from "react";
import {
  Wallet,
  Search,
  Settings,
  ChevronRight,
  ChevronLeft,
  ChartColumn,
  Camera,
  Plus,
} from "lucide-react";
import { id, list, duration, net, stamp, sum, equal } from "./model.mjs";
import { shiftMonth } from "./planning.mjs";
import {
  plan,
  stats,
  amount,
  rateFor,
  monthly,
  rememberTerms,
  search,
  cost,
} from "./accounts.mjs";

const features = [
  [
    ["today", "Ma sáv", "Heute"],
    ["pack", "Pakolólista", "Packliste"],
    ["repeat", "Ismétlődés", "Wiederholung"],
    ["move", "Áthelyezés és lemondás", "Verschieben und Absagen"],
    ["calendar", "Havi naptár", "Monatskalender"],
    ["ics", "Naptárba mentés", "Kalenderexport"],
    [
      "frequency",
      "Heti és havi feladatok",
      "Wöchentliche und monatliche Aufgaben",
    ],
    ["once", "Egyszeri feladatok", "Einmalige Aufgaben"],
    ["skip", "Kimaradt jelölés", "Auslassen"],
    ["templates", "Sablonok", "Vorlagen"],
    ["copy", "Helyiség másolása", "Raum kopieren"],
  ],
  [
    ["info", "Cím és kapcsolattartó", "Adresse und Kontakt"],
    ["notice", "Állandó tudnivalók", "Hinweise"],
    ["closing", "Zárási lista", "Abschlusskontrolle"],
    ["keys", "Kulcsok", "Schlüssel"],
    ["stock", "Bevásárlólista", "Einkaufsliste"],
    ["photos", "Fotók", "Fotos"],
    ["voice", "Diktálás", "Diktieren"],
    ["translate", "Üzenetfordító", "Nachrichten übersetzen"],
    ["speak", "Felolvasás", "Vorlesen"],
    ["phrases", "Német mondatok", "Deutsche Sätze"],
    ["report", "Német munkalap", "Arbeitsbericht"],
    ["cover", "Helyettesítő lap", "Vertretungsplan"],
  ],
  [
    ["stats", "Időterv és átlagok", "Zeitplanung und Mittelwerte"],
    ["rates", "Díjak és várható bevétel", "Preise und Prognose"],
    ["paid", "Kifizetések", "Zahlungen"],
    ["travel", "Kilométer és útidő", "Fahrtstrecke und -zeit"],
    ["expenses", "Kiadások és számlák", "Ausgaben und Belege"],
    ["search", "Keresés", "Suche"],
  ],
];
const money = (t, n) =>
  n == null
    ? "—"
    : new Intl.NumberFormat(t("hu-HU", "de-AT"), {
        style: "currency",
        currency: "EUR",
      }).format(n / 100);
const time = (n) => (n == null ? "—" : duration(n, true));
const showDate = (v, t) =>
  new Date(v.start).toLocaleDateString(t("hu-HU", "de-AT")) +
  " · " +
  stamp(v.start).slice(11);
const read = (e) => Object.fromEntries(new FormData(e.currentTarget));
const cents = (s) => (s ? Math.round(Number(s) * 100) : null);
const totals = (on) => ["rates", "paid", "travel", "expenses"].some(on);
function Button({ children, action, Icon = ChevronRight }) {
  return (
    <button type="button" className="full row balance-link" onClick={action}>
      <span>{children}</span>
      <Icon />
    </button>
  );
}
export function Links({ ctx: { t, on, open }, p, v }) {
  const show = (page) => () =>
    open({ kind: "balance", page, pid: p?.id, vid: v?.id });
  if (p)
    return (
      (on("rates") || on("stats")) && (
        <button className="full soft" onClick={show("plan")}>
          <ChartColumn />
          {on("rates") && on("stats")
            ? t("Díjazás és időterv", "Preis und Zeitplan")
            : on("rates")
              ? t("Díjazás", "Preis")
              : t("Időterv és átlagok", "Zeitplanung und Mittelwerte")}
        </button>
      )
    );
  if (v)
    return (
      (on("travel") || on("paid") || on("rates") || on("stats")) && (
        <button className="full soft" onClick={show("job")}>
          <Wallet />
          {t("Munka részletei", "Arbeitsdetails")}
        </button>
      )
    );
  return (
    <section className="tool-list">
      {totals(on) && (
        <Button Icon={Wallet} action={show("month")}>
          {t("Havi elszámolás", "Monatsabrechnung")}
        </Button>
      )}
      {on("search") && (
        <Button Icon={Search} action={show("search")}>
          {t("Keresés", "Suche")}
        </Button>
      )}
      <Button Icon={Settings} action={show("settings")}>
        {t("Beállítások", "Einstellungen")}
      </Button>
    </section>
  );
}
function SettingsPanel({ ctx: { d, t, edit, on } }) {
  const toggle = (key, title, view = false) => {
    const k = (view ? "view-" : "feature-") + key,
      checked = view ? !!d.settings[k]?.value : on(key);
    return (
      <label className="row switcher" key={key}>
        {title}
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={() =>
            edit((x) => {
              x.settings[k] = view ? { value: !checked } : { off: checked };
            })
          }
        />
      </label>
    );
  };
  return (
    <>
      <h2>{t("Beállítások", "Einstellungen")}</h2>
      {toggle("dark", t("Sötét mód", "Dunkelmodus"), true)}
      {toggle("large", t("Extra nagy betűk", "Sehr große Schrift"), true)}
      <p>
        {t(
          "A kikapcsolt funkciók adatai megmaradnak. A már beállított időpontok és díjak továbbra is érvényesek.",
          "Ausgeblendete Daten bleiben erhalten. Bestehende Termine und Preise gelten weiter.",
        )}
      </p>
      {features.map((group, i) => (
        <details key={i}>
          <summary>
            {
              [
                t("Tervezés", "Planung"),
                t("Munkahely és üzenetek", "Arbeitsort und Nachrichten"),
                t("Áttekintés és elszámolás", "Übersicht und Abrechnung"),
              ][i]
            }
          </summary>
          {group.map(([k, h, g]) => toggle(k, t(h, g)))}
        </details>
      ))}
    </>
  );
}
function NumberBox({ title, k, value, decimal, required = false }) {
  return (
    <label>
      {title}
      <input
        type="number"
        inputMode={decimal ? "decimal" : "numeric"}
        min={required ? "0.01" : "0"}
        max={decimal ? 999999 : 100000}
        step={decimal ? "0.01" : "1"}
        name={k}
        required={required}
        defaultValue={value ?? ""}
      />
    </label>
  );
}
function saveRecord(x, k, key, old, value) {
  if (!equal(x[k][key], old))
    x.conflicts[id()] = { k, key, value, time: Date.now() };
  else x[k][key] = value;
}
function Plan({ ctx: { d, t, edit, on, name, close }, pid }) {
  const [old] = useState(d.settings["plan-" + pid]),
    p = old || {},
    s = stats(d, pid);
  function save(e) {
    e.preventDefault();
    const f = read(e),
      value = { ...p, id: "plan-" + pid };
    if (on("rates"))
      Object.assign(value, { rate: cents(f.rate), fixed: f.mode === "fixed" });
    if (on("stats") || on("rates")) value.minutes = Number(f.minutes) || null;
    if (on("stats"))
      value.rooms = Object.fromEntries(
        s.rooms.map(({ room }) => [room.id, Number(f[room.id]) || null]),
      );
    if (
      ((p.rate != null && value.rate == null) ||
        (p.minutes && !value.minutes) ||
        Object.keys(p.rooms || {}).some(
          (k) => p.rooms[k] && !value.rooms[k],
        )) &&
      !confirm(t("Törlöd a kiürített mezők adatait?", "Leere Felder löschen?"))
    )
      return;
    edit((x) => {
      for (const v of list(x.visits, pid)) rememberTerms(x, v);
      saveRecord(x, "settings", value.id, old, value);
      for (const v of list(x.visits, pid)) rememberTerms(x, v);
    });
    close();
  }
  return (
    <form onSubmit={save}>
      <h2>{d.places[pid]?.hu}</h2>
      {on("rates") && (
        <>
          <label>
            {t("Díjazás", "Abrechnung")}
            <select name="mode" defaultValue={p.fixed ? "fixed" : "hour"}>
              <option value="hour">{t("Órabér", "Stundenlohn")}</option>
              <option value="fixed">
                {t("Fix ár alkalmanként", "Pauschale pro Besuch")}
              </option>
            </select>
          </label>
          <NumberBox
            decimal
            title={t("Díj (€)", "Preis (€)")}
            k="rate"
            value={p.rate == null ? "" : p.rate / 100}
          />
          <small>
            {t(
              "A már rögzített munkadíjak változatlanok maradnak. A díj nélküli munkák az első beállított díjat kapják.",
              "Bisher erfasste Preise bleiben erhalten. Arbeiten ohne Preis erhalten den ersten eingetragenen Preis.",
            )}
          </small>
        </>
      )}
      <NumberBox
        title={t("Tervezett idő (perc)", "Geplante Zeit (Min.)")}
        k="minutes"
        value={p.minutes || ""}
      />
      {on("stats") && (
        <>
          <p>
            {t("Átlagos munkaidő", "Mittlere Arbeitszeit")} · {time(s.average)}{" "}
            ({s.count})
          </p>
          {s.rooms.map(({ room, average, count }) => (
            <div key={room.id} className="office-record">
              <b>{name(room)}</b>
              <div>
                {t("Átlag", "Mittel")} · {time(average)} ({count})
              </div>
              <NumberBox
                k={room.id}
                title={t("Terv (perc)", "Plan (Min.)")}
                value={p.rooms?.[room.id] || ""}
              />
            </div>
          ))}
        </>
      )}
      <button className="primary full">{t("Mentés", "Speichern")}</button>
    </form>
  );
}
function Job({ ctx: { t, d, edit, on, name }, v, back }) {
  const [old] = useState(d.payments[v.id]),
    pay = old || {},
    terms = rateFor(d, v);
  const compare = (title, min, ms) => (
    <div className="office-record">
      <b>{title}</b>
      <div>
        {min ? duration(min * 60000, true) : "—"} / {time(ms)}
      </div>
    </div>
  );
  function save(e) {
    e.preventDefault();
    const f = read(e),
      value = { ...pay, id: v.id };
    if (on("travel"))
      Object.assign(value, {
        km100: cents(f.km),
        travel: f.travel ? Number(f.travel) : null,
      });
    if (on("rates") || on("paid")) value.override = cents(f.override);
    if (on("paid")) value.paid = !!f.paid;
    if (
      ["override", "km100", "travel"].some(
        (k) => pay[k] != null && value[k] == null,
      ) &&
      !confirm(t("Törlöd a kiürített mezők adatait?", "Leere Felder löschen?"))
    )
      return;
    edit((x) => {
      saveRecord(x, "payments", v.id, old, value);
      rememberTerms(x, v);
    });
    back();
  }
  return (
    <form onSubmit={save}>
      <h2>{v.place}</h2>
      <p>
        {showDate(v, t)} · {time(net(v))}
      </p>
      {(on("rates") || on("paid")) && (
        <>
          <div className="metric">
            {t("Számított díj", "Berechneter Betrag")}{" "}
            <b>{money(t, cost(terms, net(v)))}</b>
          </div>
          <NumberBox
            title={t(
              "Egyedi összeg (€) · opcionális",
              "Individueller Betrag (€) · optional",
            )}
            k="override"
            decimal
            value={pay.override == null ? "" : pay.override / 100}
          />
        </>
      )}
      {on("paid") && (
        <label className="office-check">
          <input type="checkbox" name="paid" defaultChecked={pay.paid} />
          {t("Kifizetve", "Bezahlt")}
        </label>
      )}
      {on("travel") && (
        <>
          <NumberBox
            title={t("Megtett út (km)", "Strecke (km)")}
            k="km"
            decimal
            value={pay.km100 == null ? "" : pay.km100 / 100}
          />
          <NumberBox
            title={t("Útidő (perc)", "Fahrtzeit (Min.)")}
            k="travel"
            value={pay.travel}
          />
        </>
      )}
      {(on("travel") || on("rates") || on("paid")) && (
        <button className="primary full">{t("Mentés", "Speichern")}</button>
      )}
      {on("stats") && (
        <>
          <h3>{t("Terv / tényleges idő", "Plan / Ist-Zeit")}</h3>
          {compare(v.place, terms.minutes, net(v))}
          {v.rooms.map((r) => (
            <React.Fragment key={r.id}>
              {compare(
                name(r),
                terms.rooms?.[r.id],
                r.spans.length ? sum(r.spans, v.end) : null,
              )}
            </React.Fragment>
          ))}
        </>
      )}
    </form>
  );
}
function Expense({ ctx: { t, edit, d }, item, back, photos }) {
  const key = item.id;
  function save(e) {
    e.preventDefault();
    const f = read(e);
    if (!f.title) return;
    const value = {
      id: key,
      title: f.title,
      date: f.date,
      cents: cents(f.cost),
    };
    edit((x) => {
      saveRecord(x, "expenses", key, item.title ? item : undefined, value);
    });
    back(f.date.slice(0, 7));
  }
  return (
    <form onSubmit={save}>
      <h2>{t("Kiadás", "Ausgabe")}</h2>
      <label>
        {t("Megnevezés", "Bezeichnung")}
        <input
          name="title"
          required
          maxLength="160"
          defaultValue={item.title}
        />
      </label>
      <label>
        {t("Dátum", "Datum")}
        <input name="date" type="date" required defaultValue={item.date} />
      </label>
      <NumberBox
        decimal
        required
        title={t("Összeg (€)", "Betrag (€)")}
        k="cost"
        value={item.cents / 100 || ""}
      />
      <button className="primary full">{t("Mentés", "Speichern")}</button>
      {item.title ? (
        <>
          <button
            className="soft full"
            type="button"
            onClick={() => photos(key)}
          >
            <Camera />
            {t("Számlafotó", "Belegfoto")} ({list(d.attachments, key).length})
          </button>
          <button
            type="button"
            className="danger full"
            onClick={() => {
              if (
                confirm(
                  t(
                    "Törlöd a kiadást a fotóival együtt?",
                    "Ausgabe samt Fotos löschen?",
                  ),
                )
              ) {
                edit((x) => {
                  delete x.expenses[key];
                  for (const a of list(x.attachments, key))
                    delete x.attachments[a.id];
                });
                back();
              }
            }}
          >
            {t("Törlés", "Löschen")}
          </button>
        </>
      ) : (
        <small>
          {t(
            "Mentés után nyisd meg a tételt a számlafotóhoz.",
            "Nach dem Speichern die Ausgabe für das Belegfoto öffnen.",
          )}
        </small>
      )}
    </form>
  );
}
function SearchPanel({ ctx: { d, t, go, close, name, open } }) {
  const [q, set] = useState(""),
    results = search(d, q);
  return (
    <>
      <h2>{t("Keresés", "Suche")}</h2>
      <input
        autoFocus
        type="search"
        placeholder={t(
          "Jegyzet, hely, feladat, dátum…",
          "Notiz, Ort, Aufgabe, Datum…",
        )}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {q && (
        <p>
          {results.length} {t("találat", "Treffer")}
        </p>
      )}
      {results.map((r) => (
        <Button
          key={r.id}
          action={() => {
            if (r.start != null) {
              close();
              go({ tab: 2, vid: r.id });
            } else open({ kind: "entry", k: "notes", r, parent: r.parent });
          }}
        >
          {r.place || d.places[r.parent]?.hu}
          <small>
            {r.start != null ? showDate(r, t) : t("Jegyzet", "Notiz")} ·{" "}
            {name(r)}
          </small>
        </Button>
      ))}
    </>
  );
}
export function Balance({ ctx, modal, Gallery }) {
  const { t, d, on, today, close } = ctx;
  const [month, pick] = useState(today.slice(0, 7)),
    [job, show] = useState(modal.vid),
    [expense, set] = useState(),
    [photos, view] = useState(),
    [unpaid, filter] = useState(false);
  const back = () => (modal.vid ? close() : show(null));
  const ret = (fn) => (
    <button type="button" onClick={fn}>
      <ChevronLeft />
      {t("Vissza", "Zurück")}
    </button>
  );
  if (modal.page === "search") return <SearchPanel ctx={ctx} />;
  if (modal.page === "settings") return <SettingsPanel ctx={ctx} />;
  if (modal.page === "plan") return <Plan ctx={ctx} pid={modal.pid} />;
  if (job && d.visits[job])
    return (
      <>
        {!modal.vid && ret(back)}
        <Job ctx={ctx} v={d.visits[job]} back={back} />
      </>
    );
  if (photos)
    return (
      <>
        {ret(() => view(null))}
        <Gallery ctx={ctx} parent={photos} />
      </>
    );
  if (expense)
    return (
      <>
        {ret(() => set(null))}
        <Expense
          ctx={ctx}
          item={expense}
          back={(m) => {
            if (m) pick(m);
            set(null);
          }}
          photos={view}
        />
      </>
    );
  const m = monthly(d, month, today),
    metric = (label, value) => (
      <div className="metric">
        <span>{label}</span>
        <b>{value}</b>
      </div>
    ),
    eur = (n) => money(t, n);
  const shift = (n) => pick(shiftMonth(month + "-01", n).slice(0, 7));
  const openJobs = list(d.visits)
    .filter((v) => !d.payments[v.id]?.paid && amount(d, v) !== 0)
    .sort((a, b) => a.start - b.start);
  return (
    <div className="balance">
      <h2>{t("Havi elszámolás", "Monatsabrechnung")}</h2>
      {!unpaid && (
        <>
          <div className="row">
            <button
              aria-label={t("Előző hónap", "Vormonat")}
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </button>
            <input
              aria-label={t("Hónap", "Monat")}
              type="month"
              value={month}
              onChange={(e) => {
                if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value))
                  pick(e.target.value);
              }}
            />
            <button
              aria-label={t("Következő hónap", "Folgemonat")}
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </button>
          </div>
          {on("rates") && (
            <>
              <div className="forecast">
                {t("Várható bevétel", "Erwartete Einnahmen")}
                <strong>{eur(m.paid + m.open + m.future)}</strong>
                <small>
                  {t("Elvégzett", "Erledigt")} · {eur(m.paid + m.open)}
                  <br />
                  {t("Hátralévő és folyamatban", "Geplant und laufend")} (
                  {m.planned}) · {eur(m.future)}
                </small>
              </div>
              {m.missing > 0 && (
                <p className="warn">
                  {t(
                    "Hiányzó díj vagy időterv miatt kimaradt",
                    "Fehlender Preis oder Zeitplan",
                  )}{" "}
                  · {m.missing}
                </p>
              )}
            </>
          )}
          {on("paid") && (
            <>
              {metric(t("Kifizetve", "Bezahlt"), eur(m.paid))}
              {metric(t("Még nyitott", "Noch offen"), eur(m.open))}
            </>
          )}
          {on("travel") &&
            metric(
              t("Utazás", "Fahrten"),
              (m.km100 / 100).toLocaleString(t("hu-HU", "de-AT")) +
                " km · " +
                duration(m.travel * 60000),
            )}
          {on("expenses") && (
            <>
              {metric(t("Kiadások", "Ausgaben"), eur(m.spent))}
              {m.expenses.map((a) => (
                <Button key={a.id} action={() => set(a)}>
                  {a.title} · {eur(a.cents)}
                  <small>
                    {a.date}{" "}
                    {list(d.attachments, a.id).length
                      ? " · " + t("Fotó", "Foto")
                      : ""}
                  </small>
                </Button>
              ))}
              <button
                className="soft full"
                onClick={() =>
                  set({
                    id: id(),
                    date: today.startsWith(month) ? today : month + "-01",
                  })
                }
              >
                <Plus />
                {t("Új kiadás", "Neue Ausgabe")}
              </button>
            </>
          )}
        </>
      )}
      {on("paid") && (
        <button className="soft full" onClick={() => filter(!unpaid)}>
          {unpaid
            ? t("Vissza a hónaphoz", "Zurück zum Monat")
            : t(
                "Nyitott munkák · minden hónap",
                "Offene Arbeiten · alle Monate",
              ) +
              " (" +
              openJobs.length +
              ")"}
        </button>
      )}
      {unpaid &&
        metric(
          t("Összes nyitott", "Insgesamt offen"),
          eur(openJobs.reduce((n, v) => n + (amount(d, v) || 0), 0)),
        )}
      {(on("paid") || on("rates") || on("travel")) && (
        <>
          <h3>
            {unpaid
              ? t("Nyitott munkák", "Offene Arbeiten")
              : t("Elvégzett munkák", "Erledigte Arbeiten")}
          </h3>
          {(unpaid ? openJobs : m.visits).map((v) => (
            <Button key={v.id} action={() => show(v.id)}>
              {v.place}{" "}
              {(on("paid") || on("rates")) &&
                " · " +
                  (amount(d, v) == null
                    ? t("Nincs díj", "Preis fehlt")
                    : eur(amount(d, v)))}
              <small>
                {showDate(v, t)}{" "}
                {on("paid") &&
                  d.payments[v.id]?.paid &&
                  " ✓ " + t("Kifizetve", "Bezahlt")}
              </small>
            </Button>
          ))}
        </>
      )}
    </div>
  );
}
