import { list, net, sum, stamp } from "./model.mjs";
import { occurrences, shiftMonth, dayOf } from "./planning.mjs";

export const enabled = (d, key) => d?.settings["feature-" + key]?.off !== true;
export const plan = (d, pid) => d.settings["plan-" + pid] || {};
export function rateFor(d, v) {
  const current = plan(d, v.parent),
    saved = d.payments[v.id]?.terms;
  if (!saved) return current;
  return saved.rate == null
    ? { ...saved, rate: current.rate, fixed: current.fixed }
    : saved;
}
export function rememberTerms(d, v) {
  const terms = rateFor(d, v);
  if (
    terms.rate != null ||
    terms.minutes ||
    Object.values(terms.rooms || {}).some(Boolean)
  ) {
    d.payments[v.id] = {
      id: v.id,
      ...d.payments[v.id],
      terms: structuredClone(terms),
    };
  }
}
export function cost(terms, ms) {
  if (terms.rate == null) return null;
  if (terms.fixed) return terms.rate;
  return ms == null ? null : Math.round((terms.rate * ms) / 3600000);
}
export const amount = (d, v) =>
  d.payments[v.id]?.override ?? cost(rateFor(d, v), net(v));
export const avg = (a) =>
  a.length ? Math.round(a.reduce((n, x) => n + x, 0) / a.length) : null;
export function stats(d, pid) {
  const history = list(d.visits, pid);
  const rooms = list(d.rooms, pid).map((r) => {
    const times = history.flatMap((v) => {
      const item = v.rooms.find((a) => a.id === r.id);
      return item?.spans.length ? [sum(item.spans, v.end)] : [];
    });
    return { room: r, average: avg(times), count: times.length };
  });
  return {
    rooms,
    average: avg(history.map((v) => net(v))),
    count: history.length,
  };
}
export function monthly(d, month, today) {
  const from = month + "-01",
    to = shiftMonth(from, 1);
  const visits = list(d.visits)
    .filter((v) => stamp(v.start).startsWith(month))
    .sort((a, b) => b.start - a.start);
  const expenses = list(d.expenses)
    .filter((a) => a.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
  let paid = 0,
    open = 0,
    future = 0,
    missing = 0,
    km100 = 0,
    travel = 0,
    planned = 0;
  for (const v of visits) {
    const pay = d.payments[v.id],
      value = amount(d, v);
    if (value == null) missing++;
    else if (pay?.paid) paid += value;
    else open += value;
    km100 += pay?.km100 || 0;
    travel += pay?.travel || 0;
  }
  const start = from > today ? from : today;
  for (const p of list(d.places)) {
    const slots = start < to ? occurrences(d, p, start, to) : [];
    const count = slots.length;
    if (!count) continue;
    const terms = plan(d, p.id);
    const ms = terms.minutes
      ? terms.minutes * 60000
      : avg(list(d.visits, p.id).map((netValue) => net(netValue)));
    for (const slot of slots) {
      const value = cost(terms, slot.minutes ? slot.minutes * 60000 : ms);
      if (value == null) missing++;
      else future += value;
    }
    planned += count;
  }
  if (d.active && dayOf(d.active.start).startsWith(month)) {
    const terms = rateFor(d, d.active);
    const value = cost(
      terms,
      terms.minutes ? terms.minutes * 60000 : stats(d, d.active.parent).average,
    );
    if (value == null) missing++;
    else future += value;
    planned++;
  }
  return {
    paid,
    open,
    future,
    missing,
    km100,
    travel,
    planned,
    visits,
    expenses,
    spent: expenses.reduce((n, e) => n + e.cents, 0),
  };
}
export const fold = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("ß", "ss");
export function search(d, q) {
  const query = fold(q.trim());
  if (!query) return [];
  const match = (r) =>
    [r.hu, r.de, r.place].some((s) => fold(s).includes(query));
  const notes = list(d.notes).filter(match);
  const visits = list(d.visits)
    .filter(
      (v) =>
        match(v) ||
        stamp(v.start).includes(query) ||
        v.rooms.some((r) => match(r) || r.tasks.some(match)),
    )
    .sort((a, b) => b.start - a.start);
  return [...notes, ...visits];
}
