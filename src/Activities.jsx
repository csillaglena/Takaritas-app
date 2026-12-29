import React from "react";
import { CalendarCheck, ChevronRight, Plus, Pencil } from "lucide-react";
import {
  activityRows,
  activityRoom,
  suggestions,
  windowTask,
} from "./activities.mjs";
import { list, paused } from "./model.mjs";

const title = (t) => t("Időszakos tevékenységek", "Regelmäßige Tätigkeiten");
function label(row, t) {
  const { state, from, until } = row;
  const format = (day) =>
    new Date(day + "T12:00").toLocaleDateString(t("hu-HU", "de-AT"), {
      month: "short",
      day: "numeric",
    });
  const text = {
    done: t("Kész", "Erledigt"),
    late: t("Határidő lejárt", "Überfällig"),
    today: t("Ma esedékes", "Heute fällig"),
    week: t("A héten esedékes", "Diese Woche fällig"),
    later: t("Később", "Später"),
  }[state];
  return (
    text +
    (until
      ? " · " + format(from) + " – " + format(until)
      : ["week", "later"].includes(state)
        ? " · " + format(from)
        : "")
  );
}
export function ActivityPanel({ ctx, p, live, enter }) {
  const { d, t, today, open, name } = ctx;
  const rows = activityRows(d, p.id, today).filter(
    (r) => r.state !== "later" && r.state !== "done",
  );
  return (
    <section className="activity-panel">
      <button
        className="full row"
        onClick={() => open({ kind: "activities", pid: p.id })}
      >
        <CalendarCheck />
        {title(t)}
        <ChevronRight />
      </button>
      {rows.map((row) => (
        <button
          key={row.task.id}
          className="event full"
          disabled={!!live && paused(d.active)}
          onClick={() =>
            live && row.live
              ? enter(row.room)
              : open({ kind: "activities", pid: p.id })
          }
        >
          <span>
            {name(row.task)}
            <small className={row.state === "late" ? "danger" : undefined}>
              {label(row, t)}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </section>
  );
}
export function Activities({ ctx, pid }) {
  const { t, d, open, today, name } = ctx;
  const rows = activityRows(d, pid, today);
  const room = activityRoom(d, pid);
  const existing = list(d.rooms, pid).flatMap((r) => list(d.tasks, r.id));
  function editor(task, preset) {
    open({
      kind: "entry",
      k: "tasks",
      parent: task?.parent || room.id,
      r: task,
      activityPid: pid,
      preset,
    });
  }
  return (
    <>
      <h2>{title(t)}</h2>
      <p>{d.places[pid]?.hu}</p>
      {rows.map((row) => (
        <button
          key={row.task.id}
          className="event full"
          onClick={() => editor(row.task)}
        >
          <span>
            {name(row.task)}
            <small>{label(row, t)}</small>
          </span>
          <Pencil />
        </button>
      ))}
      <button className="primary full" onClick={() => editor()}>
        <Plus />
        {t("Saját tevékenység", "Eigene Tätigkeit")}
      </button>
      <h3>{t("Válassz feladatot", "Aufgabe wählen")}</h3>
      <small>
        {t(
          "Mentés előtt beállíthatod a gyakoriságot.",
          "Vor dem Speichern die Häufigkeit festlegen.",
        )}
      </small>
      {suggestions.map((preset, i) => {
        const [hu, de] = preset;
        const found = existing.find(
          (a) => a.hu === hu || a.de === de || (i === 0 && windowTask(a)),
        );
        if (found && rows.some((row) => row.task.id === found.id)) return null;
        return (
          <button
            className="event full"
            key={hu}
            onClick={() => editor(found, preset)}
          >
            {found ? <Pencil /> : <Plus />}
            {t(hu, de)}
          </button>
        );
      })}
    </>
  );
}
