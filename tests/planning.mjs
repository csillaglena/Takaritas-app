import assert from "node:assert/strict";
import { blank, validate, merge, finish } from "../src/model.mjs";
import {
  WEEKEND,
  LONG_WEEKEND,
  firstDay,
  shiftMonth,
  shiftDay,
  nextSlot,
  pickSlot,
  occurrences,
  holidays,
  applyTemplate,
  copyRoom,
  packing,
  calendarFile,
  templates,
  closeOnce,
  dueTasks,
  taskWindow,
} from "../src/planning.mjs";
process.env.TZ = "Europe/Vienna";
const db = blank(),
  p = (db.places.p = {
    id: "p",
    hu: "Minta, épület; ű",
    next: "2026-03-24T08:30",
    interval: 7,
  });
const dates = (interval, from = "2026-03-24", until = "2026-04-06") =>
  occurrences(db, { ...p, interval }, from, until).map((a) => a.at);
assert.deepEqual(dates(2, "2026-03-27", "2026-04-02"), [
  "2026-03-28T08:30",
  "2026-03-30T08:30",
  "2026-04-01T08:30",
]);
assert.deepEqual(dates(LONG_WEEKEND), [
  "2026-03-27T08:30",
  "2026-03-28T08:30",
  "2026-03-29T08:30",
  "2026-04-03T08:30",
  "2026-04-04T08:30",
  "2026-04-05T08:30",
]);
assert.deepEqual(dates(WEEKEND), [
  "2026-03-28T08:30",
  "2026-03-29T08:30",
  "2026-04-04T08:30",
  "2026-04-05T08:30",
]);
assert.equal(firstDay(WEEKEND, "2026-03-27"), "2026-03-28");
assert.equal(firstDay(LONG_WEEKEND, "2026-03-29"), "2026-03-29");
const slots = () => occurrences(db, p, "2026-03-01", "2026-05-01");
assert.equal(slots().length, 6);
assert.equal(slots()[1].at, "2026-03-31T08:30");
assert.equal(shiftMonth("2024-01-31", 1), "2024-02-29");
assert.equal(shiftDay("2026-03-29", 1), "2026-03-30");
assert.equal(nextSlot(db, p, "2026-04-01").at, "2026-04-07T08:30");
assert.equal(
  occurrences(db, { ...p, interval: 14 }, "2026-03-25", "2026-04-30").length,
  2,
);
assert.deepEqual(
  occurrences(
    db,
    { ...p, interval: -1, next: "2027-01-31T07:00" },
    "2027-01-01",
    "2027-04-01",
  ).map((a) => a.at),
  ["2027-01-31T07:00", "2027-02-28T07:00", "2027-03-31T07:00"],
);
const [one, two, three] = slots();
db.appointments[one.key] = {
  ...one,
  id: one.key,
  series: "initial",
  at: "2026-04-01T10:30",
  reason: "Betegség",
};
db.appointments[two.key] = {
  ...two,
  id: two.key,
  series: "initial",
  cancelled: true,
};
assert.equal(occurrences(db, p, "2026-03-01", "2026-04-01").length, 0);
assert.equal(occurrences(db, p, "2026-03-01", "2026-04-01", true).length, 2);
assert.equal(slots()[0].at, "2026-04-01T10:30");
assert.equal(slots()[1].at, three.at);
assert.equal(pickSlot(db, p, +new Date("2026-04-01T11:00")), one.key);
db.active = { parent: p.id, slot: one.key };
assert.equal(nextSlot(db, p, "2026-03-10").key, three.key);
db.active = null;
for (const [date, label] of [
  ["2026-04-06", "Ostermontag"],
  ["2026-05-14", "Christi Himmelfahrt"],
  ["2026-05-25", "Pfingstmontag"],
  ["2026-06-04", "Fronleichnam"],
  ["2026-10-26", "Nationalfeiertag"],
])
  assert.equal(holidays(2026)[date][1], label);
