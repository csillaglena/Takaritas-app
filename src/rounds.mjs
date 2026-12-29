import { weekStart, schedule } from "./availability.mjs";
import { ALTERNATE_PLUS_WEEKEND, shiftDay } from "./planning.mjs";
import { list } from "./model.mjs";

export const colors = [
  "#2060c0",
  "#c05500",
  "#673cc3",
  "#08774d",
  "#bb3274",
  "#08647a",
  "#8a4b18",
  "#566714",
];
export function preferences(d, p) {
  const name = p.hu.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const office = /\b(buro|buero|iroda)\b/.test(name);
  const practice = /\b(praxis|rendelo)\b/.test(name);
  const color = office
    ? 0
    : practice
      ? 1
      : p.interval === ALTERNATE_PLUS_WEEKEND
        ? 2
        : p.interval === 2
          ? 3
          : p.interval === -17
            ? 4
            : undefined;
  return {
    color,
    start: practice ? "20:00" : "19:00",
    flex: office || practice,
    ...d.settings["calendar-" + p.id],
  };
}
export function weekTasks(d, day) {
  const start = weekStart(day),
    end = shiftDay(start, 7);
  const events = schedule(d, start, end).filter(
    (a) => !a.exception && a.when >= start && a.when < end,
  );
  return list(d.places)
    .filter((p) => preferences(d, p).flex)
    .map((p) => {
      const jobs = events.filter((a) => a.parent === p.id);
      return {
        p,
        job:
          jobs.find((a) => a.finished) ||
          jobs.find((a) => a.current) ||
          jobs[0],
      };
    });
}
export function evening(d, day) {
  const order = d.settings["round-" + day] || [];
  const rank = (a) =>
    order.includes(a.key) ? order.indexOf(a.key) : order.length;
  return schedule(d, day, shiftDay(day, 1))
    .filter(
      (a) =>
        a.when.startsWith(day) &&
        a.when.slice(11) >= "17:00" &&
        !a.exception &&
        !a.finished &&
        !a.current,
    )
    .sort((a, b) => rank(a) - rank(b));
}
