import { list, stamp } from "./model.mjs";
import { occurrences, shiftDay } from "./planning.mjs";

export const weekStart = (day) =>
  shiftDay(day, -((new Date(day).getUTCDay() + 6) % 7));
export const minutesFor = (d, a) =>
  a.minutes || d.settings["plan-" + a.parent]?.minutes || 60;
export const clock = (m) =>
  String(Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
export const minute = (time) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export function schedule(d, from, to, now = Date.now()) {
  const events = list(d.places).flatMap((p) =>
    occurrences(d, p, shiftDay(from, -1), to, true).map((a) => ({
      ...a,
      place: p.hu,
    })),
  );
  for (const v of [...list(d.visits), d.active]) {
    if (!v || (v.end && stamp(v.end) < from) || stamp(v.start) >= to) continue;
    events.push({
      ...v,
      when: stamp(v.start),
      finished: !!v.end,
      current: !v.end,
    });
  }
  for (const a of events) {
    a.begin = +new Date(a.when);
    a.until =
      a.end ??
      Math.max(a.current ? now : 0, a.begin + minutesFor(d, a) * 60000);
  }
  return events.sort((a, b) => a.begin - b.begin);
}
export const overlaps = (a, b) =>
  !a.exception && !b.exception && a.begin < b.until && b.begin < a.until;
export function conflicts(d, slot) {
  const day = slot.at.slice(0, 10),
    begin = +new Date(slot.at);
  if (!Number.isFinite(begin)) return [];
  const until = begin + minutesFor(d, slot) * 60000;
  return schedule(d, day, shiftDay(stamp(until).slice(0, 10), 1)).filter(
    (a) => (!slot.key || slot.key !== a.key) && overlaps(a, { begin, until }),
  );
}
export function gaps(
  events,
  day,
  start = 360,
  need = 60,
  buffer = 0,
  now = Date.now(),
) {
  const midnight = +new Date(day + "T00:00"),
    next = +new Date(shiftDay(day, 1) + "T00:00");
  const result = [];
  let cursor = Math.max(
    +new Date(day + "T" + clock(start)),
    Math.ceil(now / 60000) * 60000,
  );
  function add(end) {
    if (end - cursor >= need * 60000)
      result.push({
        at: stamp(cursor),
        end: end === next ? "24:00" : stamp(end).slice(11),
      });
  }
  for (const event of events) {
    if (
      event.exception ||
      event.until + buffer * 60000 <= midnight ||
      event.begin - buffer * 60000 >= next
    )
      continue;
    add(event.begin - buffer * 60000);
    cursor = Math.max(cursor, event.until + buffer * 60000);
  }
  add(next);
  return result;
}
