import React, { useState, useEffect, useRef } from "react";
import {
  MapPin,
  Phone,
  KeyRound,
  ShoppingBasket,
  Camera,
  Mic,
  Volume2,
  ClipboardCheck,
  Pencil,
  Trash2,
  Copy,
  Languages,
  FileText,
  BookOpen,
  Plus,
  ChevronRight,
} from "lucide-react";
import { list, id, lookup, dict, equal, net, duration } from "./model.mjs";
import { sheet } from "./report.mjs";
import "./office.css";

const closing = [
  ["Ablakok", "Fenster"],
  ["Lámpák", "Licht"],
  ["Riasztó", "Alarmanlage"],
  ["Ajtó", "Tür"],
];
const defaults = [
  ["10 percet késem.", "Ich komme 10 Minuten später."],
  ["Elfogyott a tisztítószer.", "Das Reinigungsmittel ist aufgebraucht."],
  [
    "Végeztem, mindent bezártam.",
    "Ich bin fertig und habe alles abgeschlossen.",
  ],
  ["Mikor jöhetek legközelebb?", "Wann darf ich das nächste Mal kommen?"],
];
const presets = defaults.map(([hu, de], i) => ({ id: "default" + i, hu, de }));
const phrases = (d) => [
  ...presets.filter((p) => !d.phrases[p.id]),
  ...list(d.phrases).filter((p) => !p.hidden),
];
const fields = (e) =>
  Object.fromEntries(
    [...new FormData(e.currentTarget)].map(([k, v]) => [k, v.trim()]),
  );
const removeOK = (t) => confirm(t("Biztosan törlöd?", "Wirklich löschen?"));
const launch = (open, page, pid, extra = {}) =>
  open({ kind: "office", page, pid, ...extra });
const phoneLink = (s) => "tel:" + s.replace(/[^0-9+]/g, "");
const photoSize = (d) =>
  list(d.attachments).reduce((n, r) => n + r.src.length, 0);
