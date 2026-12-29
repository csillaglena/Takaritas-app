import { colors, preferences, weekTasks, evening } from "./rounds.mjs";
import {
  schedule,
  weekStart,
  overlaps,
  minute,
  minutesFor,
  gaps,
  conflicts,
} from "./availability.mjs";
import React, { useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  ShoppingBag,
  Copy,
  Layers,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Pencil,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { stamp, id, list, lookup, equal } from "./model.mjs";
import { download } from "./report.mjs";
import {
  ALTERNATE_PLUS_WEEKEND,
  taskWindow,
  weeklyDays,
  WEEKEND,
  LONG_WEEKEND,
  firstDay,
  occurrences,
  shiftDay,
  shiftMonth,
  holidays,
  dayOf,
  packing,
  templates,
  calendarFile,
  copyRoom,
} from "./planning.mjs";
import "./planning.css";

const local = (day, t) =>
  new Date(day.slice(0, 10) + "T12:00").toLocaleDateString(
    t("hu-HU", "de-AT"),
    { month: "short", day: "numeric", weekday: "short" },
  );
const slotLabel = (time, t) => local(time, t) + " · " + time.slice(11);
function plans(d, from, until, history = false) {
  return list(d.places)
    .flatMap((p) =>
      occurrences(d, p, from, until, history).map((item) => ({
        ...item,
        place: p.hu,
      })),
    )
    .sort((a, b) => a.when.localeCompare(b.when));
}
function todayData(d, today) {
  const events = plans(d, today, shiftDay(today, 1));
  const ids = new Set(events.map((a) => a.parent));
  if (d.active) ids.add(d.active.parent);
  return {
    events,
    groups: packing(
      d,
      list(d.places).filter((p) => ids.has(p.id)),
    ),
  };
}
const packed = (group, day) => group.items.every((r) => r.packed === day);
export function Today({ ctx }) {
  const { d, t, open, today, go, name } = ctx;
  const { events, groups } = todayData(d, today);
  const remaining = groups.filter((g) => !packed(g, today));
  const holiday = holidays(+today.slice(0, 4))[today];
  return (
    <section className="today-panel">
      <div className="row">
        <h2>
          {t("Ma", "Heute")} <small>{local(today, t)}</small>
        </h2>
        {ctx.on("calendar") && (
          <button onClick={() => open({ kind: "calendar" })}>
            <CalendarDays />
            {t("Naptár", "Kalender")}
          </button>
        )}
      </div>
      {holiday && <div className="holiday">{t(...holiday)}</div>}
      {events.map((a) => (
        <button
          key={a.key}
          className="full row today-place"
          onClick={() => go({ tab: 0, pid: a.parent })}
        >
          <b>{a.at.slice(11)}</b>
          <span>{a.place}</span>
          <ChevronRight />
        </button>
      ))}
      {!events.length && !d.active && (
        <p>
          {t("Ma nincs több tervezett munka.", "Heute keine weiteren Termine.")}
        </p>
      )}
      {ctx.on("pack") && groups.length > 0 && (
        <button className="bag full" onClick={() => open({ kind: "pack" })}>
          <ShoppingBag />
          <span>
            {remaining.length
              ? remaining.map(name).join(" · ")
              : t("Minden bepakolva", "Alles eingepackt")}
          </span>
          <b>
            {groups.length - remaining.length}/{groups.length}
          </b>
        </button>
      )}
      {ctx.on("pack") && !groups.length && (events.length || d.active) ? (
        <button className="full soft" onClick={() => open({ kind: "pack" })}>
          <ShoppingBag />
          {t("Pakolólista", "Packliste")}
        </button>
      ) : null}
    </section>
  );
}
export function Tools({ ctx: { t, open, on } }) {
  if (!["templates", "calendar", "pack"].some(on)) return null;
  return (
    <section className="tool-list">
      {[
        ["calendar", CalendarDays, t("Naptár", "Kalender")],
        ["pack", ShoppingBag, t("Mai pakolólista", "Packliste für heute")],
        [
          "templates",
          Layers,
          t("Munkahelysablonok", "Vorlagen für Arbeitsorte"),
        ],
      ]
        .filter(([k]) => on(k))
        .map(([kind, Icon, title]) => (
          <button
            className="full row"
            key={kind}
            onClick={() => open({ kind })}
          >
            <Icon />
            <span>{title}</span>
            <ChevronRight />
          </button>
        ))}
    </section>
  );
}
const repeatOptions = [
  [0, "Nincs", "Keine"],
  [1, "Naponta", "Täglich"],
  [2, "2 naponta", "Alle 2 Tage"],
  [ALTERNATE_PLUS_WEEKEND, "2 naponta + P, Szo, V", "Alle 2 Tage + Fr, Sa, So"],
  [7, "Hetente", "Wöchentlich"],
  ...weeklyDays.map(([key, , hu, de]) => [key, hu, de]),
  [LONG_WEEKEND, "Péntek, szombat, vasárnap", "Freitag, Samstag, Sonntag"],
  [
    WEEKEND,
    "Hétvége (szombat és vasárnap)",
    "Wochenende (Samstag und Sonntag)",
  ],
  [14, "Kéthetente", "Alle zwei Wochen"],
  [21, "Háromhetente", "Alle drei Wochen"],
  [28, "Négyhetente", "Alle vier Wochen"],
  [-1, "Havonta", "Monatlich"],
];
function ruleLabel(p, t) {
  const option = repeatOptions.find(([n]) => n === Number(p.interval || 0));
  if (!p.next || !option || !p.interval)
    return t("Nincs ismétlődés", "Keine Wiederholung");
  return t(option[1], option[2]);
}
export function PlaceFields({ r, at, minutes, ctx: { t, d, on } }) {
  const [date, setDate] = useState(r?.next || at || "");
  const [interval, repeat] = useState(r?.interval || 0);
  const start = date && firstDay(interval, date.slice(0, 10));
  const [initialMinutes] = useState(d.settings["plan-" + r?.id]?.minutes || "");
  const [length, setLength] = useState(minutes || initialMinutes);
  const busy =
    start && (!r || date !== r.next || interval !== r.interval)
      ? conflicts(d, {
          at: start + date.slice(10),
          minutes: Number(length) || 60,
        }).filter(
          (a) => !r || a.parent !== r.id || a.extra || a.finished || a.current,
        )
      : [];
  return (
    <>
      {on("templates") && !r && (
        <label>
          {t("Sablon", "Vorlage")}
          <select name="template">
            <option value="">{t("Üres munkahely", "Ohne Vorlage")}</option>
            {templates(d).map((a) => (
              <option key={a.id} value={a.id}>
                {t(a.hu, a.de || a.hu)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t(
          r?.interval ? "Sorozat kezdete" : "Következő időpont",
          r?.interval ? "Serienbeginn" : "Nächster Termin",
        )}
        <input
          type="datetime-local"
          name="next"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      {on("repeat") && (
        <label>
          {t("Ismétlődés", "Wiederholung")}
          <select
            name="interval"
            disabled={!date}
            value={interval}
            onChange={(e) => repeat(Number(e.target.value))}
          >
            {repeatOptions.map(([n, hu, de]) => (
              <option key={n} value={n}>
                {t(hu, de)}
              </option>
            ))}
          </select>
        </label>
      )}
      {date && (
        <small>
          {start !== date.slice(0, 10)
            ? t("Első alkalom", "Erster Termin") + " · "
            : ""}
          {slotLabel(start + date.slice(10), t)}
        </small>
      )}
      {date && interval === ALTERNATE_PLUS_WEEKEND && (
        <div className="combined-preview">
          <p>
            {t(
              "Kezdésnek a kétnapos sorozat egyik biztos napját add meg. Pénteken, szombaton és vasárnap mindig lesz munka, naponta egyszer.",
              "Wähle als Start einen regulären Termin im Zweitagesrhythmus. Freitags, samstags und sonntags gibt es immer genau einen Termin.",
            )}
          </p>
          <b>{t("Az első 14 nap", "Die ersten 14 Tage")}</b>
          <div>
            {occurrences(
              { visits: {}, appointments: {} },
              { id: "preview", next: date, interval },
              start,
              shiftDay(start, 14),
            ).map((a) => (
              <span key={a.key}>{local(a.at, t)}</span>
            ))}
          </div>
        </div>
      )}
      {date && (
        <label>
          {t("Tervezett idő (perc)", "Geplante Zeit (Min.)")}
          <input
            type="number"
            min="1"
            max="100000"
            name={
              String(length) !== String(initialMinutes)
                ? "planMinutes"
                : undefined
            }
            inputMode="numeric"
            placeholder="60"
            value={length}
            onChange={(e) => setLength(e.target.value)}
          />
        </label>
      )}
      {!!busy.length && (
        <p className="warn">
          {t("Ütközés az első alkalomnál", "Überschneidung beim ersten Termin")}{" "}
          · {busy.map((a) => a.place).join(", ")}
        </p>
      )}
      {on("repeat") && r?.interval ? (
        <p>
          {t(
            "Ez az egész sorozatot módosítja. Egy alkalomhoz használd a naptárt.",
            "Dies ändert die ganze Serie. Einzeltermine im Kalender bearbeiten.",
          )}
        </p>
      ) : null}
    </>
  );
}
export function Frequency({ r, t, on, today }) {
  const [frequency, choose] = useState(r?.frequency || "all");
  if (
    (!on("frequency") && !on("once")) ||
    (r?.frequency === "once" && !on("once")) ||
    (["week", "month", "periodic"].includes(r?.frequency) && !on("frequency"))
  )
    return null;
  return (
    <>
      {" "}
      <label>
        {t("Gyakoriság", "Häufigkeit")}
        <select
          name="frequency"
          value={frequency}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="all">
            {t("Minden alkalommal", "Bei jedem Besuch")}
          </option>
          {on("frequency") && (
            <>
              <option value="week">{t("Hetente", "Wöchentlich")}</option>
              <option value="periodic">
                {t("1,5–2 havonta", "Alle 1,5–2 Monate")}
              </option>
              <option value="month">{t("Havonta", "Monatlich")}</option>
            </>
          )}
          {on("once") && (
            <option value="once">
              {t("Egyszeri · csak ma", "Einmalig · nur heute")}
            </option>
          )}
        </select>
      </label>
      {frequency === "periodic" && (
        <>
          <label>
            {t("Utolsó elvégzés (opcionális)", "Zuletzt erledigt (optional)")}
            <input
              type="date"
              name="lastCleaned"
              max={today}
              defaultValue={r?.lastCleaned || ""}
            />
          </label>
          <small>
            {t(
              "45 nap után jelenik meg, a határidő két hónap. Ha nincs korábbi dátum vagy kipipált alkalom, már most esedékes.",
              "Nach 45 Tagen sichtbar, nach zwei Monaten fällig. Ohne Datum oder bisherigen Abschluss sofort fällig.",
            )}
          </small>
        </>
      )}
    </>
  );
}
export function Export({ slot, p, t, d }) {
  return (
    <button
      type="button"
      className="soft full"
      onClick={() =>
        download(
          new Blob(
            [calendarFile(p, { ...slot, minutes: minutesFor(d, slot) })],
            {
              type: "text/calendar;charset=utf-8",
            },
          ),
          "Ragyogo-" + slot.at.slice(0, 10) + ".ics",
        )
      }
    >
      <CalendarPlus />
      <span>
        {t("Naptárba mentés", "In Kalender speichern")}
        <br />
        <small>
          {minutesFor(d, slot)}{" "}
          {t(
            "perc · emlékeztető 30 perccel előtte",
            "Min. · Erinnerung 30 Min. vorher",
          )}
        </small>
      </span>
    </button>
  );
}
function Periodic({ ctx, p }) {
  const { d, t, today, name, open } = ctx;
  const rows = list(d.rooms, p.id).flatMap((room) =>
    list(d.tasks, room.id)
      .filter((task) => task.frequency === "periodic")
      .map((task) => ({ task, room, range: taskWindow(d, room, task) })),
  );
  if (!rows.length) return null;
  return (
    <div className="round-card">
      <h3>{t("Időszakos feladatok", "Regelmäßige Aufgaben")}</h3>
      {rows.map(({ room, task, range }) => (
        <button
          key={task.id}
          className="event full"
          onClick={() =>
            open({ kind: "entry", k: "tasks", parent: room.id, r: task })
          }
        >
          <span>
            {name(task)} · {name(room)}
            <small>
              {range
                ? local(range.from, t) + " – " + local(range.until, t)
                : t("Még nincs elvégzés", "Noch nicht erledigt")}
            </small>
            {range && today > range.until ? (
              <strong className="danger">
                {t("Határidő lejárt", "Überfällig")}
              </strong>
            ) : (
              (!range || today >= range.from) && (
                <strong>{t("Esedékes", "Fällig")}</strong>
              )
            )}
          </span>
          <Pencil size={16} />
        </button>
      ))}
    </div>
  );
}
export function PlaceTools({ ctx, p, slot }) {
  const { open, t, d } = ctx;
  return (
    <>
      <Periodic ctx={ctx} p={p} />
      {ctx.on("calendar") ? (
        <button
          className="full row"
          onClick={() =>
            open({ kind: "calendar", day: slot?.at.slice(0, 10), pid: p.id })
          }
        >
          <CalendarDays />
          {slot
            ? slotLabel(slot.at, t)
            : t("Időpont hozzáadása", "Termin hinzufügen")}
          <ChevronRight />
        </button>
      ) : (
        <p>{slot ? slotLabel(slot.at, t) : "—"}</p>
      )}
      {ctx.on("ics") && slot && <Export d={d} slot={slot} p={p} t={t} />}
      {ctx.on("pack") && (
        <button
          className="full"
          onClick={() => open({ kind: "supplies", pid: p.id })}
        >
          <ShoppingBag />
          {t("Mit vigyek?", "Was mitnehmen?")} ({list(d.supplies, p.id).length})
        </button>
      )}
    </>
  );
}
const colorLabels = [
  ["Kék", "Blau"],
  ["Narancs", "Orange"],
  ["Lila", "Violett"],
  ["Zöld", "Grün"],
  ["Rózsaszín", "Rosa"],
  ["Türkiz", "Türkis"],
  ["Barna", "Braun"],
  ["Olíva", "Oliv"],
];
function Key({ ctx, ids, badge, all, indices, day }) {
  const { d, t, edit } = ctx;
  const [chosen, choose] = useState(null);
  const p = d.places[chosen];
  function change(p, value) {
    edit((x) => {
      const key = "calendar-" + p.id;
      x.settings[key] = { ...x.settings[key], ...value };
    });
  }
  return (
    <>
      <h3>{t("Jelmagyarázat", "Legende")}</h3>
      <div className="calendar-key">
        {ids.map((k) => {
          const place = d.places[k];
          const next = all.find(
            (a) =>
              a.parent === k && !a.exception && a.when >= day && !a.finished,
          );
          return (
            <button
              key={k}
              disabled={!place}
              aria-expanded={chosen === k}
              onClick={() => choose(chosen === k ? null : k)}
            >
              {badge(k)}
              <span>
                {place?.hu || all.find((a) => a.parent === k)?.place}
                {place && (
                  <small>
                    {ruleLabel(place, t)}
                    {next
                      ? " · " + slotLabel(next.when, t)
                      : " · " +
                        t(
                          "Nincs további időpont ebben a nézetben",
                          "Kein weiterer Termin in dieser Ansicht",
                        )}
                  </small>
                )}
              </span>
              <Pencil size={15} />
            </button>
          );
        })}
        {all.some((a) => a.exception) && (
          <small>• {t("Változás", "Änderung")}</small>
        )}
      </div>
      {p && (
        <div className="round-card" key={p.id}>
          <b>{p.hu}</b>
          <button
            className="soft full"
            onClick={() => ctx.open({ kind: "entry", k: "places", r: p })}
          >
            {t("Időpont és ismétlődés", "Termin und Wiederholung")}{" "}
            <ChevronRight />
          </button>
          {preferences(d, p).flex && !!p.interval && p.next && (
            <small>
              {t(
                "A heti lista mellett a beállított ismétlődés is érvényes. Egy alkalom áthelyezése csak azt a hetet érinti.",
                "Die Wiederholung bleibt aktiv. Das Verschieben eines Termins betrifft nur diese Woche.",
              )}
            </small>
          )}
          <label>
            {t("Szín", "Farbe")}
            <select
              value={indices[p.id]}
              onChange={(e) => change(p, { color: Number(e.target.value) })}
            >
              {colorLabels.map((s, i) => (
                <option value={i} key={i}>
                  {t(...s)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex-choice">
            <input
              type="checkbox"
              checked={preferences(d, p).flex}
              onChange={(e) => change(p, { flex: e.target.checked })}
            />
            {t("Heti egyszer, rugalmasan", "Einmal pro Woche, flexibel")}
          </label>
          <button onClick={() => choose(null)}>{t("Kész", "Fertig")}</button>
        </div>
      )}
    </>
  );
}
function Flexible({ ctx, day, set, badge }) {
  const { t, d, today } = ctx;
  const tasks = weekTasks(d, day);
  if (!tasks.length) return null;
  const monday = weekStart(day),
    sunday = shiftDay(monday, 6);
  const date = day < today && today <= sunday ? today : day;
  const missing = tasks.filter(({ job }) => !job?.finished).length;
  return (
    <div className="round-card">
      <h3>{t("Rugalmas heti munkák", "Flexible Wochenaufgaben")}</h3>
      <small>
        {local(monday, t)} – {local(sunday, t)}
      </small>
      {missing > 0 && today >= shiftDay(sunday, -1) && today <= sunday && (
        <strong className="danger">
          {t("Még nincs kész", "Noch offen")} · {missing}
        </strong>
      )}
      {tasks.map(({ p, job }) => (
        <div key={p.id} className="flex-job">
          <div className="round-line">
            {badge(p.id)}
            <span>
              {p.hu}
              <small>
                {job
                  ? slotLabel(job.when, t)
                  : t("Még nincs beosztva", "Noch nicht geplant")}
              </small>
            </span>
            {job?.finished ? (
              <strong>✓ {t("Kész", "Fertig")}</strong>
            ) : job?.current ? (
              <small>{t("Folyamatban", "Läuft")}</small>
            ) : (
              <button
                className="soft"
                onClick={() =>
                  set(
                    job || {
                      parent: p.id,
                      at: date + "T" + preferences(d, p).start,
                    },
                  )
                }
              >
                {job ? t("Módosítás", "Ändern") : "+ " + local(date, t)}
              </button>
            )}
          </div>
          {!job?.current && !job?.finished && (!job || ctx.on("move")) && (
            <div className="week-choices">
              {[4, 5].map((n) => {
                const target = shiftDay(monday, n);
                const active = job?.when.startsWith(target);
                return (
                  <button
                    key={n}
                    className="soft"
                    disabled={active}
                    onClick={() =>
                      set({
                        ...job,
                        parent: p.id,
                        at:
                          target +
                          "T" +
                          (job?.at.slice(11) || preferences(d, p).start),
                      })
                    }
                  >
                    {active ? "✓ " : ""}
                    {n === 4
                      ? t("Péntek", "Freitag")
                      : t("Szombat", "Samstag")}{" "}
                    · {target.slice(8)}.
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
function Round({ ctx, date, badge }) {
  const { t, d, today, edit, go, close } = ctx;
  const jobs = evening(d, date);
  if (!jobs.length || date < today) return null;
  function move(i) {
    const order = jobs.map((a) => a.key);
    [order[i - 1], order[i]] = [order[i], order[i - 1]];
    edit((x) => {
      x.settings["round-" + date] = order;
    });
  }
  return (
    <div className="round-card">
      <h3>{t("Esti kör", "Abendrunde")}</h3>
      {jobs.map((a, i) => (
        <div className="round-line" key={a.key}>
          {badge(a.parent)}
          <span>
            {a.when.slice(11)} · {a.place}
          </span>
          {i > 0 && (
            <button
              aria-label={t("Előrébb", "Nach oben") + " " + a.place}
              onClick={() => move(i)}
            >
              ↑
            </button>
          )}
        </div>
      ))}
      {jobs.some((a, i) => i && jobs[i - 1].when > a.when) && (
        <small>
          {t(
            "Csak a sorrend változott. Az időpontokat külön módosíthatod.",
            "Nur die Reihenfolge wurde geändert. Zeiten separat anpassen.",
          )}
        </small>
      )}
      {date === today && !d.active && (
        <button
          className="soft full"
          onClick={() => {
            close();
            go({ tab: 0, pid: jobs[0].parent });
          }}
        >
          {t("Következő", "Weiter")} · {jobs[0].place} →
        </button>
      )}
    </div>
  );
}
export function NextStop({ ctx, visit }) {
  const { t, d, go, today } = ctx;
  if (
    d.active ||
    !stamp(visit.start).startsWith(today) ||
    stamp(visit.start).slice(11) < "17:00"
  )
    return null;
  const next = evening(d, today)[0];
  return next ? (
    <button
      className="primary full"
      onClick={() => go({ tab: 0, pid: next.parent })}
    >
      {t("Esti kör", "Abendrunde")} · {next.when.slice(11)} · {next.place} →
    </button>
  ) : null;
}
function Calendar({ ctx, modal }) {
  const { t, d, today, go, close, open } = ctx;
  const [day, select] = useState(modal.day || today),
    [selected, set] = useState(null),
    [weekly, week] = useState(false);
  const [from, setFrom] = useState("06:00"),
    [need, setNeed] = useState("60"),
    [buffer, setBuffer] = useState("0");
  const first = weekly ? weekStart(day) : day.slice(0, 7) + "-01",
    after = weekly ? shiftDay(first, 7) : shiftMonth(first, 1);
  const days = Array.from(
    { length: (Date.parse(after) - Date.parse(first)) / 86400000 },
    (_, i) => shiftDay(first, i),
  );
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const locale = t("hu-HU", "de-AT");
  const all = schedule(d, first, shiftDay(after, 1));
  const durationOK =
    Number.isInteger(+need) &&
    +need >= 1 &&
    +need <= 1440 &&
    Number.isInteger(+buffer) &&
    +buffer >= 0 &&
    +buffer <= 1440;
  const on = (date) => all.filter((a) => a.when.startsWith(date));
  const places = list(d.places);
  const ids = [
    ...new Set([...places.map((p) => p.id), ...all.map((a) => a.parent)]),
  ];
  const indices = Object.create(null);
  for (const p of places) indices[p.id] = preferences(d, p).color;
  ids.forEach((k, i) => {
    indices[k] ??= colors.findIndex(
      (_, j) => !Object.values(indices).includes(j),
    );
    if (indices[k] < 0) indices[k] = i % colors.length;
  });
  function badge(k) {
    const idx = ids.indexOf(k);
    return (
      <b
        key={k}
        className="place-badge"
        style={{ backgroundColor: colors[indices[k]] }}
      >
        {idx + 1}
      </b>
    );
  }
  const holiday = (date) => holidays(+date.slice(0, 4))[date];
  const status = (a) =>
    a.finished
      ? t("Elvégezve", "Erledigt")
      : a.current
        ? t("Folyamatban", "Läuft")
        : a.cancelled
          ? t("Lemondva", "Abgesagt")
          : a.exception
            ? t("Áthelyezve", "Verschoben") + " → " + slotLabel(a.at, t)
            : a.original !== a.at
              ? t("Áthelyezett", "Verschoben")
              : t("Tervezett", "Geplant");
  if (selected)
    return (
      <Appointment
        ctx={ctx}
        slot={selected}
        back={() => set(null)}
        select={select}
      />
    );
  const add = (at, minutes) =>
    places.length
      ? set({ parent: modal.pid || places[0].id, at, minutes })
      : open({ kind: "entry", k: "places", at, minutes });
  function agenda(date) {
    const entries = on(date),
      h = holiday(date);
    const windows = !durationOK
      ? []
      : gaps(
          all,
          date,
          minute(from || "06:00"),
          Number(need),
          Number(buffer) || 0,
        );
    return (
      <div
        key={date}
        className={"agenda" + (date === today ? " is-today" : "")}
        data-date={date}
      >
        <div className="row">
          <h3>
            {new Date(date + "T12:00").toLocaleDateString(locale, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </h3>
          <button
            className="add-slot"
            aria-label={t("Új időpont", "Neuer Termin") + " " + date}
            onClick={() => add(date + "T09:00")}
          >
            <Plus />
            {!weekly && t("Új időpont", "Neuer Termin")}
          </button>
        </div>
        {h && <p className="holiday">{t(...h)} · AT</p>}
        <Round {...{ ctx, date, badge }} />
        {entries.map((a) => {
          const clash =
            !a.finished && all.some((b) => a !== b && overlaps(a, b));
          const end = stamp(a.until);
          return (
            <button
              key={(a.key || a.id) + a.when}
              disabled={a.archived}
              className="event full"
              onClick={() => {
                if (a.finished || a.current) {
                  close();
                  go(
                    a.finished
                      ? { tab: 2, vid: a.id }
                      : { tab: 1, pid: a.parent },
                  );
                } else set(a);
              }}
            >
              {badge(a.parent)}
              <span>
                {a.place}
                <small>
                  {a.when.slice(11)}
                  {!a.exception &&
                    "–" +
                      end.slice(11) +
                      (end.slice(0, 10) !== date ? " (+1)" : "")}{" "}
                  · {status(a)}
                  {a.reason && " · " + a.reason}
                </small>
                {clash && (
                  <strong className="danger">
                    {t("Időpontütközés", "Überschneidung")}
                  </strong>
                )}
              </span>
              <ChevronRight />
            </button>
          );
        })}
        {!entries.length && date < today && (
          <small>{t("Nincs bejegyzés", "Keine Einträge")}</small>
        )}
        {date >= today && (
          <div className="free-list">
            <small>
              {!durationOK
                ? t("Ellenőrizd a perceket", "Minuten prüfen")
                : windows.length
                  ? t("Szabad", "Frei")
                  : t("Nincs elég szabad idő", "Kein passendes Zeitfenster")}
            </small>
            {windows.map((w) => (
              <button key={w.at} onClick={() => add(w.at, Number(need))}>
                {w.at.slice(11)}–{w.end}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="planner">
      <div className="row">
        <h2>{t("Naptár", "Kalender")}</h2>
        <button onClick={() => select(today)}>{t("Ma", "Heute")}</button>
      </div>
      <div className="modes">
        {[t("Hónap", "Monat"), t("Hét", "Woche")].map((s, i) => (
          <button
            key={s}
            aria-pressed={weekly === !!i}
            onClick={() => week(!!i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="row month-head">
        <button
          aria-label={
            weekly ? t("Előző hét", "Vorwoche") : t("Előző hónap", "Vormonat")
          }
          onClick={() =>
            select(weekly ? shiftDay(day, -7) : shiftMonth(first, -1))
          }
        >
          <ChevronLeft />
        </button>
        <b>
          {weekly
            ? new Intl.DateTimeFormat(locale, {
                month: "short",
                day: "numeric",
                year: "numeric",
              }).formatRange(
                new Date(first + "T12:00"),
                new Date(days.at(-1) + "T12:00"),
              )
            : new Date(first + "T12:00").toLocaleDateString(locale, {
                month: "long",
                year: "numeric",
              })}
        </b>
        <button
          aria-label={
            weekly
              ? t("Következő hét", "Folgewoche")
              : t("Következő hónap", "Folgemonat")
          }
          onClick={() => select(weekly ? shiftDay(day, 7) : after)}
        >
          <ChevronRight />
        </button>
      </div>
      {!weekly && (
        <>
          <div className="days">
            {t(
              ["H", "K", "Sze", "Cs", "P", "Szo", "V"],
              ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
            ).map((w) => (
              <b key={w}>{w}</b>
            ))}
            {days.map((date, i) => {
              const items = on(date),
                keys = [
                  ...new Set(
                    items.filter((a) => !a.exception).map((a) => a.parent),
                  ),
                ];
              return (
                <button
                  key={date}
                  style={i === 0 ? { gridColumn: offset + 1 } : undefined}
                  className={
                    (date === today ? "now " : "") +
                    (holiday(date) ? "holiday" : "")
                  }
                  aria-label={date}
                  title={items
                    .map((a) => a.place + " " + a.when.slice(11))
                    .join(", ")}
                  aria-pressed={day === date}
                  onClick={() => select(date)}
                >
                  {i + 1}
                  {items.some((a) => a.exception) && <em>•</em>}
                  <span>
                    {keys.slice(0, 6).map(badge)}
                    {keys.length > 6 && <b>+</b>}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {!weekly && (
        <button
          className="day-summary soft full"
          onClick={(e) =>
            e.currentTarget
              .closest(".planner")
              .querySelector(".agenda")
              ?.scrollIntoView({ block: "start" })
          }
        >
          <strong>{local(day, t)} ↓</strong>
          {on(day)
            .filter((a) => !a.exception)
            .map((a) => (
              <span key={(a.key || a.id) + a.when}>
                {badge(a.parent)} {a.when.slice(11)} · {a.place}
                {a.finished ? " ✓" : ""}
              </span>
            ))}
          {!on(day).some((a) => !a.exception) &&
            t("Nincs időpont", "Keine Termine")}
        </button>
      )}
      <Key
        {...{ ctx, ids, badge, indices, day: weekly ? first : day }}
        all={all.filter((a) => a.when >= first && a.when < after)}
      />
      <Flexible {...{ ctx, day, set, badge }} />
      <details className="availability">
        <summary>
          {t("Szabad idő keresése", "Freie Zeiten suchen")} · {need || 60}{" "}
          {t("perc", "Min.")}
        </summary>
        <div>
          <label>
            {t("Ettől", "Ab")}
            <input
              type="time"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            {t("Munka (perc)", "Arbeit (Min.)")}
            <input
              type="number"
              min="1"
              max="1440"
              inputMode="numeric"
              value={need}
              onChange={(e) => setNeed(e.target.value)}
            />
          </label>
          <label>
            {t("Út (perc)", "Fahrt (Min.)")}
            <input
              type="number"
              min="0"
              max="1440"
              inputMode="numeric"
              value={buffer}
              onChange={(e) => setBuffer(e.target.value)}
            />
          </label>
        </div>
        <small>
          {t(
            "A megadott kezdéstől éjfélig keresek. Az útidőt minden munka előtt és után szabadon hagyom. A tervezett idő hiányában 60 perccel számolok.",
            "Suche von der Startzeit bis Mitternacht. Fahrtzeit vor und nach jedem Termin. Ohne Zeitplan rechne ich mit 60 Minuten.",
          )}
        </small>
      </details>
      {(weekly ? days : [day]).map(agenda)}
    </div>
  );
}
function Appointment({
  ctx: { d, t, edit, go, close, on, open },
  slot,
  back,
  select,
}) {
  const existing = !!slot.key;
  const [action, change] = useState(slot.cancelled ? "cancel" : "move");
  const [parentId, choose] = useState(slot.parent),
    [atTime, setTime] = useState(slot.at),
    [length, setLength] = useState(slot.minutes || "");
  const minutes = Number(length) || minutesFor(d, { parent: parentId });
  const busy =
    action === "move" &&
    atTime &&
    Number.isFinite(minutes) &&
    minutes > 0 &&
    minutes <= 100000
      ? conflicts(d, { ...slot, parent: parentId, at: atTime, minutes })
      : [];
  const p = d.places[parentId],
    old = d.appointments[slot.key];
  function update(value) {
    edit((x) => {
      if (!equal(x.appointments[slot.key], old)) {
        x.conflicts[id()] = {
          k: "appointments",
          key: slot.key,
          value: value || null,
          time: Date.now(),
        };
        return;
      }
      if (value) x.appointments[value.key] = value;
      else delete x.appointments[slot.key];
    });
    select((value?.at || slot.original).slice(0, 10));
    back();
  }
  if (existing && !on("move"))
    return (
      <>
        <button onClick={back}>{t("Vissza", "Zurück")}</button>
        <h2>{p.hu}</h2>
        <p>{slotLabel(slot.at, t)}</p>
        {on("ics") && !slot.cancelled && (
          <Export d={d} p={p} t={t} slot={slot} />
        )}
      </>
    );
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const parent = f.parent || p.id,
      original = slot.original || f.at,
      at = action === "cancel" ? original : f.at;
    const key = slot.key || id();
    if (!Number.isFinite(+new Date(at))) return;
    if (
      action === "move" &&
      existing &&
      !slot.extra &&
      at === original &&
      !length
    ) {
      if (
        old &&
        confirm(
          t(
            "Visszaállítod az eredeti időpontot?",
            "Ursprünglichen Termin wiederherstellen?",
          ),
        )
      )
        update(null);
      else if (!old) back();
      return;
    }
    const same = occurrences(
      d,
      d.places[parent],
      at.slice(0, 10),
      shiftDay(at.slice(0, 10), 1),
    ).some((a) => a.at === at && a.key !== key);
    if (action !== "cancel" && same)
      return alert(
        t(
          "Ez az időpont már szerepel.",
          "Dieser Termin ist schon eingetragen.",
        ),
      );
    if (
      busy.length &&
      !confirm(
        t(
          "Másik munkával ütközik. Mégis mented?",
          "Überschneidung mit einem anderen Termin. Trotzdem speichern?",
        ),
      )
    )
      return;
    update({
      minutes: Number(length) || undefined,
      key,
      id: key,
      parent,
      series: p.series || "initial",
      original,
      at,
      cancelled: action === "cancel",
      extra: !existing || !!slot.extra,
      reason: f.reason?.trim() || "",
    });
  }
  return (
    <form onSubmit={submit}>
      <button type="button" onClick={back}>
        <ChevronLeft />
        {t("Naptár", "Kalender")}
      </button>
      {existing ? (
        <>
          <h2>{p.hu}</h2>
          <p>
            {t("Eredeti időpont", "Ursprünglicher Termin")} ·{" "}
            {slotLabel(slot.original, t)}
          </p>
          <label>
            {t("Alkalom módosítása", "Einzeltermin ändern")}
            <select
              name="action"
              value={action}
              onChange={(e) => change(e.target.value)}
            >
              <option value="move">{t("Áthelyezés", "Verschieben")}</option>
              <option value="cancel">{t("Lemondás", "Absagen")}</option>
            </select>
          </label>
        </>
      ) : (
        <label>
          {t("Munkahely", "Arbeitsort")}
          <select
            name="parent"
            value={parentId}
            onChange={(e) => choose(e.target.value)}
          >
            {list(d.places).map((a) => (
              <option key={a.id} value={a.id}>
                {a.hu}
              </option>
            ))}
          </select>
        </label>
      )}
      {action === "move" && (
        <label>
          {t("Időpont", "Termin")}
          <input
            type="datetime-local"
            name="at"
            value={atTime}
            onChange={(e) => setTime(e.target.value)}
            required
          />
        </label>
      )}
      {action === "move" && (
        <label>
          {t("Időtartam (perc)", "Dauer (Min.)")}
          <input
            name="minutes"
            type="number"
            inputMode="numeric"
            min="1"
            max="1440"
            placeholder={String(minutesFor(d, { parent: parentId }))}
            value={length}
            onChange={(e) => setLength(e.target.value)}
          />
        </label>
      )}
      {!!busy.length && (
        <p className="warn">
          {t("Időpontütközés", "Überschneidung")} ·{" "}
          {busy.map((a) => a.place + " " + a.when.slice(11)).join(", ")}
        </p>
      )}
      {!existing && (
        <button
          type="button"
          className="soft full"
          onClick={() =>
            open({
              kind: "entry",
              k: "places",
              at: atTime,
              minutes: Number(length) || undefined,
            })
          }
        >
          <Plus />
          {t(
            "Új munkahely erre az időpontra",
            "Neuer Arbeitsort für diesen Termin",
          )}
        </button>
      )}
      <label>
        {existing ? t("Indok", "Grund") : t("Megjegyzés", "Anmerkung")}
        <input name="reason" maxLength="300" defaultValue={slot.reason} />
      </label>
      <button className="primary full">{t("Mentés", "Speichern")}</button>
      {on("ics") && existing && !slot.cancelled && (
        <Export d={d} p={p} t={t} slot={slot} />
      )}
      {old && (
        <button
          type="button"
          className="full danger"
          onClick={() => {
            if (
              confirm(
                t(
                  "Biztosan törlöd ezt a bejegyzést?",
                  "Eintrag wirklich löschen?",
                ),
              )
            )
              update(null);
          }}
        >
          {slot.extra
            ? t("Időpont törlése", "Termin löschen")
            : t(
                "Eredeti időpont visszaállítása",
                "Ursprünglichen Termin wiederherstellen",
              )}
        </button>
      )}
      {existing && (
        <button
          type="button"
          className="full"
          onClick={() => {
            close();
            go({ tab: 0, pid: p.id });
          }}
        >
          {t("Munkahely megnyitása", "Arbeitsort öffnen")}
          <ArrowRight />
        </button>
      )}
    </form>
  );
}
function Supplies({ ctx, modal }) {
  const { d, t, open, edit, today, name } = ctx;
  const [item, select] = useState(null);
  const p = d.places[modal.pid];
  const { groups, events } = todayData(d, today);
  const places = [
    ...new Set(
      [...events.map((a) => a.parent), d.active?.parent].filter(
        (a) => d.places[a],
      ),
    ),
  ];
  if (!p)
    return (
      <>
        <h2>{t("Mai pakolólista", "Packliste für heute")}</h2>
        {!groups.length && (
          <p>
            {t(
              "A munkahelyen a „Mit vigyek?” gombbal adhatsz hozzá tételeket.",
              "Am Arbeitsort unter „Was mitnehmen?“ Artikel eintragen.",
            )}
          </p>
        )}
        {groups.map((g) => {
          const checked = packed(g, today);
          return (
            <button
              key={g.id}
              aria-pressed={checked}
              className="bag-item full"
              onClick={() =>
                edit((x) => {
                  for (const r of g.items)
                    if (x.supplies[r.id])
                      x.supplies[r.id].packed = checked ? "" : today;
                })
              }
            >
              <span className={"box " + (checked ? "checked" : "")}>
                {checked && <Check />}
              </span>
              <span>
                {name(g)}
                <small>{g.places.join(" · ")}</small>
              </span>
            </button>
          );
        })}
        {places.map((pid) => (
          <button
            key={pid}
            className="full soft"
            onClick={() => open({ kind: "supplies", pid, back: true })}
          >
            <Pencil />
            {d.places[pid].hu}
          </button>
        ))}
      </>
    );
  function submit(e) {
    e.preventDefault();
    const form = e.target,
      f = Object.fromEntries(new FormData(form)),
      hu = f.hu.trim();
    if (!hu) return;
    const key = item?.id || id();
    const de = f.de.trim() !== item?.de || hu === item?.hu ? f.de.trim() : "";
    edit((x) => {
      x.supplies[key] = {
        ...item,
        id: key,
        hu,
        de: de || lookup(hu),
        parent: p.id,
        packed: hu === item?.hu ? item.packed : "",
        order: item?.order ?? list(x.supplies, p.id).length,
      };
    });
    select(null);
    form.reset();
  }
  return (
    <>
      {modal.back && (
        <button onClick={() => open({ kind: "pack" })}>
          <ChevronLeft />
          {t("Pakolólista", "Packliste")}
        </button>
      )}
      <h2>{t("Mit vigyek?", "Was mitnehmen?")}</h2>
      <p>
        {p.hu} ·{" "}
        {t(
          "Minden munkanapon újra pipálható.",
          "An jedem Arbeitstag neu abhaken.",
        )}
      </p>
      {list(d.supplies, p.id).map((a) => (
        <div key={a.id} className="item">
          <button className="grow" onClick={() => select(a)}>
            {name(a)}
            <Pencil />
          </button>
          <button
            aria-label={t("Törlés", "Löschen")}
            className="danger"
            onClick={() => {
              if (confirm(t("Törlöd? ", "Löschen? ") + name(a))) {
                edit((x) => {
                  delete x.supplies[a.id];
                });
                select(null);
              }
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <form key={item?.id || "new"} onSubmit={submit}>
        <label>
          {t("Tétel magyarul", "Artikel auf Ungarisch")}
          <input name="hu" maxLength="150" required defaultValue={item?.hu} />
        </label>
        <label>
          Deutsch
          <input name="de" maxLength="200" defaultValue={item?.de} />
        </label>
        <button className="primary full">
          {item ? t("Mentés", "Speichern") : t("Hozzáadás", "Hinzufügen")}
        </button>
        {item && (
          <button className="full" type="button" onClick={() => select(null)}>
            {t("Mégse", "Abbrechen")}
          </button>
        )}
      </form>
    </>
  );
}
function Templates({ ctx: { t, d, edit } }) {
  const [draft, set] = useState(null);
  if (!draft)
    return (
      <>
        <h2>{t("Munkahelysablonok", "Vorlagen für Arbeitsorte")}</h2>
        <p>
          {t(
            "A módosítás csak az új munkahelyekre vonatkozik.",
            "Änderungen gelten nur für neue Arbeitsorte.",
          )}
        </p>
        {templates(d).map((a) => (
          <button
            key={a.id}
            className="row full soft"
            onClick={() =>
              set({ ...a, rooms: a.rooms.map((r) => ({ ...r, key: id() })) })
            }
          >
            {t(a.hu, a.de || a.hu)}
            <Pencil />
          </button>
        ))}
        <button
          className="full primary"
          onClick={() =>
            set({ hu: "", de: "", rooms: [{ hu: "", tasks: [] }] })
          }
        >
          <Plus />
          {t("Új sablon", "Neue Vorlage")}
        </button>
      </>
    );
  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target),
      key = draft.id || id();
    const hu = f.get("hu").trim(),
      de = f.get("de").trim(),
      rooms = f.getAll("room").map((s, i) => ({
        hu: s.trim(),
        tasks: f
          .getAll("tasks")
          [i].split("\n")
          .map((a) => a.trim())
          .filter(Boolean),
      }));
    if (!hu || rooms.some((a) => !a.hu))
      return alert(
        t(
          "Adj nevet minden helyiségnek és a sablonnak.",
          "Bitte Vorlage und Räume benennen.",
        ),
      );
    edit((x) => {
      x.templates[key] = { id: key, hu, de: de || lookup(hu), rooms };
    });
    set(null);
  }
  return (
    <form className="tpl" onSubmit={submit}>
      <button type="button" onClick={() => set(null)}>
        <ChevronLeft />
        {t("Sablonok", "Vorlagen")}
      </button>
      <label>
        {t("Sablon neve", "Vorlagenname")}
        <input required name="hu" defaultValue={draft.hu} />
      </label>
      <label>
        Deutsch
        <input name="de" defaultValue={draft.de} />
      </label>
      {draft.rooms.map((r, i) => (
        <fieldset key={r.key || i}>
          <label>
            {t("Helyiség", "Raum")} {i + 1}
            <input required name="room" defaultValue={r.hu} />
          </label>
          <label>
            {t("Feladatok · soronként egy", "Aufgaben · eine pro Zeile")}
            <textarea name="tasks" rows="3" defaultValue={r.tasks.join("\n")} />
          </label>
          {draft.rooms.length > 1 && (
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (confirm(t("Törlöd a helyiséget?", "Raum löschen?")))
                  set({ ...draft, rooms: draft.rooms.filter((a) => a !== r) });
              }}
            >
              <Trash2 />
              {t("Helyiség törlése", "Raum löschen")}
            </button>
          )}
        </fieldset>
      ))}
      <button
        className="full soft"
        type="button"
        onClick={() =>
          set({
            ...draft,
            rooms: [...draft.rooms, { key: id(), hu: "", tasks: [] }],
          })
        }
      >
        <Plus />
        {t("Helyiség", "Raum")}
      </button>
      <button className="primary full">
        {t("Sablon mentése", "Vorlage speichern")}
      </button>
      {draft.id && (
        <button
          type="button"
          className="danger full"
          onClick={() => {
            if (confirm(t("Törlöd a sablont?", "Vorlage löschen?"))) {
              edit((x) => {
                x.templates[draft.id] = { id: draft.id, hidden: true };
              });
              set(null);
            }
          }}
        >
          {t("Sablon törlése", "Vorlage löschen")}
        </button>
      )}
    </form>
  );
}
export function Planner({ ctx, modal }) {
  const { d, edit, close, t, name } = ctx;
  if (modal.kind === "calendar") return <Calendar ctx={ctx} modal={modal} />;
  if (modal.kind === "templates") return <Templates ctx={ctx} />;
  if (modal.kind === "copy") {
    const room = d.rooms[modal.rid];
    if (!room) return null;
    return (
      <>
        <h2>{t("Helyiség másolása", "Raum kopieren")}</h2>
        <p>
          {name(room)} ·{" "}
          {t(
            "Az állandó feladatokkal együtt",
            "Mit allen wiederkehrenden Aufgaben",
          )}
        </p>
        {list(d.places)
          .filter((p) => p.id !== room.parent)
          .map((p) => (
            <button
              className="full soft"
              key={p.id}
              onClick={() => {
                edit((x) => {
                  copyRoom(x, room, p.id);
                });
                close();
              }}
            >
              <Copy />
              {p.hu}
            </button>
          ))}
      </>
    );
  }
  return <Supplies ctx={ctx} modal={modal} />;
}
