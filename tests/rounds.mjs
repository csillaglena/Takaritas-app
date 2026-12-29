import assert from "node:assert/strict";
import { blank } from "../src/model.mjs";
import { weekTasks, preferences, evening } from "../src/rounds.mjs";
const d = blank();
const fri = "2027-01-01",
  sat = "2027-01-02";
for (const [id, hu, next, interval] of [
  ["a", "Büro", fri + "T19:00", 0],
  ["b", "Praxis", sat + "T20:00", 0],
  ["c", "Test C", fri + "T21:00", -4],
  ["d", "Test D", fri + "T22:00", 2],
]) {
  d.places[id] = { id, hu, next, interval };
}
assert.deepEqual(
  Object.values(d.places).map((p) => preferences(d, p).color),
  [0, 1, 2, 3],
);
assert.deepEqual(
  weekTasks(d, "2026-12-28").map((x) => x.job.when),
  [fri + "T19:00", sat + "T20:00"],
);
assert.ok(weekTasks(d, "2027-01-04").every((x) => !x.job));
const jobs = evening(d, fri);
assert.deepEqual(
  jobs.map((x) => x.parent),
  ["a", "c", "d"],
);
d.settings["round-" + fri] = jobs.map((x) => x.key).reverse();
assert.deepEqual(
  evening(d, fri).map((x) => x.parent),
  ["d", "c", "a"],
);
const start = +new Date(fri + "T19:00");
d.visits.v = {
  id: "v",
  parent: "a",
  start,
  end: start + 3600000,
  slot: jobs[0].key,
};
assert.ok(weekTasks(d, sat)[0].job.finished);
assert.deepEqual(
  evening(d, fri).map((x) => x.parent),
  ["d", "c"],
);
assert.equal(evening(d, sat)[0].parent, "b");
