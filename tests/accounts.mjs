import assert from "node:assert/strict";
import { blank, merge, validate } from "../src/model.mjs";
import {
  cost,
  stats,
  monthly,
  rememberTerms,
  amount,
  search,
  enabled,
} from "../src/accounts.mjs";
const d = blank();
const start = +new Date("2026-03-01T10:00");
d.places.p = { hu: "Minta", id: "p", next: "2026-03-01T10:00", interval: 7 };
d.rooms.r = { id: "r", hu: "Konyha", parent: "p" };
d.settings["plan-p"] = { rate: 1550, minutes: 120 };
const v = (d.visits.v = {
  id: "v",
  place: "Minta",
  parent: "p",
  start,
  end: start + 7200000,
  breaks: [[start, start + 1800000]],
  rooms: [
    {
      id: "r",
      hu: "Konyha",
      tasks: [{ hu: "Törlés" }],
      spans: [[start, start + 1500000]],
    },
  ],
  slot: "p@initial@2026-03-01T10:00",
});
rememberTerms(d, v);
assert.equal(amount(d, v), 2325);
assert.equal(cost({ fixed: true, rate: 1540 }, null), 1540);
assert.equal(stats(d, "p").rooms[0].average, 1500000);
assert.equal(stats(d, "p").average, 5400000);
assert.equal(search(d, "torles")[0], v);
d.settings["plan-p"].rate = 2000;
assert.equal(amount(d, v), 2325);
let m = monthly(d, "2026-03", "2026-03-01");
assert.equal(m.planned, 4);
assert.equal(m.future, 16000);
assert.equal(m.open, 2325);
d.payments.v.paid = true;
d.payments.v.km100 = 1204;
d.payments.v.travel = 35;
d.expenses.test = { date: "2026-03-04", cents: 1050 };
d.settings["feature-expenses"] = { off: true };
assert(!enabled(d, "expenses"));
const copy = structuredClone(d);
copy.settings["feature-expenses"].off = false;
m = monthly(validate(merge(d, copy, d)), "2026-03", "2026-03-31");
assert.deepEqual(
  [m.spent, m.paid, m.open, m.km100, m.travel, m.planned],
  [1050, 2325, 0, 1204, 35, 0],
);
assert.equal(monthly(d, "2026-04", "2026-03-01").paid, 0);
console.log(
  "Amounts, plans, previous prices, travel, expenses, search and settings OK",
);
const prior = blank();
prior.settings["plan-x"] = { minutes: 40, rate: null };
const oldJob = { id: "old", parent: "x", start: 0, end: 3600000, breaks: [] };
rememberTerms(prior, oldJob);
prior.settings["plan-x"] = { rate: 1550, minutes: 60 };
rememberTerms(prior, oldJob);
prior.settings["plan-x"] = { rate: 2700, minutes: 75 };
assert.equal(amount(prior, oldJob), 1550);
assert.equal(prior.payments.old.terms.minutes, 40);
