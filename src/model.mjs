export const id = () => crypto.randomUUID();
export function blank() {
  return {
    schema: 1,
    epoch: "first",
    places: {},
    rooms: {},
    tasks: {},
    notes: {},
    visits: {},
    active: null,
    conflicts: {},
    appointments: {},
    templates: {},
    supplies: {},
    contacts: {},
    keys: {},
    attachments: {},
    phrases: {},
    payments: {},
    expenses: {},
    settings: {},
  };
}
const object = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
export function validate(x) {
  if (
    !object(x) ||
    x.schema !== 1 ||
    typeof x.epoch !== "string" ||
    Object.keys(blank()).some((k) => object(blank()[k]) && !object(x[k]))
  )
    throw Error();
  for (const k of ["places", "rooms", "tasks", "notes"])
    for (const r of Object.values(x[k]))
      if (typeof r.hu !== "string" || !r.id) throw Error();
  for (const v of [...Object.values(x.visits), ...(x.active ? [x.active] : [])])
    if (
      !v.id ||
      !Number.isFinite(v.start) ||
      !Array.isArray(v.rooms) ||
      !v.rooms.every((r) => Array.isArray(r.tasks) && Array.isArray(r.spans)) ||
      !Array.isArray(v.breaks)
    )
      throw Error();
  return x;
}
export const equal = (a, b) =>
  a === b ||
  (object(a) &&
    object(b) &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]))) ||
  (Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((v, i) => equal(v, b[i])));
// A concurrent edit of the same record is kept as a selectable alternative.
export function merge(base, local, remote) {
  if (equal(base, local)) return remote;
  if (equal(base, remote)) return local;
  let out = structuredClone(remote);
  function conflict(k, key, value) {
    out.conflicts[id()] = { k, key, value: value ?? null, time: Date.now() };
  }
  if (local.epoch !== remote.epoch) {
    conflict("backup", "", local);
    return out;
  }
  for (const k of Object.keys(blank()).filter((k) => object(blank()[k]))) {
    for (const key of new Set([
      ...Object.keys(base[k]),
      ...Object.keys(local[k]),
    ])) {
      let a = base[k][key],
        b = local[k][key],
        c = remote[k][key];
      if (equal(a, b) || equal(b, c)) continue;
      if (!equal(a, c)) {
        conflict(k, key, b);
        continue;
      }
      if (b === undefined) delete out[k][key];
      else out[k][key] = b;
    }
  }
  if (
    !equal(base.active, local.active) &&
    !equal(local.active, remote.active)
  ) {
    if (equal(base.active, remote.active)) out.active = local.active;
    else conflict("active", "", local.active);
  }
  return out;
}
export const list = (map, parent) =>
  Object.values(map)
    .filter((a) => parent === undefined || a.parent === parent)
    .sort((a, b) => a.order - b.order);
export const sum = (spans, t) =>
  spans.reduce((s, [a, b]) => s + Math.max(0, Math.min(b ?? t, t) - a), 0);
export function stop(v, t) {
  for (let r of v.rooms) {
    let s = r.spans.at(-1);
    if (s && s[1] == null) s[1] = t;
  }
}
export const paused = (v) => !!v.breaks.length && v.breaks.at(-1)[1] == null;
export function finish(v, t) {
  stop(v, t);
  v.end = t;
  if (paused(v)) v.breaks.at(-1)[1] = t;
  for (let arr of [v.breaks, ...v.rooms.map((r) => r.spans)]) {
    for (let span of arr) {
      span[0] = Math.min(span[0], t);
      span[1] = Math.min(span[1], t);
    }
  }
}
export const pad = (n) => String(n).padStart(2, "0");
export function stamp(t) {
  let d = new Date(t);
  return (
    d.getFullYear() +
    "-" +
    pad(d.getMonth() + 1) +
    "-" +
    pad(d.getDate()) +
    "T" +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes())
  );
}
export const duration = (ms, sec = false) =>
  pad(Math.floor(ms / 3600000)) +
  ":" +
  pad(Math.floor(ms / 60000) % 60) +
  (sec ? ":" + pad(Math.floor(ms / 1000) % 60) : "");
export const net = (v, t = v.end) =>
  Math.max(0, t - v.start - sum(v.breaks, t));
export const dict = {
  fürdőszoba: "Badezimmer",
  konyha: "Küche",
  wc: "WC",
  hálószoba: "Schlafzimmer",
  nappali: "Wohnzimmer",
  folyosó: "Flur",
  előszoba: "Vorzimmer",
  lépcsőház: "Treppenhaus",
  iroda: "Büro",
  erkély: "Balkon",
  gyerekszoba: "Kinderzimmer",
  ablakmosás: "Fenster putzen",
  portörlés: "Staub wischen",
  porszívózás: "Staubsaugen",
  felmosás: "Boden wischen",
  tükör: "Spiegel",
  mosdó: "Waschbecken",
  "szemetes ürítése": "Mülleimer leeren",
  ágyneműcsere: "Bettwäsche wechseln",
  takarítás: "Reinigung",
  vízkőoldás: "Entkalken",
  fertőtlenítés: "Desinfektion",
  seprés: "Kehren",
  mosogatás: "Geschirr spülen",
  szivacs: "Schwamm",
  tisztítószer: "Reinigungsmittel",
  ablaktisztítás: "Fenster reinigen",
};
export const lookup = (hu) => dict[hu.trim().toLowerCase()] || "";
