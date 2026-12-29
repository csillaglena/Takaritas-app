import { list } from "./model.mjs";
import { taskWindow, shiftDay, shiftMonth } from "./planning.mjs";
import { weekStart } from "./availability.mjs";

export const suggestions = [
  ["Ablakpucolás", "Fenster putzen", "periodic"],
  ["Szemétkihordás", "Müll hinausbringen", "all"],
  ["Nagyterem takarítása", "Großen Saal reinigen", "week"],
  ["Pókhálók ellenőrzése", "Auf Spinnweben prüfen", "week"],
  ["Pókhálózás", "Spinnweben entfernen", "month"],
  ["Ablakpárkány törlése", "Fensterbank abwischen", "all"],
  ["Radiátorok tisztítása", "Heizkörper reinigen", "month"],
  ["Lámpaburák portalanítása", "Lampenschirme abstauben", "month"],
];
const clean = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
export function windowTask(task) {
  return [task.hu, task.de].some((s) =>
    /ablak(ok)?(pucol|mos|tisztit)|fenster(putzen|reinigen|reinigung)/.test(
      clean(s),
    ),
  );
}
export function activityRoom(d, pid) {
  return (
    list(d.rooms, pid).find(
      (r) =>
        r.activityRoom ||
        [
          "idoszakosfeladatok",
          "idoszakosmunkak",
          "idoszakostevekenysegek",
        ].includes(clean(r.hu)),
    ) || {
      id: "activities-" + pid,
      parent: pid,
      activityRoom: true,
      hu: "Időszakos tevékenységek",
      de: "Regelmäßige Tätigkeiten",
      order: list(d.rooms, pid).length,
    }
  );
}
export function ensureRoom(d, pid) {
  const room = activityRoom(d, pid);
  d.rooms[room.id] ??= room;
  if (d.active?.parent === pid && !d.active.rooms.some((r) => r.id === room.id))
    d.active.rooms.push({ ...room, spans: [], tasks: [] });
  return room;
}
export function activityRows(d, pid, today) {
  const rows = [];
  const sunday = shiftDay(weekStart(today), 6);
  for (const room of list(d.rooms, pid)) {
    for (const task of list(d.tasks, room.id)) {
      if (
        !room.activityRoom &&
        !task.activity &&
        !["week", "month", "periodic"].includes(task.frequency)
      )
        continue;
      if (task.frequency === "once" && task.day !== today) continue;
      const range = taskWindow(d, room, task);
      const last = range?.last;
      let from = today,
        until;
      if (last) {
        if (task.frequency === "periodic") {
          from = range.from;
          until = range.until;
        }
        if (task.frequency === "week") from = shiftDay(last, 7);
        if (task.frequency === "month") from = shiftMonth(last, 1);
      }
      const live =
        d.active?.parent === pid &&
        d.active.rooms
          .find((r) => r.id === room.id)
          ?.tasks.find((a) => a.id === task.id);
      const state = live?.done
        ? "done"
        : until && until < today
          ? "late"
          : from <= today
            ? "today"
            : from <= sunday
              ? "week"
              : "later";
      rows.push({ task, room, state, from, until, live });
    }
  }
  return rows.sort((a, b) => a.from.localeCompare(b.from));
}
// Local-only matching of the two known site labels and spelling variants.
// No contact data or place names are sent to a service.
const known = new Set([
  "80bea876da7b045a38c079dddeacab8e3dd6d93c76814a320d942cd8eb5d1299",
  "0b1b534a91cce1b652c83bd056ec44c3635944a5cbce4b5724737ab6425b52ad",
  "7521d9c2f6560c0318f552525d48fef3bafb53825913aa6b08b728d3db4342ef",
  "dca3c06ed28a56302ce8279ed21f6850afbeed62cf6c82e53ef9acdd3326d2e6",
  "dcc6eb09f202374c36ff29fcfbc665bb0cb7ce73383189e61abd703c0353aae5",
  "9561ceb5bcc27a771620cfc7506dc7ba0126407f71d443182f9f22bfcabc14a1",
]);
export async function windowTargets(d) {
  const targets = [];
  for (const p of list(d.places)) {
    if (d.settings["window-init-" + p.id]) continue;
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(clean(p.hu)),
    );
    if (
      known.has(
        Array.from(new Uint8Array(bytes), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join(""),
      )
    )
      targets.push([p.id, p.hu]);
  }
  return targets;
}
export function seedWindows(d, targets) {
  for (const [pid, label] of targets) {
    const marker = "window-init-" + pid;
    if (d.settings[marker] || d.places[pid]?.hu !== label) continue;
    d.settings[marker] = { id: marker, parent: pid, value: true };
    if (list(d.rooms, pid).some((r) => list(d.tasks, r.id).some(windowTask)))
      continue;
    const room = ensureRoom(d, pid),
      id = "glass-" + pid;
    const task = (d.tasks[id] = {
      id,
      parent: room.id,
      hu: suggestions[0][0],
      de: suggestions[0][1],
      frequency: "periodic",
      activity: true,
      order: list(d.tasks, room.id).length,
    });
    if (d.active?.parent === pid) {
      const active = d.active.rooms.find((r) => r.id === room.id);
      active.tasks.push({ ...task });
      active.done = false;
    }
  }
}
