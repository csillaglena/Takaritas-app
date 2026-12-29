import { id, list, stamp, pad, lookup } from "./model.mjs";

export const dayOf = (time) => stamp(time).slice(0, 10);
export const isoDay = (d) => d.toISOString().slice(0, 10);
export const shiftDay = (day, count) =>
  isoDay(new Date(Date.parse(day) + count * 86400000));
export function shiftMonth(day, n) {
  const d = new Date(day);
  const original = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(d);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  d.setUTCDate(Math.min(original, last.getUTCDate()));
  return isoDay(d);
}
function easter(y) {
  // Gregorian computus (Meeus/Jones/Butcher).
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451);
  const v = h + l - 7 * m + 114;
  return y + "-" + pad(Math.floor(v / 31)) + "-" + pad(1 + (v % 31));
}
export function holidays(y) {
  const days = {};
  for (const [date, hu, de] of [
    ["01-01", "Újév", "Neujahr"],
    ["01-06", "Vízkereszt", "Heilige Drei Könige"],
    [1, "Húsvéthétfő", "Ostermontag"],
    ["05-01", "Állami ünnep", "Staatsfeiertag"],
    [39, "Áldozócsütörtök", "Christi Himmelfahrt"],
    [50, "Pünkösdhétfő", "Pfingstmontag"],
    [60, "Úrnapja", "Fronleichnam"],
    ["08-15", "Nagyboldogasszony", "Mariä Himmelfahrt"],
    ["10-26", "Osztrák nemzeti ünnep", "Nationalfeiertag"],
    ["11-01", "Mindenszentek", "Allerheiligen"],
    ["12-08", "Szeplőtelen fogantatás", "Mariä Empfängnis"],
    ["12-25", "Karácsony", "Christtag"],
    ["12-26", "Karácsony másnapja", "Stefanitag"],
  ])
    days[
      typeof date === "number" ? shiftDay(easter(y), date) : y + "-" + date
    ] = [hu, de];
  return days;
}

export const WEEKEND = -2,
  LONG_WEEKEND = -3,
  ALTERNATE_PLUS_WEEKEND = -4;
// Single-day weekly rules use Monday through Sunday in menu order.
export const weeklyDays = [
  [-11, 1, "Hétfőnként", "Montags"],
  [-12, 2, "Keddenként", "Dienstags"],
  [-13, 3, "Szerdánként", "Mittwochs"],
  [-14, 4, "Csütörtökönként", "Donnerstags"],
  [-15, 5, "Péntekenként", "Freitags"],
  [-16, 6, "Szombatonként", "Samstags"],
  [-17, 0, "Vasárnaponként", "Sonntags"],
];
const weekdayRules = new Map([
  ...weeklyDays.map(([key, day]) => [key, [day]]),
  [WEEKEND, [6, 0]],
  [LONG_WEEKEND, [5, 6, 0]],
]);
export function matchesDay(interval, day) {
  const days = weekdayRules.get(Number(interval));
  return !days || days.includes(new Date(day).getUTCDay());
}
export function firstDay(interval, day) {
  for (let i = 0; i < 7; i++) {
    const candidate = shiftDay(day, i);
    if (matchesDay(interval, candidate)) return candidate;
  }
}

