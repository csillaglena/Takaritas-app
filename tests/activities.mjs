import assert from "node:assert/strict";
import { blank, validate } from "../src/model.mjs";
import {
  activityRows,
  seedWindows,
  windowTargets,
} from "../src/activities.mjs";
import { dueTasks } from "../src/planning.mjs";
const d = blank();
for (const id of ["a", "b", "c"]) d.places[id] = { id, hu: id };
assert.deepEqual(await windowTargets(d), []);
d.rooms.room = { id: "room", parent: "b", hu: "Előtér" };
d.tasks.glass = {
  id: "glass",
  parent: "room",
  hu: "Ablakok tisztítása",
  frequency: "periodic",
};
d.active = { parent: "a", id: "v", start: Date.now(), rooms: [], breaks: [] };
const pairs = [
  ["a", "a"],
  ["b", "b"],
];
seedWindows(d, pairs);
seedWindows(d, pairs);
assert.equal(Object.keys(d.tasks).length, 2);
assert.equal(d.active.rooms[0].tasks.length, 1);
assert.equal(activityRows(d, "c", "2027-01-04").length, 0);
const room = d.rooms["activities-a"];
const t = d.tasks["glass-a"];
t.lastCleaned = "2026-11-25";
const status = (day) => activityRows(d, "a", day)[0].state;
assert.equal(status("2027-01-03"), "later");
assert.equal(status("2027-01-04"), "week");
assert.equal(status("2027-01-09"), "today");
assert.equal(status("2027-01-26"), "late");
assert.equal(dueTasks(d, room, "2027-01-08").length, 0);
assert.equal(dueTasks(d, room, "2027-01-09").length, 1);
d.active.rooms[0].tasks[0].done = true;
assert.equal(status("2027-01-09"), "done");
validate(d);
delete d.tasks[t.id];
seedWindows(d, pairs);
assert.ok(!d.tasks[t.id]);