assert.equal(Object.keys(holidays(2027)).length, 13);
const file = calendarFile(p, two);
assert(file.includes("DTSTART:20260331T063000Z"));
assert(file.includes("TRIGGER:-PT30M"));
assert(file.includes("SUMMARY:Minta\\, épület\\; ű"));
assert(
  calendarFile({ ...p, hu: "Ő".repeat(160) }, one)
    .split("\r\n")
    .every((l) => Buffer.byteLength(l) <= 75),
);
assert.equal(templates(db).length, 6);
const demo = blank();
const homeNames = [
  "Vorzimmer",
  "Küche",
  "Badezimmer",
  "Wohnzimmer",
  "Schlafzimmer",
];
for (const [key, names] of [
  ["flat", homeNames],
  ["house", [...homeNames, "Esszimmer", "Stiege", "Terrasse"]],
  [
    "restaurant",
    ["Vorderer Bereich", "Hinterer Bereich", "Damen-WC", "Herren-WC"],
  ],
  ["practice", ["Rezeption", "Wartezimmer", "Behandlungsraum", "WC"]],
]) {
  applyTemplate(demo, key, key);
  const rooms = Object.values(demo.rooms).filter((r) => r.parent === key);
  assert.deepEqual(
    rooms.map((r) => r.de),
    names,
  );
  for (const room of rooms) {
    const tasks = Object.values(demo.tasks).filter((t) => t.parent === room.id);
    assert(tasks.length && tasks.every((t) => t.de && t.hu));
  }
}
applyTemplate(db, "p", "flat");
const r = Object.values(db.rooms)[0],
  task = Object.values(db.tasks)[0];
task.frequency = "week";
const once = (db.tasks.once = {
  id: "once",
  parent: r.id,
  frequency: "once",
  hu: "Extra",
  day: "2026-03-24",
});
const visit = (db.visits.test = {
  id: "test",
  start: +new Date("2026-03-24T08:30"),
  parent: "p",
  rooms: [
    {
      id: r.id,
      spans: [],
      tasks: [
        { ...task, done: true },
        { ...once, skipped: true },
      ],
    },
  ],
  breaks: [],
});
finish(visit, visit.start + 3600000);
closeOnce(db, visit);
const due = (day, item) => dueTasks(db, r, day).some((a) => a.id === item.id);
assert(!due("2026-03-30", task));
assert(due("2026-03-31", task));
assert(due("2026-03-31", once));
task.frequency = "month";
assert(!due("2026-04-23", task));
assert(due("2026-04-24", task));
db.places.q = { id: "q", hu: "Másik" };
const copied = copyRoom(db, r, "q");
assert.notEqual(copied.id, r.id);
const copiedTasks = Object.values(db.tasks).filter(
  (a) => a.parent === copied.id,
);
assert.equal(copiedTasks.length, 2);
assert.notEqual(copiedTasks[0].id, task.id);
assert.equal(copiedTasks[0].frequency, "month");
closeOnce(db, { rooms: [{ tasks: [{ ...once, done: true }] }] });
assert(!db.tasks.once);
db.supplies.a = { parent: "p", hu: "Szivacs" };
db.supplies.b = { parent: "q", hu: "szivacs" };
assert.equal(packing(db, Object.values(db.places)).length, 1);
const json = JSON.parse(JSON.stringify(db));
assert.deepEqual(validate(json), json);
const local = structuredClone(json),
  remote = structuredClone(json);
local.supplies.b.packed = "2026-03-24";
remote.appointments[two.key].reason = "Utazás";
const after = merge(json, local, remote);
assert.equal(after.supplies.b.packed, "2026-03-24");
assert.equal(after.appointments[two.key].reason, "Utazás");
assert.deepEqual(after.visits, json.visits);
console.log(
  "Planning, holidays, DST, packing, templates, tasks, backup and merge OK",
);

{
  const data = blank(),
    room = { id: "front", parent: "first" };
  const task = (data.tasks.glass = {
    id: "glass",
    parent: room.id,
    frequency: "periodic",
  });
  const due = (day) => dueTasks(data, room, day).length;
  assert.equal(due("2027-01-01"), 1);
  task.lastCleaned = "2027-01-31";
  assert.equal(due("2027-03-16"), 0);
  assert.equal(due("2027-03-17"), 1);
  function record(parent, date, done, skipped) {
    return {
      parent,
      start: +new Date(date + "T21:00"),
      rooms: [{ id: room.id, tasks: [{ ...task, done, skipped }] }],
    };
  }
  data.visits.other = record("second", "2027-03-18", true, false);
  data.visits.miss = record("first", "2027-03-20", false, true);
  assert.equal(due("2027-04-01"), 1);
  data.visits.cleaned = record("first", "2027-04-02", true, false);
  assert.equal(due("2027-05-16"), 0);
  assert.equal(due("2027-05-17"), 1);
  assert.deepEqual(taskWindow(data, room, task), {
    last: "2027-04-02",
    from: "2027-05-17",
    until: "2027-06-02",
  });
}