// A move belongs to the original slot, even if it falls in a different month.
export function occurrences(d, p, from, until, history = false) {
  const result = [],
    taken = new Set();
  for (const v of [...list(d.visits, p.id), d.active]) {
    if (v?.parent === p.id && v.slot) taken.add(v.slot);
  }
  function append(slot) {
    const { key, original, at, cancelled } = slot;
    const changed = at !== original || cancelled;
    if (history && changed && original >= from && original < until)
      result.push({ ...slot, when: original, exception: true });
    if (!cancelled && !taken.has(key) && at >= from && at < until)
      result.push({ ...slot, when: at });
  }
  if (p.next) {
    const anchor = p.next.slice(0, 10),
      time = p.next.slice(10);
    const combined = Number(p.interval) === ALTERNATE_PLUS_WEEKEND;
    const step =
      combined || weekdayRules.has(Number(p.interval))
        ? 1
        : [-1, 1, 2, 7, 14, 21, 28].includes(Number(p.interval))
          ? Number(p.interval)
          : 0;
    let i =
      step > 0
        ? Math.max(
            0,
            Math.floor(
              (Date.parse(from.slice(0, 10)) - Date.parse(anchor)) /
                (step * 86400000),
            ),
          )
        : 0;
    if (step === -1)
      i = Math.max(
        0,
        (+from.slice(0, 4) - +anchor.slice(0, 4)) * 12 +
          Number(from.slice(5, 7)) -
          Number(anchor.slice(5, 7)),
      );
    for (; ; i++) {
      const date =
        step === -1 ? shiftMonth(anchor, i) : shiftDay(anchor, step * i);
      const at = date + time;
      if (at >= until) break;
      // i counts calendar days from the series start, even in later months.
      if (
        combined
          ? i % 2 !== 0 && !matchesDay(LONG_WEEKEND, date)
          : !matchesDay(p.interval, date)
      )
        continue;
      const key = p.id + "@" + (p.series || "initial") + "@" + at;
      if (at >= from && !d.appointments[key])
        append({ key, parent: p.id, original: at, at });
      if (!step) break;
    }
  }
  for (const ex of list(d.appointments, p.id)) {
    if (ex.extra || ex.series === (p.series || "initial")) append(ex);
    else if (history && ex.original >= from && ex.original < until)
      result.push({
        ...ex,
        when: ex.original,
        exception: true,
        archived: true,
      });
  }
  return result.sort((a, b) => a.when.localeCompare(b.when));
}
export function nextSlot(d, p, today) {
  const candidates = occurrences(d, p, today, shiftDay(today, 370));
  if (candidates.length) return candidates[0];
  // A distant first appointment or explicitly scheduled exception.
  const later = [p.next, ...list(d.appointments, p.id).map((a) => a.at)]
    .filter((a) => a >= shiftDay(today, 370))
    .sort();
  for (const at of later) {
    const future = occurrences(
      d,
      p,
      at.slice(0, 10),
      shiftDay(at.slice(0, 10), 32),
    );
    if (future.length) return future[0];
  }
}
export function pickSlot(d, p, time) {
  const today = dayOf(time);
  return occurrences(d, p, today, shiftDay(today, 1)).sort(
    (a, b) =>
      Math.abs(+new Date(a.at) - time) - Math.abs(+new Date(b.at) - time),
  )[0]?.key;
}

// Use completed visits only. Skipping a task never postpones its deadline.
export function taskWindow(d, room, task) {
  let last = task.lastCleaned || "";
  for (const visit of list(d.visits, room.parent)) {
    const item = visit.rooms
      .find((r) => r.id === room.id)
      ?.tasks.find((a) => a.id === task.id);
    if (item?.done && !item.skipped) {
      const date = dayOf(visit.start);
      if (date > last) last = date;
    }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(last) || !Number.isFinite(Date.parse(last)))
    return null;
  return { last, from: shiftDay(last, 45), until: shiftMonth(last, 2) };
}
export function dueTasks(d, room, today) {
  if (!room) return [];
  const history = list(d.visits, room.parent).sort((a, b) => b.start - a.start);
  const latest = new Map();
  for (const v of history) {
    for (const task of v.rooms.find((r) => r.id === room.id)?.tasks || []) {
      if (!latest.has(task.id) && (task.done || task.skipped))
        latest.set(task.id, { day: dayOf(v.start), skipped: task.skipped });
    }
  }
  return list(d.tasks, room.id).filter((task) => {
    if (task.frequency === "periodic") {
      const range = taskWindow(d, room, task);
      return !range || today >= range.from;
    }
    const previous = latest.get(task.id);
    if (previous?.skipped) return true;
    if (task.frequency === "once") return task.day === today;
    const last =
      task.lastCleaned && task.lastCleaned > (previous?.day || "")
        ? task.lastCleaned
        : previous?.day;
    if (!last) return true;
    if (task.frequency === "week") return today >= shiftDay(last, 7);
    if (task.frequency === "month") return today >= shiftMonth(last, 1);
    return true;
  });
}
export function closeOnce(d, visit) {
  for (const room of visit.rooms)
    for (const task of room.tasks) {
      if (task.frequency === "once" && !task.skipped) delete d.tasks[task.id];
    }
}

