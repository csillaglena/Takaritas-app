import assert from "node:assert/strict";
import { blank } from "../src/model.mjs";
import {
  occurrences,
  weeklyDays,
  firstDay,
  ALTERNATE_PLUS_WEEKEND,
  LONG_WEEKEND,
  shiftDay,
} from "../src/planning.mjs";
import { conflicts, gaps, schedule, weekStart } from "../src/availability.mjs";
import { monthly } from "../src/accounts.mjs";
process.env.TZ = "Europe/Vienna";
const d = blank(),
  monday = "2026-03-23";
for (const [interval, day] of weeklyDays) {
  const slots = occurrences(
    d,
    { id: "a", interval, next: monday + "T19:00" },
    monday,
    "2026-04-06",
  );
  assert.equal(slots.length, 2);
  assert.equal(slots[0].at, firstDay(interval, monday) + "T19:00");
  assert(slots.every((s) => new Date(s.at).getDay() === day));
}
d.places.a = { id: "a", interval: 2, next: "2026-03-24T18:00" };
d.places.b = { id: "b", interval: LONG_WEEKEND, next: monday + "T21:00" };
d.places.c = { id: "c", interval: -17, next: monday + "T09:00" };
d.settings["plan-c"] = { minutes: 90, rate: 2000 };
const days = (start) =>
  schedule(d, start, shiftDay(start, 7))
    .filter((a) => a.parent === "a" && a.when >= start)
    .map((a) => new Date(a.when).getDay());
assert.deepEqual(days(monday), [2, 4, 6]);
assert.deepEqual(days("2026-03-30"), [1, 3, 5, 0]);
const sunday = "2026-04-05";
assert.equal(weekStart(sunday), "2026-03-30");
const all = schedule(d, sunday, "2026-04-06");
assert.deepEqual(gaps(all, sunday, 360, 90, 15, 0), [
  { at: sunday + "T06:00", end: "08:45" },
  { at: sunday + "T10:45", end: "17:45" },
  { at: sunday + "T19:15", end: "20:45" },
  { at: sunday + "T22:15", end: "24:00" },
]);
assert.equal(conflicts(d, { at: sunday + "T08:30", minutes: 60 }).length, 1);
assert.equal(conflicts(d, { at: sunday + "T10:30", minutes: 60 }).length, 0);
const slot = all.find((a) => a.parent === "c");
d.appointments[slot.key] = {
  id: slot.key,
  key: slot.key,
  parent: "c",
  original: slot.at,
  at: slot.at,
  series: "initial",
  cancelled: true,
};
assert.equal(conflicts(d, { at: sunday + "T09:00" }).length, 0);
assert.equal(
  occurrences(d, d.places.c, sunday, "2026-04-14")[0].at,
  "2026-04-12T09:00",
);
d.appointments.x = {
  key: "x",
  parent: "c",
  at: "2026-04-04T23:45",
  extra: true,
  minutes: 120,
};
assert.equal(
  gaps(schedule(d, sunday, "2026-04-06"), sunday, 0, 60, 0, 0)[0].at,
  sunday + "T01:45",
);
assert.equal(monthly(d, "2026-04", monday).future, 13000);
console.log(
  "Weekly patterns, Sunday exceptions, conflicts, gaps, midnight and travel OK",
);

const combined = blank();
const place = (combined.places.mix = {
  id: "mix",
  interval: ALTERNATE_PLUS_WEEKEND,
  next: "2026-03-24T21:00",
});
const series = (a, b) => occurrences(combined, place, a, b);
const fortnight = series("2026-03-23", "2026-04-06");
assert.deepEqual(
  fortnight.map((a) => a.at),
  [
    "03-24",
    "03-26",
    "03-27",
    "03-28",
    "03-29",
    "03-30",
    "04-01",
    "04-03",
    "04-04",
    "04-05",
  ].map((s) => "2026-" + s + "T21:00"),
);
assert.deepEqual(series("2026-04-01", "2026-04-06"), fortnight.slice(6));
combined.settings["plan-mix"] = { fixed: true, rate: 2000 };
assert.equal(monthly(combined, "2026-03", "2026-03-23").future, 12000);
const both = fortnight[3];
combined.appointments[both.key] = {
  ...both,
  id: both.key,
  series: "initial",
  cancelled: true,
};
assert.equal(monthly(combined, "2026-03", "2026-03-23").future, 10000);
assert.deepEqual(series("2026-03-29", "2026-04-06"), fortnight.slice(4));
console.log(
  "Combined fortnight, DST, no duplicates, cancellation and forecast OK",
);