const limit = 4000000;
function Check({ children, ...props }) {
  return (
    <label className="office-check">
      <input type="checkbox" {...props} />
      {children}
    </label>
  );
}
function Menu({ rows, on }) {
  rows = rows.filter(([Icon]) =>
    on(
      Icon === Languages
        ? "translate"
        : Icon === BookOpen
          ? "phrases"
          : Icon === ShoppingBasket
            ? "stock"
            : "keys",
    ),
  );
  if (!rows.length) return null;
  return (
    <section className="tool-list">
      {rows.map(([Icon, title, fn]) => (
        <button type="button" className="full row" key={title} onClick={fn}>
          <Icon />
          <span>{title}</span>
          <ChevronRight />
        </button>
      ))}
    </section>
  );
}
export function OfficeTools({ ctx: { t, open, d, on }, messages = false }) {
  const comm = [
    [
      Languages,
      t("Német üzenet fordítása", "Nachricht ins Ungarische übersetzen"),
      () => launch(open, "translate"),
    ],
    [
      BookOpen,
      t("Német mondatok", "Deutsche Sätze"),
      () => launch(open, "phrases"),
    ],
  ];
  return (
    <Menu
      on={on}
      rows={
        messages
          ? comm
          : [
              [
                ShoppingBasket,
                t("Bevásárlólista", "Einkaufsliste") +
                  " · " +
                  list(d.settings).filter((a) => a.stock && !a.done).length,
                () => launch(open, "stock"),
              ],
              [
                KeyRound,
                t("Nálam lévő kulcsok", "Schlüssel bei mir") +
                  " · " +
                  list(d.keys).filter((a) => !a.returned).length,
                () => launch(open, "keys"),
              ],
              ...comm,
            ]
      }
    />
  );
}
export function PlaceInfo({ ctx: { d, t, open, name, on }, pid, rid }) {
  const c = d.contacts[pid],
    show = (page) => launch(open, page, pid);
  return (
    <>
      {on("notice") && c?.hu && (
        <div className="permanent">
          <ClipboardCheck />
          <div>
            <b>{t("Fontos", "Wichtig")}</b>
            <div>{name(c)}</div>
          </div>
        </div>
      )}
      {!rid &&
        ["info", "notice", "closing", "keys", "stock", "cover"].some(on) && (
          <section className="office-actions">
            {on("info") && c?.address && (
              <a
                href={
                  "https://maps.apple.com/?daddr=" +
                  encodeURIComponent(c.address)
                }
                target="_blank"
                rel="noreferrer"
              >
                <MapPin />
                {c.address}
              </a>
            )}
            {on("info") &&
              (c?.phone ? (
                <a href={phoneLink(c.phone)}>
                  <Phone />
                  {c.contact} {c.phone}
                </a>
              ) : (
                c?.contact && <b>{c.contact}</b>
              ))}
            <div>
              {[
                [Pencil, t("Adatok", "Details"), "info"],
                [KeyRound, t("Kulcsok", "Schlüssel"), "keys"],
                [ShoppingBasket, t("Beszerzés", "Einkauf"), "stock"],
                [FileText, t("Helyettesítés", "Vertretung"), "cover"],
              ]
                .filter(([, , page]) =>
                  page === "info"
                    ? ["info", "notice", "closing"].some(on)
                    : on(page),
                )
                .map(([Icon, label, page]) => (
                  <button key={page} onClick={() => show(page)}>
                    <Icon />
                    {label}
                  </button>
                ))}
            </div>
          </section>
        )}
    </>
  );
}
function Info({ ctx: { d, t, edit, close, on }, pid }) {
  const c = d.contacts[pid];
  function save(e) {
    e.preventDefault();
    const f = { ...c, ...fields(e) };
    if (
      c &&
      ["contact", "address", "phone", "hu"].some((k) => c[k] && !f[k]) &&
      !removeOK(t)
    )
      return;
    const data = {
      ...f,
      id: pid,
      checks: on("closing")
        ? closing.map((_, i) => e.currentTarget.elements["c" + i].checked)
        : c?.checks,
      de: (c?.hu !== f.hu && c?.de === f.de ? "" : f.de) || lookup(f.hu) || "",
    };
    edit((x) => {
      if (!equal(x.contacts[pid], c))
        x.conflicts[id()] = {
          k: "contacts",
          key: pid,
          value: data,
          time: Date.now(),
        };
      else x.contacts[pid] = data;
    });
    close();
  }
  return (
    <form onSubmit={save}>
      <h2>{d.places[pid]?.hu}</h2>
      {on("info") &&
        [
          ["address", "Cím", "Adresse"],
          ["contact", "Kapcsolattartó", "Kontaktperson"],
          ["phone", "Telefonszám", "Telefonnummer"],
        ].map(([k, h, g]) => (
          <label key={k}>
            {t(h, g)}
            <input
              name={k}
              type={k === "phone" ? "tel" : "text"}
              pattern={k === "phone" ? "[+0-9 .\\(\\)\\-]+" : undefined}
              maxLength="200"
              defaultValue={c?.[k]}
            />
          </label>
        ))}
      {on("notice") && (
        <>
          <label>
            {t("Állandó tudnivalók", "Wichtige Hinweise")} · HU
            <textarea name="hu" maxLength="800" defaultValue={c?.hu} />
          </label>
          <label>
            Deutsch
            <textarea name="de" maxLength="1200" defaultValue={c?.de} />
          </label>
          <small>
            {t(
              "Bizalmas adatot ne írj a fordítandó szövegbe.",
              "Keine vertraulichen Angaben in Übersetzungstexte eintragen.",
            )}
          </small>
        </>
      )}
      {on("closing") && (
        <>
          <h3>{t("Záráskor ellenőrizd", "Vor dem Abschließen prüfen")}</h3>
          {closing.map((pair, i) => (
            <Check
              key={i}
              name={"c" + i}
              defaultChecked={c?.checks?.[i] ?? true}
            >
              {t(...pair)}
            </Check>
          ))}
        </>
      )}
      <button className="primary full">{t("Mentés", "Speichern")}</button>
    </form>
  );
}
export function Closing({ ctx: { d, t, edit }, v }) {
  const checks = d.contacts[v.parent]?.checks;
  if (checks && !checks.some(Boolean)) return null;
  return (
    <fieldset>
      <legend>{t("Zárás előtt", "Vor dem Abschließen")}</legend>
      {closing.map((pair, i) =>
        checks?.[i] === false ? null : (
          <Check
            key={i}
            checked={!!v.checked?.[i]}
            onChange={(e) => {
              const value = e.target.checked;
              edit((x) => {
                if (x.active?.id === v.id) (x.active.checked ??= {})[i] = value;
              });
            }}
          >
            {t(...pair)}
          </Check>
        ),
      )}
    </fieldset>
  );
}
function Records({ ctx: { d, t, edit, today, name }, pid, stock }) {
  const [editing, set] = useState(null),
    [all, see] = useState(false);
  const group = stock ? "settings" : "keys",
    items = list(d[group], pid).filter((r) => !stock || r.stock),
    done = (r) => (stock ? r.done : r.returned);
  const visible = items
    .filter((a) => all || !done(a))
    .sort((a, b) => Number(!!done(a)) - Number(!!done(b)));
  const places = list(d.places);
  function save(e) {
    e.preventDefault();
    let f = fields(e);
    if (stock && !f.hu) return;
    if (!stock && f.returned && f.returned < f.received)
      return alert(t("Ellenőrizd a dátumokat!", "Bitte Daten prüfen!"));
    const key = editing.id || id(),
      record = {
        ...editing,
        ...f,
        id: key,
        stock,
        parent: pid || f.parent,
        order: editing.order ?? Date.now(),
      };
    if (stock)
      record.de =
        (editing.hu !== f.hu && editing.de === f.de ? "" : f.de) ||
        lookup(f.hu) ||
        "";
    edit((x) => {
      if (!equal(x[group][key], editing.id ? editing : undefined))
        x.conflicts[id()] = { k: group, key, value: record, time: Date.now() };
      else x[group][key] = record;
    });
    set(null);
  }
  const title = stock
    ? t("Bevásárlólista", "Einkaufsliste")
    : t("Kulcsnyilvántartás", "Schlüsselverzeichnis");
  return (
    <>
      <h2>{title}</h2>
      {pid && <p>{d.places[pid]?.hu}</p>}
      {editing ? (
        <form onSubmit={save}>
          {!pid && (
            <label>
              {t("Munkahely", "Arbeitsort")}
              <select name="parent" required defaultValue={editing.parent}>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.hu}
                  </option>
                ))}
              </select>
            </label>
          )}
          {stock ? (
            <>
              <label>
                {t("Fogyóban", "Wird knapp")} · HU
                <input
                  required
                  name="hu"
                  defaultValue={editing.hu}
                  maxLength="140"
                />
              </label>
              <label>
                Deutsch
                <input name="de" defaultValue={editing.de} maxLength="180" />
              </label>
            </>
          ) : (
            <>
              <label>
                {t("Kulcs megnevezése", "Bezeichnung")}
                <input
                  name="label"
                  required
                  defaultValue={editing.label || t("Bejárat", "Eingang")}
                  maxLength="90"
                />
              </label>
              <label>
                {t("Átvétel", "Erhalten")}
                <input
                  type="date"
                  name="received"
                  max={today}
                  defaultValue={editing.received || today}
                  required
                />
              </label>
              <label>
                {t("Visszaadás", "Zurückgegeben")}
                <input
                  type="date"
                  name="returned"
                  max={today}
                  defaultValue={editing.returned}
                />
              </label>
            </>
          )}
          <button className="primary full">{t("Mentés", "Speichern")}</button>
          {editing.id && (
            <button
              type="button"
              className="full danger"
              onClick={() => {
                if (removeOK(t)) {
                  edit((x) => {
                    delete x[group][editing.id];
                  });
                  set(null);
                }
              }}
            >
              <Trash2 />
              {t("Törlés", "Löschen")}
            </button>
          )}
        </form>
      ) : (
        <>
          {visible.map((r) => (
            <div key={r.id} className="office-record">
              <div className="row">
                <b>{stock ? name(r) : r.label}</b>
                <button
                  aria-label={t("Szerkesztés", "Bearbeiten")}
                  onClick={() => set(r)}
                >
                  <Pencil />
                </button>
              </div>
              {!pid && <div>{d.places[r.parent]?.hu}</div>}
              {!stock && (
                <small>
                  {t("Átvétel", "Erhalten")} · {r.received}
                  {r.returned &&
                    " · " + t("Visszaadás", "Rückgabe") + " " + r.returned}
                </small>
              )}
              <button
                className="soft full"
                onClick={() => {
                  if (
                    !stock &&
                    !confirm(
                      t(
                        "Módosítod a visszaadás dátumát?",
                        "Rückgabedatum ändern?",
                      ),
                    )
                  )
                    return;
                  edit((x) => {
                    const a = x[group][r.id];
                    if (a) {
                      if (stock) a.done = !r.done;
                      else a.returned = r.returned ? "" : today;
                    }
                  });
                }}
              >
                {done(r)
                  ? t("Visszavonás", "Rückgängig")
                  : stock
                    ? t("Megvettem", "Gekauft")
                    : t("Ma visszaadtam", "Heute zurückgegeben")}
              </button>
            </div>
          ))}
          {!visible.length && (
            <p>
              {stock
                ? t("Nincs vásárolnivaló.", "Keine Einkäufe offen.")
                : t("Nincs nálad kulcs.", "Keine Schlüssel bei dir.")}
            </p>
          )}
          {places.length ? (
            <button className="primary full" onClick={() => set({})}>
              <Plus />
              {stock
                ? t("Új tétel", "Neuer Artikel")
                : t("Új kulcs", "Neuer Schlüssel")}
            </button>
          ) : (
            <p>
              {t(
                "Előbb adj hozzá munkahelyet.",
                "Zuerst einen Arbeitsort anlegen.",
              )}
            </p>
          )}
          {items.some(done) && (
            <button className="full" onClick={() => see(!all)}>
              {all
                ? t("Csak aktív", "Nur aktive")
                : t("Előzmények megjelenítése", "Verlauf anzeigen")}
            </button>
          )}
        </>
      )}
    </>
  );
}
export function Photos({ ctx: { t, open, d }, parent, compact }) {
  const count = list(d.attachments, parent).length;
  return (
    <button
      type="button"
      className={compact ? "icon" : "soft full"}
      aria-label={t("Fotók", "Fotos") + " · " + count}
      onClick={() => launch(open, "photos", null, { parent })}
    >
      <Camera />
      {!compact && t("Fotók", "Fotos")}
      {compact ? count || "" : " · " + count}
    </button>
  );
}
async function smallImage(file) {
  const image = new Image(),
    url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    for (const width of [1280, 960, 720, 480]) {
      const scale = Math.min(
        1,
        width / Math.max(image.naturalWidth, image.naturalHeight),
      );
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas
        .getContext("2d")
        .drawImage(image, 0, 0, canvas.width, canvas.height);
      const src = canvas.toDataURL("image/jpeg", 0.72);
      if (src.startsWith("data:image/jpeg;base64,") && src.length < 220000)
        return src;
    }
    throw Error();
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function Gallery({ ctx: { t, d, edit, name }, parent }) {
  const [busy, set] = useState(false),
    owner = d.rooms[parent] ||
      d.notes[parent] || { hu: d.expenses[parent]?.title };
  async function add(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    set(true);
    try {
      const src = await smallImage(file),
        key = id();
      await edit((x) => {
        if (!x.rooms[parent] && !x.notes[parent] && !x.expenses[parent]) return;
        if (photoSize(x) + src.length > limit)
          return alert(
            t(
              "Betelt a fotókeret. Készíts mentést, majd törölj régi képet.",
              "Fotolimit erreicht. Erst sichern, dann alte Bilder löschen.",
            ),
          );
        x.attachments[key] = { id: key, parent, src, order: Date.now() };
      });
    } catch {
      alert(
        t(
          "Nem olvasható kép. Próbálj JPG-t vagy PNG-t.",
          "Bild nicht lesbar. Bitte JPG oder PNG wählen.",
        ),
      );
    } finally {
      set(false);
    }
  }
  return (
    <>
      <h2>{t("Fotók", "Fotos")}</h2>
      <p>{name(owner)}</p>
      <label className="soft file">
        <Camera />
        {busy
          ? t("Kicsinyítés…", "Verkleinern…")
          : t("Fotó hozzáadása", "Foto hinzufügen")}
        <input
          hidden
          style={{ display: "none" }}
          type="file"
          accept="image/*"
          disabled={busy || !owner}
          onChange={add}
        />
      </label>
      <small>
        {t("Fotókeret a teljes naplóhoz", "Fotolimit im gesamten Tagebuch")} ·{" "}
        {Math.round((photoSize(d) / limit) * 100)}%
      </small>
      {list(d.attachments, parent).map((a) => (
        <div key={a.id} className="office-record">
          <img className="office-photo" src={a.src} alt={name(owner)} />
          <button
            type="button"
            onClick={() => {
              if (removeOK(t))
                edit((x) => {
                  delete x.attachments[a.id];
                });
            }}
          >
            <Trash2 />
            {t("Fotó törlése", "Foto löschen")}
          </button>
        </div>
      ))}
    </>
  );
}
export function Dictate({ t }) {
  const ref = useRef(),
    [msg, set] = useState("");
  useEffect(
    () => () => {
      ref.current?.abort();
    },
    [],
  );
  function start(e) {
    const field = e.currentTarget.form.elements.hu;
    const fallback = () => {
      set(
        t(
          "Használd a billentyűzet mikrofonját magyar nyelven.",
          "Bitte das Tastaturmikrofon auf Ungarisch verwenden.",
        ),
      );
      field.focus();
    };
    try {
      const Recognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition) return fallback();
      const r = (ref.current = new Recognition());
      r.lang = "hu-HU";
      r.onresult = (ev) => {
        field.value = (field.value + " " + ev.results[0][0].transcript)
          .trim()
          .slice(0, 800);
        set("");
        field.focus();
      };
      r.onerror = fallback;
      r.onend = () => {
        ref.current = null;
        set((m) => (m === "…" ? "" : m));
      };
      r.start();
      set("…");
    } catch {
      fallback();
    }
  }
  return (
    <>
      <button type="button" className="soft full" onClick={start}>
        <Mic />
        {t("Diktálás magyarul", "Auf Ungarisch diktieren")}
      </button>
      <small>
        {msg ||
          t(
            "A böngésző online is feldolgozhatja a hangot.",
            "Der Browser kann Sprache online verarbeiten.",
          )}
      </small>
    </>
  );
}
export function Speak({ t, text }) {
  return (
    <button
      type="button"
      aria-label={t("Német felolvasás", "Deutsch vorlesen")}
      onClick={(e) => {
        const value = text ?? e.currentTarget.form.elements.de.value;
        const warn = () =>
          alert(
            t(
              "Német hang nem érhető el ezen az eszközön.",
              "Keine deutsche Stimme verfügbar.",
            ),
          );
        if (!value) return;
        if (!window.speechSynthesis) return warn();
        const u = new SpeechSynthesisUtterance(value);
        u.lang = "de-DE";
        u.rate = 0.9;
        u.onerror = (e) => {
          if (!["canceled", "interrupted"].includes(e.error)) warn();
        };
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      }}
    >
      <Volume2 />
      {!text && t("Felolvasás", "Vorlesen")}
    </button>
  );
}
function Phrases({ ctx: { t, d, edit, on } }) {
  const [current, set] = useState(null),
    [copied, mark] = useState("");
  if (current)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = fields(e);
          if (!f.de || !f.hu) return;
          const key = current.id || id();
          edit((x) => {
            x.phrases[key] = { id: key, ...f };
          });
          set(null);
        }}
      >
        <label>
          Magyar
          <textarea
            required
            name="hu"
            maxLength="800"
            defaultValue={current.hu}
          />
        </label>
        <label>
          Deutsch
          <textarea
            required
            name="de"
            maxLength="800"
            defaultValue={current.de}
          />
        </label>
        {on("speak") && <Speak t={t} />}
        <button className="primary full">{t("Mentés", "Speichern")}</button>
        {current.id && (
          <button
            type="button"
            className="full"
            onClick={() => {
              if (removeOK(t)) {
                edit((x) => {
                  x.phrases[current.id] = { id: current.id, hidden: true };
                });
                set(null);
              }
            }}
          >
            <Trash2 />
            {t("Törlés", "Löschen")}
          </button>
        )}
      </form>
    );
  return (
    <>
      <h2>{t("Német mondatok", "Deutsche Sätze")}</h2>
      <button className="soft full" onClick={() => set({})}>
        <Plus />
        {t("Új mondat", "Neuer Satz")}
      </button>
      {phrases(d).map((a) => (
        <div className="office-record" key={a.id}>
          <b>{a.de}</b>
          <div>{a.hu}</div>
          <div className="row">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(a.de);
                  mark(a.id);
                } catch {
                  prompt(t("Másold ki", "Kopieren"), a.de);
                }
              }}
            >
              <Copy />
              {copied === a.id
                ? t("Másolva", "Kopiert")
                : t("Másolás", "Kopieren")}
            </button>
            {on("speak") && <Speak text={a.de} t={t} />}
            <button
              aria-label={t("Szerkesztés", "Bearbeiten")}
              onClick={() => {
                mark("");
                set(a);
              }}
            >
              <Pencil />
            </button>
          </div>
        </div>
      ))}
    </>
  );
}
const norm = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/, "");
function Translate({ ctx: { t, d, edit, close, name, on } }) {
  const [text, write] = useState(""),
    [result, set] = useState(""),
    [status, msg] = useState(""),
    [busy, wait] = useState(false);
  const [pid, pick] = useState(list(d.places)[0]?.id || "");
  async function translate() {
    const de = text.trim();
    if (!de) return;
    const pair = phrases(d).find((a) => norm(a.de) === norm(de));
    const local =
      pair?.hu ||
      Object.entries(dict).find(([, v]) => norm(v) === norm(de))?.[0];
    if (local) {
      set(local);
      return;
    }
    if (
      !confirm(
        t(
          "Elküldöd ezt a szöveget a MyMemory fordítónak? Tárolhatja, személyes vagy bizalmas adatot ne küldj.",
          "Diesen Text an MyMemory senden? Er kann gespeichert werden. Keine persönlichen oder vertraulichen Daten senden.",
        ),
      )
    )
      return;
    wait(true);
    msg("");
    try {
      const parts = [];
      for (let pos = 0; pos < de.length;) {
        let end = Math.min(pos + 120, de.length);
        if (end < de.length) {
          const split = de.lastIndexOf(" ", end);
          if (split > pos) end = split + 1;
          else if (/[\uD800-\uDBFF]/.test(de[end - 1])) end--;
        }
        const response = await fetch(
          "https://api.mymemory.translated.net/get?langpair=de%7Chu&q=" +
            encodeURIComponent(de.slice(pos, end)),
          { signal: AbortSignal.timeout(15000) },
        );
        const data = await response.json();
        if (data.responseStatus != 200 || !data.responseData?.translatedText)
          throw Error();
        parts.push(data.responseData.translatedText);
        pos = end;
      }
      set(parts.join(" ").trim());
    } catch {
      msg(
        t(
          "A fordítás nem sikerült. Próbáld újra online, vagy írd be magyarul.",
          "Übersetzung fehlgeschlagen. Online erneut versuchen oder Ungarisch eingeben.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  function save(e) {
    e.preventDefault();
    const { room } = fields(e);
    if (!result.trim()) return;
    edit((x) => {
      if (!x.places[pid] || (room && x.rooms[room]?.parent !== pid)) return;
      const key = id(),
        a = {
          id: key,
          hu: result.trim(),
          de: text.trim(),
          parent: room || pid,
          order: Date.now(),
          done: false,
        };
      if (room) {
        a.frequency = "once";
        a.day =
          x.active?.parent === pid
            ? new Date(x.active.start).toLocaleDateString("sv-SE")
            : new Date().toLocaleDateString("sv-SE");
        x.tasks[key] = a;
        const r = x.active?.rooms.find((r) => r.id === room);
        if (r) {
          r.tasks.push(a);
          r.done = false;
        }
      } else x.notes[key] = a;
    });
    close();
  }
  return (
    <form onSubmit={save}>
      <h2>{t("Üzenetből teendő", "Nachricht als Aufgabe")}</h2>
      <label>
        Deutsch
        <textarea
          maxLength="800"
          required
          disabled={busy}
          value={text}
          onChange={(e) => {
            write(e.target.value);
            set("");
            msg("");
          }}
        />
      </label>
      <div className="row">
        <button
          type="button"
          className="soft"
          disabled={!text.trim() || busy}
          onClick={translate}
        >
          <Languages />
          {busy ? "…" : t("Fordítás magyarra", "Ins Ungarische")}
        </button>
        {on("speak") && text && <Speak t={t} text={text} />}
      </div>
      {status && <p>{status}</p>}
      <label>
        Magyar
        <textarea
          required
          value={result}
          maxLength="1200"
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {pid ? (
        <>
          <label>
            {t("Munkahely", "Arbeitsort")}
            <select value={pid} onChange={(e) => pick(e.target.value)}>
              {list(d.places).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.hu}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Teendő helye", "Aufgabe für")}
            <select key={pid} name="room">
              <option value="">
                {t("Következő alkalom · jegyzet", "Nächster Besuch · Notiz")}
              </option>
              {on("once") &&
                list(d.rooms, pid).map((r) => (
                  <option key={r.id} value={r.id}>
                    {t("Ma", "Heute")} · {name(r)}
                  </option>
                ))}
            </select>
          </label>
          <button
            disabled={busy || !result.trim() || !text.trim()}
            className="primary full"
          >
            {t("Teendő létrehozása", "Aufgabe erstellen")}
          </button>
        </>
      ) : (
        <p>
          {t(
            "Előbb adj hozzá munkahelyet.",
            "Zuerst einen Arbeitsort anlegen.",
          )}
        </p>
      )}
    </form>
  );
}
function Export({ ctx: { t, d, on }, pid, visit }) {
  const [de, set] = useState(!!visit || t(false, true)),
    [picked, choose] = useState({}),
    [busy, wait] = useState(false);
  const c = d.contacts[pid],
    lang = (hu, g) => (de ? g : hu);
  const groups = [];
  function add(key, heading, values, privateField = false) {
    const lines = values.filter(Boolean);
    if (lines.length)
      groups.push({
        key,
        heading,
        lines,
        selected: picked[key] ?? !privateField,
      });
  }
  const display = (r) => (de ? r.de || lookup(r.hu) || r.hu : r.hu);
  if (visit) {
    add("place", "Arbeitsort", [visit.place]);
    add("date", "Datum", [new Date(visit.start).toLocaleDateString("de-AT")]);
    add("time", "Arbeitszeit", [duration(net(visit), true)]);
  } else {
    add("place", lang("Munkahely", "Arbeitsort"), [d.places[pid]?.hu]);
    if (on("notice"))
      add("info", lang("Tudnivalók", "Hinweise"), [c?.hu && display(c)]);
  }
  for (const room of visit ? visit.rooms : list(d.rooms, pid)) {
    const tasks = visit
      ? room.tasks.filter((a) => a.done && !a.skipped)
      : list(d.tasks, room.id).filter((a) => a.frequency !== "once");
    if (!visit || tasks.length)
      add(
        "room" + room.id,
        display(room),
        tasks.length ? tasks.map(display) : ["—"],
      );
  }
  if (!visit) {
    if (on("info"))
      add("phone", lang("Telefonszám", "Telefon"), [c?.phone], true);
    if (on("keys"))
      add(
        "keys",
        lang("Nálam lévő kulcsok", "Schlüssel bei mir"),
        list(d.keys, pid)
          .filter((r) => !r.returned)
          .map((r) => r.label + " · " + r.received),
        true,
      );
  }
  const selectedGroups = groups
    .filter((g) => g.selected)
    .map((g) => ({
      ...g,
      lines: g.lines.filter((s, i) => picked[g.key + ":" + i] !== false),
    }))
    .filter((g) => g.lines.length);
  const title = visit
    ? "Arbeitsbericht"
    : lang("Helyettesítő lap", "Vertretungsplan");
  return (
    <>
      <h2>{title}</h2>
      {!visit && (
        <select
          aria-label={t("PDF nyelve", "PDF-Sprache")}
          value={de ? "DE" : "HU"}
          onChange={(e) => set(e.target.value === "DE")}
        >
          <option>HU</option>
          <option>DE</option>
        </select>
      )}
      <p>
        {t(
          "Csak a bejelölt részek kerülnek a PDF-be. Ellenőrizd a szöveget és a fordítást.",
          "Nur markierte Teile erscheinen im PDF. Bitte Text und Übersetzung prüfen.",
        )}
      </p>
      {groups.map((g) => (
        <div className="office-record" key={g.key}>
          <Check
            checked={g.selected}
            onChange={() => choose({ ...picked, [g.key]: !g.selected })}
          >
            {g.heading}
          </Check>
          {g.selected &&
            g.lines.map((s, i) =>
              g.key.startsWith("room") && s !== "—" ? (
                <div key={i} style={{ paddingLeft: 20 }}>
                  <Check
                    checked={picked[g.key + ":" + i] !== false}
                    onChange={(e) =>
                      choose({ ...picked, [g.key + ":" + i]: e.target.checked })
                    }
                  >
                    {s}
                  </Check>
                </div>
              ) : (
                <div key={i}>{s}</div>
              ),
            )}
        </div>
      ))}
      <button
        className="primary full"
        disabled={busy || !selectedGroups.length}
        onClick={async () => {
          wait(true);
          try {
            await sheet(
              title,
              selectedGroups,
              visit ? "Arbeitsbericht" : de ? "Vertretung" : "Helyettesites",
            );
          } catch {
            alert(
              t(
                "Nem sikerült elkészíteni a PDF-et.",
                "PDF konnte nicht erstellt werden.",
              ),
            );
          } finally {
            wait(false);
          }
        }}
      >
        <FileText />
        {t("PDF letöltése", "PDF herunterladen")}
      </button>
    </>
  );
}
export function Office({ ctx, modal }) {
  const { page, pid, parent, vid } = modal;
  switch (page) {
    case "info":
      return <Info ctx={ctx} pid={pid} />;
    case "stock":
    case "keys":
      return <Records ctx={ctx} pid={pid} stock={page === "stock"} />;
    case "photos":
      return <Gallery ctx={ctx} parent={parent} />;
    case "translate":
      return <Translate ctx={ctx} />;
    case "phrases":
      return <Phrases ctx={ctx} />;
    case "cover":
      return <Export ctx={ctx} pid={pid} />;
    case "report":
      return (
        ctx.d.visits[vid] && <Export ctx={ctx} visit={ctx.d.visits[vid]} />
      );
  }
}