const washroomTasks = [
  "WC fertőtlenítése",
  "Mosdó tisztítása",
  "Tükör tisztítása",
  "Szappan feltöltése",
  "WC-papír pótlása",
  "Szemetesek ürítése",
  "Felmosás",
];
const homeRooms = [
  ["Előszoba", "Porszívózás", "Felmosás"],
  ["Konyha", "Konyhapult áttörlése", "Mosogató tisztítása", "Felmosás"],
  [
    "Fürdőszoba",
    "Mosdó tisztítása",
    "Tükör tisztítása",
    "WC fertőtlenítése",
    "Felmosás",
  ],
  ["Nappali", "Portörlés", "Porszívózás"],
  ["Hálószoba", "Ágyneműcsere", "Porszívózás"],
];
const presets = [
  ["flat", "Lakás", "Wohnung", homeRooms],
  [
    "house",
    "Ház",
    "Haus",
    [
      ...homeRooms,
      ["Étkező", "Asztal áttörlése", "Székek áttörlése", "Felmosás"],
      ["Lépcső", "Lépcső seprése", "Korlát áttörlése", "Lépcső felmosása"],
      ["Terasz", "Seprés", "Asztal áttörlése"],
    ],
  ],
  [
    "office",
    "Iroda",
    "Büro",
    [
      ["Iroda", "Íróasztalok áttörlése", "Papírkosarak ürítése", "Porszívózás"],
      ["Teakonyha", "Konyhapult áttörlése", "Mosogatás", "Felmosás"],
      [
        "WC",
        "WC fertőtlenítése",
        "Szappan feltöltése",
        "WC-papír pótlása",
        "Felmosás",
      ],
    ],
  ],
  [
    "stairs",
    "Lépcsőház",
    "Stiegenhaus",
    [
      ["Bejárat", "Lábtörlő kirázása", "Üvegajtó tisztítása"],
      ["Lépcső", "Lépcső seprése", "Korlát áttörlése", "Lépcső felmosása"],
      ["Lift", "Tükör tisztítása", "Felmosás"],
    ],
  ],
  [
    "restaurant",
    "Étterem",
    "Restaurant",
    [
      [
        "Első rész",
        "Asztalok áttörlése",
        "Székek áttörlése",
        "Seprés",
        "Felmosás",
      ],
      [
        "Hátsó rész",
        "Asztalok áttörlése",
        "Székek áttörlése",
        "Seprés",
        "Felmosás",
      ],
      ["Női WC", ...washroomTasks],
      ["Férfi WC", ...washroomTasks],
    ],
  ],
  [
    "practice",
    "Praxis",
    "Praxis",
    [
      ["Recepció", "Portörlés", "Kilincsek fertőtlenítése", "Felmosás"],
      ["Váróterem", "Székek áttörlése", "Szemetesek ürítése", "Felmosás"],
      [
        "Kezelőhelyiség",
        "Mosdó tisztítása",
        "Kilincsek fertőtlenítése",
        "Felmosás",
      ],
      ["WC", ...washroomTasks],
    ],
  ],
];
export function templates(d) {
  const map = {};
  for (const [key, hu, de, rooms] of presets)
    map[key] = {
      id: key,
      hu,
      de,
      rooms: rooms.map(([hu, ...tasks]) => ({ hu, tasks })),
    };
  return Object.values({ ...map, ...d.templates }).filter((a) => !a.hidden);
}
export function insertRoom(x, parent, source, tasks) {
  const room = {
    id: id(),
    parent,
    hu: source.hu,
    de: source.de || lookup(source.hu),
    order: list(x.rooms, parent).length,
  };
  x.rooms[room.id] = room;
  const items = tasks.map((task, order) => {
    const { hu, de, frequency } =
      typeof task === "string" ? { hu: task } : task;
    const item = {
      id: id(),
      parent: room.id,
      order,
      hu,
      de: de || lookup(hu),
      frequency: frequency || "all",
    };
    x.tasks[item.id] = item;
    return item;
  });
  if (x.active?.parent === parent)
    x.active.rooms.push({ ...room, spans: [], tasks: items });
  return room;
}
export function applyTemplate(x, parent, key) {
  const tpl = templates(x).find((a) => a.id === key);
  if (tpl)
    for (const room of tpl.rooms) insertRoom(x, parent, room, room.tasks);
}
export function copyRoom(x, r, target) {
  if (!x.places[target] || target === r.parent) return;
  return insertRoom(
    x,
    target,
    r,
    list(x.tasks, r.id).filter((a) => a.frequency !== "once"),
  );
}
export function packing(d, places) {
  const groups = new Map();
  for (const p of places) {
    for (const item of list(d.supplies, p.id)) {
      const key = item.hu.trim().toLocaleLowerCase("hu");
      if (!groups.has(key)) groups.set(key, { ...item, items: [], places: [] });
      const g = groups.get(key);
      g.items.push(item);
      if (!g.places.includes(p.hu)) g.places.push(p.hu);
    }
  }
  return [...groups.values()];
}

export function calendarFile(p, slot, now = Date.now()) {
  const escape = (s) =>
    s
      .replaceAll("\\", "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/[,;]/g, "\\$&");
  const utc = (t) =>
    new Date(t)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d+Z/, "Z");
  const enc = new TextEncoder();
  const fold = (s) => {
    let row = "",
      length = 0;
    for (const char of s) {
      const size = enc.encode(char).length;
      if (length + size > 75) {
        row += "\r\n ";
        length = 1;
      }
      row += char;
      length += size;
    }
    return row;
  };
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ragyogo//Work//HU",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + slot.key.replaceAll("@", "-") + "@ragyogo.local",
    "DTSTAMP:" + utc(now),
    "DTSTART:" + utc(slot.at),
    "DURATION:PT" + (slot.minutes || 60) + "M",
    "SUMMARY:" + escape(p.hu),
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + escape(p.hu),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
