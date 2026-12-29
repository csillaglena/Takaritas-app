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
export function PlaceFields({ r, ctx: { t, d, on } }) {
  const [date, setDate] = useState(r?.next || "");
  const [interval, repeat] = useState(r?.interval || 0);
  const start = date && firstDay(interval, date.slice(0, 10));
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
            {[
              [0, "Nincs", "Keine"],
              [1, "Naponta", "Täglich"],
              [2, "2 naponta", "Alle 2 Tage"],
              [7, "Hetente", "Wöchentlich"],
              [
                LONG_WEEKEND,
                "Péntek, szombat, vasárnap",
                "Freitag, Samstag, Sonntag",
              ],
              [
                WEEKEND,
                "Hétvége (szombat és vasárnap)",
                "Wochenende (Samstag und Sonntag)",
              ],
              [14, "Kéthetente", "Alle zwei Wochen"],
              [21, "Háromhetente", "Alle drei Wochen"],
              [28, "Négyhetente", "Alle vier Wochen"],
              [-1, "Havonta", "Monatlich"],
            ].map(([n, hu, de]) => (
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
export function Frequency({ r, t, on }) {
  if (
    (!on("frequency") && !on("once")) ||
    (r?.frequency === "once" && !on("once")) ||
    (["week", "month"].includes(r?.frequency) && !on("frequency"))
  )
    return null;
  return (
    <label>
      {t("Gyakoriság", "Häufigkeit")}
      <select name="frequency" defaultValue={r?.frequency || "all"}>
        <option value="all">
          {t("Minden alkalommal", "Bei jedem Besuch")}
        </option>
        {on("frequency") && (
          <>
            <option value="week">{t("Hetente", "Wöchentlich")}</option>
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
  );
}
export function Export({ slot, p, t }) {
  return (
    <button
      type="button"
      className="soft full"
      onClick={() =>
        download(
          new Blob([calendarFile(p, slot)], {
            type: "text/calendar;charset=utf-8",
          }),
          "Ragyogo-" + slot.at.slice(0, 10) + ".ics",
        )
      }
    >
      <CalendarPlus />
      <span>
        {t("Naptárba mentés", "In Kalender speichern")}
        <br />
        <small>
          {t(
            "1 óra · emlékeztető 30 perccel előtte",
            "1 Std. · Erinnerung 30 Min. vorher",
          )}
        </small>
      </span>
    </button>
  );
}
export function PlaceTools({ ctx, p, slot }) {
  const { open, t, d } = ctx;
  return (
    <>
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
      {ctx.on("ics") && slot && <Export slot={slot} p={p} t={t} />}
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
function Calendar({ ctx, modal }) {
  const { t, d, today, go, close } = ctx;
  const [day, select] = useState(modal.day || today),
    [selected, set] = useState(null);
  const first = day.slice(0, 7) + "-01",
    after = shiftMonth(first, 1);
  const holiday = holidays(+day.slice(0, 4));
  const events = plans(d, first, after, true);
  const visits = list(d.visits).map((a) => ({
    ...a,
    when: stamp(a.start),
    finished: true,
  }));
  if (d.active)
    visits.push({ ...d.active, when: stamp(d.active.start), current: true });
  const all = [...events, ...visits].sort((a, b) =>
    a.when.localeCompare(b.when),
  );
  const on = (date) => all.filter((a) => a.when.startsWith(date));
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const locale = t("hu-HU", "de-AT");
  const days = Array.from(
    { length: (Date.parse(after) - Date.parse(first)) / 86400000 },
    (_, i) => shiftDay(first, i),
  );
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
  const color = (a) =>
    a.exception ? "cancelled" : a.finished || a.current ? "visited" : "planned";
  if (selected)
    return (
      <Appointment
        ctx={ctx}
        slot={selected}
        back={() => set(null)}
        select={select}
      />
    );
  return (
    <div className="planner">
      <div className="row">
        <h2>{t("Naptár", "Kalender")}</h2>
        <button onClick={() => select(today)}>{t("Ma", "Heute")}</button>
      </div>
      <div className="row month-head">
        <button
          aria-label={t("Előző hónap", "Vormonat")}
          onClick={() => select(shiftMonth(first, -1))}
        >
          <ChevronLeft />
        </button>
        <b>
          {new Date(first + "T12:00").toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
          })}
        </b>
        <button
          aria-label={t("Következő hónap", "Folgemonat")}
          onClick={() => select(after)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="days">
        {t(
          ["H", "K", "Sze", "Cs", "P", "Szo", "V"],
          ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
        ).map((w) => (
          <b key={w}>{w}</b>
        ))}
        {days.map((date, i) => (
          <button
            key={date}
            style={i === 0 ? { gridColumn: offset + 1 } : undefined}
            className={
              (date === today ? "now " : "") + (holiday[date] ? "holiday" : "")
            }
            aria-label={date}
            aria-pressed={day === date}
            onClick={() => select(date)}
          >
            {i + 1}
            <span>
              {[...new Set(on(date).map(color))].map((s) => (
                <i key={s} className={s} />
              ))}
            </span>
          </button>
        ))}
      </div>
      <small className="legend">
        <i className="visited" />
        {t("Munka", "Arbeit")}
        <i className="planned" />
        {t("Terv", "Termin")}
        <i className="cancelled" />
        {t("Változás", "Änderung")}
      </small>
      <h3>{local(day, t)}</h3>
      {holiday[day] && <p className="holiday">{t(...holiday[day])} · AT</p>}
      {on(day).map((a) => (
        <button
          key={(a.key || a.id) + a.when}
          disabled={a.archived}
          className="event full"
          onClick={() => {
            if (a.finished || a.current) {
              close();
              go(
                a.finished ? { tab: 2, vid: a.id } : { tab: 1, pid: a.parent },
              );
            } else set(a);
          }}
        >
          <i className={color(a)} />
          <b>{a.when.slice(11)}</b>
          <span>
            {a.place}
            <small>
              {status(a)} {a.reason && " · " + a.reason}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
      {!on(day).length && (
        <p>
          {t("Erre a napra nincs bejegyzés.", "Keine Einträge für diesen Tag.")}
        </p>
      )}
      {list(d.places).length > 0 && (
        <button
          className="primary full"
          onClick={() =>
            set({
              parent: modal.pid || list(d.places)[0].id,
              at: day + "T09:00",
            })
          }
        >
          <Plus />
          {t("Új időpont", "Neuer Termin")}
        </button>
      )}
    </div>
  );
}
function Appointment({
  ctx: { d, t, edit, go, close, on },
  slot,
  back,
  select,
}) {
  const existing = !!slot.key;
  const [action, change] = useState(slot.cancelled ? "cancel" : "move");
  const p = d.places[slot.parent],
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
        {on("ics") && !slot.cancelled && <Export p={p} t={t} slot={slot} />}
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
    if (action === "move" && existing && !slot.extra && at === original) {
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
    update({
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
          <select name="parent" defaultValue={p.id}>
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
            defaultValue={slot.at}
            required
          />
        </label>
      )}
      <label>
        {existing ? t("Indok", "Grund") : t("Megjegyzés", "Anmerkung")}
        <input name="reason" maxLength="300" defaultValue={slot.reason} />
      </label>
      <button className="primary full">{t("Mentés", "Speichern")}</button>
      {on("ics") && existing && !slot.cancelled && (
        <Export p={p} t={t} slot={slot} />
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
