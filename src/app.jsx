import { Activities, ActivityPanel } from "./Activities.jsx";
import { ensureRoom, windowTargets, seedWindows } from "./activities.mjs";
import { Links, Balance } from "./Balance.jsx";
import { enabled, rememberTerms } from "./accounts.mjs";
import { Gallery } from "./Office.jsx";
import {
  Office,
  OfficeTools,
  PlaceInfo,
  Closing,
  Photos,
  Dictate,
  Speak,
} from "./Office.jsx";
import React, { useEffect as effect, useState as state, useRef } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  House,
  Sparkles,
  BriefcaseBusiness,
  CalendarDays,
  Ellipsis,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Plus,
  ChevronRight,
  ChevronLeft,
  Pencil,
  Trash2,
  X,
  Check,
  Pause,
  Play,
  Square,
  CloudCheck,
  CloudOff,
  RefreshCw,
  Download,
  Upload,
  LogOut,
  ShieldCheck,
  ArrowUp,
  ArrowDown,
  Undo2,
  Clock3,
  Globe,
} from "lucide-react";
import {
  id,
  validate,
  list,
  sum,
  stop,
  paused,
  finish,
  stamp,
  duration,
  net,
  lookup,
  equal,
} from "./model.mjs";
import { store } from "./store.mjs";
import { pdf, report, download } from "./report.mjs";
import "./style.css";
import {
  Today,
  NextStop,
  Planner,
  PlaceTools,
  PlaceFields,
  Frequency,
  Tools,
} from "./Planner.jsx";
import {
  dayOf,
  closeOnce,
  dueTasks,
  applyTemplate,
  nextSlot,
  pickSlot,
} from "./planning.mjs";
import Mazli from "./Mazli.jsx";
import "./balance.css";

let de = localStorage.lang === "de";
const t = (h, g) => (de ? g : h),
  german = (r) => r?.de || lookup(r?.hu),
  name = (r) =>
    de && r && !Object.hasOwn(r, "next") ? german(r) || r.hu : r?.hu;
const date = (x) =>
  x ? new Date(x).toLocaleDateString(t("hu-HU", "de-AT")) : "—";
const config = window.project.url
  ? window.project
  : JSON.parse(localStorage.connection || "{}");
const api = config.url && createClient(config.url, config.key);
let recovery = location.hash.includes("type=recovery");
const link = location.origin + location.pathname;
const save = () => t("Mentés", "Speichern"),
  cancel = () => t("Mégse", "Abbrechen");
function Icon({ label, children, ...rest }) {
  return (
    <button
      type="button"
      className="icon"
      title={label}
      aria-label={label}
      {...rest}
    >
      {children}
    </button>
  );
}
// Never include the raw server response, credentials or email in alerts.
function authError({ code, status, message, name }) {
  if (
    code === "invalid_credentials" ||
    /invalid login credentials/i.test(message)
  )
    return t(
      "Az e-mail-cím vagy a jelszó hibás. Ellenőrizd az automatikusan kitöltött adatokat is.",
      "E-Mail-Adresse oder Passwort falsch. Prüfe auch die automatisch ausgefüllten Angaben.",
    );
  if (code === "email_not_confirmed")
    return t(
      "Az e-mail-cím még nincs megerősítve.",
      "Die E-Mail-Adresse ist noch nicht bestätigt.",
    );
  if (
    status === 429 ||
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit"
  )
    return t(
      "Túl sok kérés. Próbáld újra később.",
      "Zu viele Anfragen. Bitte später erneut versuchen.",
    );
  if (/invalid api key|no api key found/i.test(message))
    return t(
      "A Supabase nem fogadta el az alkalmazás kulcsát. A projekt beállításait kell ellenőrizni.",
      "Supabase hat den App-Schlüssel abgelehnt. Bitte Projekteinstellungen prüfen.",
    );
  if (code === "email_provider_disabled")
    return t(
      "Az e-mailes belépés ki van kapcsolva a Supabase-ben.",
      "Die E-Mail-Anmeldung ist in Supabase deaktiviert.",
    );
  if (
    !navigator.onLine ||
    status === 0 ||
    name === "AuthRetryableFetchError" ||
    /load failed|failed to fetch/i.test(message)
  )
    return t(
      "Nem érhető el a belépési szolgáltatás. Ellenőrizd az internetkapcsolatot, majd próbáld újra.",
      "Anmeldedienst nicht erreichbar. Prüfe die Internetverbindung und versuche es erneut.",
    );
  return (
    t("A művelet nem sikerült.", "Vorgang fehlgeschlagen.") +
    (Number.isInteger(status) ? " (HTTP " + status + ")" : "")
  );
}
function Start() {
  const [lang, setLang] = state(de),
    [user, setUser] = state(null),
    [mode, modeSet] = state(recovery ? "reset" : "login"),
    [msg, message] = state(""),
    [visible, show] = state(false),
    [busy, wait] = state(false);
  de = lang;
  document.documentElement.lang = t("hu", "de");
  function change(m) {
    modeSet(m);
    message("");
    show(false);
  }
  effect(() => {
    if (!api) return;
    const { data } = api.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        recovery = true;
        change("reset");
      }
      setUser(session?.user?.id);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const reset = mode === "reset",
    forgot = mode === "forgot",
    setup = mode === "setup";
  async function submit(e) {
    e.preventDefault();
    const { email, password, url, key } = Object.fromEntries(
      new FormData(e.target),
    );
    if (setup) {
      if (
        !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) ||
        !key.startsWith("sb_publishable_")
      )
        return message(
          t(
            "Ellenőrizd a címet és a nyilvános kulcsot.",
            "URL und öffentlichen Schlüssel prüfen.",
          ),
        );
      localStorage.connection = JSON.stringify({
        url: url.replace(/\/$/, ""),
        key,
      });
      location.reload();
      return;
    }
    if (!api) return change("setup");
    wait(true);
    message("");
    try {
      const { error } = reset
        ? await api.auth.updateUser({ password })
        : forgot
          ? await api.auth.resetPasswordForEmail(email, { redirectTo: link })
          : await api.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (forgot)
        message(
          t("Nézd meg az e-mailjeidet.", "Schau in deinem Postfach nach."),
        );
      if (reset) {
        recovery = false;
        change("login");
      }
    } catch (error) {
      message(authError(error));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <header>
        <div className="brand">
          <img src="icon.png" />
          Ragyogó
        </div>
        <div className="langs">
          {["HU", "DE"].map((l, i) => (
            <button
              key={l}
              aria-pressed={i === +de}
              onClick={() => {
                localStorage.lang = l.toLowerCase();
                setLang(!!i);
              }}
            >
              {l}
            </button>
          ))}
        </div>
      </header>
      {user && !reset ? (
        <Work key={user} user={user} />
      ) : (
        <main className="welcome">
          <section className="login">
            <img className="art" src="clean.svg" alt="" />
            <form onSubmit={submit} key={mode}>
              <h1>
                {setup
                  ? t("Kapcsolódás", "Verbindung")
                  : reset
                    ? t("Új jelszó", "Neues Passwort")
                    : forgot
                      ? t("Elfelejtett jelszó", "Passwort vergessen")
                      : t("Üdv újra!", "Willkommen zurück!")}
              </h1>
              <p>
                {setup
                  ? t(
                      "Saját Supabase-projekted nyilvános adatai. Titkos kulcsot ne adj meg.",
                      "Nur öffentliche Supabase-Projektdaten eingeben.",
                    )
                  : forgot
                    ? t(
                        "E-mailben küldünk egy hivatkozást.",
                        "Du erhältst einen Link per E-Mail.",
                      )
                    : reset
                      ? t("Legalább 8 karakter.", "Mindestens 8 Zeichen.")
                      : t(
                          "Jelentkezz be a munkáid kezeléséhez.",
                          "Melde dich an, um deine Arbeit zu verwalten.",
                        )}
              </p>
              {setup ? (
                <>
                  <label>
                    Supabase URL
                    <input
                      name="url"
                      required
                      type="url"
                      placeholder="https://….supabase.co"
                    />
                  </label>
                  <label>
                    {t("Nyilvános kulcs", "Öffentlicher Schlüssel")}
                    <input required name="key" placeholder="sb_publishable_…" />
                  </label>
                </>
              ) : (
                <>
                  {!reset && (
                    <label>
                      {t("E-mail-cím", "E-Mail-Adresse")}
                      <span className="field">
                        <Mail />
                        <input
                          name="email"
                          placeholder={t(
                            "E-mail-címed",
                            "Deine E-Mail-Adresse",
                          )}
                          autoComplete="email"
                          type="email"
                          required
                        />
                      </span>
                    </label>
                  )}
                  {!forgot && (
                    <label>
                      {t("Jelszó", "Passwort")}
                      <span className="field">
                        <LockKeyhole />
                        <input
                          name="password"
                          placeholder="••••••••"
                          autoComplete={
                            reset ? "new-password" : "current-password"
                          }
                          type={visible ? "text" : "password"}
                          required
                          minLength={reset ? 8 : 1}
                        />
                        <Icon
                          label={t(
                            "Jelszó mutatása / elrejtése",
                            "Passwort anzeigen / ausblenden",
                          )}
                          onClick={() => show(!visible)}
                        >
                          {visible ? <EyeOff /> : <Eye />}
                        </Icon>
                      </span>
                    </label>
                  )}
                </>
              )}
              {mode === "login" && (
                <button
                  type="button"
                  className="link"
                  onClick={() => change(api ? "forgot" : "setup")}
                >
                  {t("Elfelejtetted a jelszavad?", "Passwort vergessen?")}
                </button>
              )}
              {msg && <p role="alert">{msg}</p>}
              <button className="primary full" disabled={busy}>
                {busy
                  ? "…"
                  : forgot
                    ? t("Hivatkozás küldése", "Link senden")
                    : reset || setup
                      ? save()
                      : t("Bejelentkezés", "Anmelden")}
                <ArrowRight />
              </button>
              {mode !== "login" ? (
                <button
                  className="full"
                  type="button"
                  onClick={() => {
                    if (reset) api?.auth.signOut();
                    change("login");
                  }}
                >
                  {cancel()}
                </button>
              ) : (
                <small className="secure">
                  <ShieldCheck />
                  {t(
                    "Bejelentkezve maradsz ezen az eszközön.",
                    "Du bleibst auf diesem Gerät angemeldet.",
                  )}
                </small>
              )}
            </form>
          </section>
          {!window.project.url && (
            <button className="setup" onClick={() => change("setup")}>
              {t("Adatbázis beállítása", "Datenbank einrichten")}
            </button>
          )}
        </main>
      )}
    </>
  );
}
function Work({ user }) {
  const ref = useRef(),
    [d, set] = state(),
    [status, statusSet] = state("pending"),
    [view, go] = state({ tab: 0 }),
    [modal, open] = state(),
    [now, tick] = state(Date.now()),
    [month, pick] = state(stamp(Date.now()).slice(0, 7)),
    [undo, remember] = state(),
    [online, allow] = state(localStorage.translate === "yes");
  effect(() => {
    const root = document.documentElement;
    for (const k of ["dark", "large"])
      root.classList.toggle(k, !!d?.settings["view-" + k]?.value);
    return () => root.classList.remove("dark", "large");
  }, [d?.settings["view-dark"]?.value, d?.settings["view-large"]?.value]);
  const { tab, pid, rid, vid } = view,
    edit = (fn) => ref.current.edit(fn),
    close = () => open(null);
  effect(() => {
    const db = (ref.current = store(api, user, set, statusSet));
    let interval = setInterval(() => tick(Date.now()), 1000);
    return () => {
      clearInterval(interval);
      db.close();
    };
  }, []);
  effect(() => {
    window.scrollTo(0, 0);
  }, [tab, pid, rid, vid]);
  const v = d?.active,
    p = d?.places[pid],
    live = v && v.parent === pid && !vid,
    inside = live && v.rooms.find((r) => r.id === rid);
  effect(() => {
    if (!d || !crypto.subtle) return;
    let cancelled = false;
    windowTargets(d).then((targets) => {
      if (!cancelled && targets.length)
        edit((x) => {
          seedWindows(x, targets);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [d?.places, d?.settings]);
  const pending =
    d &&
    [
      "rooms",
      "tasks",
      "notes",
      "visits",
      "supplies",
      "contacts",
      "settings",
    ].flatMap((k) =>
      list(d[k])
        .filter((r) => r.hu && !german(r))
        .map((r) => [k, r]),
    )[0];
  effect(() => {
    if (!online || !pending) return;
    const [k, r] = pending;
    let done = false;
    async function translate() {
      if (!navigator.onLine) return;
      try {
        let parts = r.hu.match(/.{1,110}/gu) || [],
          result = [];
        for (let part of parts) {
          let res = await fetch(
            "https://api.mymemory.translated.net/get?langpair=hu%7Cde&q=" +
              encodeURIComponent(part),
            { signal: AbortSignal.timeout(12000) },
          );
          const json = await res.json();
          if (json.responseStatus != 200 || !json.responseData?.translatedText)
            return;
          result.push(json.responseData.translatedText);
        }
        if (!done)
          edit((x) => {
            const a = x[k][r.id];
            if (a?.hu === r.hu && !a.de) {
              a.de = result.join(" ");
              for (const visit of [x.active, ...list(x.visits)])
                for (const room of visit?.rooms || [])
                  for (const field of [room, ...room.tasks])
                    if (field.id === r.id && field.hu === r.hu && !field.de)
                      field.de = a.de;
            }
          });
      } catch {}
    }
    translate();
    let timer = setInterval(translate, 60000);
    window.addEventListener("online", translate);
    return () => {
      done = true;
      clearInterval(timer);
      window.removeEventListener("online", translate);
    };
  }, [online, pending?.[1].id, pending?.[1].hu]);
  effect(() => {
    if (
      d &&
      ((rid && !d.rooms[rid]) ||
        (pid && !d.places[pid]) ||
        (vid && vid !== d.active?.id && !d.visits[vid]))
    )
      go({ tab });
  }, [d, rid, pid, vid]);
  const asked = useRef();
  effect(() => {
    function check() {
      if (v && Date.now() - v.start > 12 * 3600000 && asked.current !== v.id) {
        asked.current = v.id;
        open({ kind: "end", v });
      }
    }
    check();
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [v?.id]);
  const statusText = {
    pending: t("Szinkronizálás", "Synchronisierung"),
    ok: t("Szinkronizálva", "Synchronisiert"),
    offline: t("Offline", "Offline"),
    error: t("Kapcsolódási hiba • Újra", "Verbindungsfehler • Erneut"),
    failed: t("Mentési hiba!", "Speicherfehler!"),
  }[status];
  async function logout() {
    if (d && status !== "ok")
      return alert(t("Előbb szinkronizálj!", "Bitte zuerst synchronisieren!"));
    if (
      confirm(
        t(
          "Kijelentkezel? A helyi másolat törlődik.",
          "Abmelden und lokale Kopie löschen?",
        ),
      )
    ) {
      await ref.current.clear();
      await api.auth.signOut({ scope: "local" });
    }
  }
  const sync = (
    <button className="sync" onClick={() => ref.current.sync()}>
      {status === "ok" ? (
        <CloudCheck />
      ) : status === "offline" ? (
        <CloudOff />
      ) : (
        <RefreshCw />
      )}
      {statusText}
    </button>
  );
  if (!d)
    return (
      <main>
        {sync}
        <button onClick={logout}>{t("Kijelentkezés", "Abmelden")}</button>
      </main>
    );
  const home = t("Kezdőlap", "Start"),
    work = t("Jelenlegi munka", "Aktuelle Arbeit"),
    hours = t("Jelenléti", "Zeiterfassung"),
    more = t("Továbbiak", "Mehr"),
    newPlace = t("Új munkahely", "Neuer Arbeitsort"),
    rooms = t("Helyiségek", "Räume"),
    tasks = t("Feladatok", "Aufgaben"),
    notes = t("Következő alkalomra", "Für den nächsten Besuch"),
    history = t("Korábbi látogatások", "Bisherige Besuche"),
    next = t("Következő időpont", "Nächster Termin"),
    last = t("Utolsó látogatás", "Letzter Besuch"),
    add = t("Hozzáadás", "Hinzufügen"),
    modify = t("Szerkesztés", "Bearbeiten"),
    remove = t("Törlés", "Löschen"),
    unmeasured = t("Nincs mérve", "Nicht gemessen"),
    pause = t("Szünet", "Pause"),
    total = t("Munkaidő", "Arbeitszeit"),
    backup = t("Biztonsági mentés", "Datensicherung");
  const labels = {
    places: t("Munkahely", "Arbeitsort"),
    rooms: t("Helyiség", "Raum"),
    tasks: t("Feladat", "Aufgabe"),
    notes: t("Jegyzet", "Notiz"),
    visits: hours,
  };
  const visits = list(d.visits).sort((a, b) => b.start - a.start),
    places = list(d.places),
    hist = visits.filter((a) => a.parent === pid);
  const today = dayOf(now);
  const on = (k) => enabled(d, k);
  const ctx = { on, t, go, open, d, edit, close, name, today };
  function nextLabel(place) {
    const at = nextSlot(d, place, today)?.at;
    return at ? date(at) + " " + at.slice(11) : "—";
  }
  const activePage = () => go({ tab: 1, pid: v?.parent });
  function detail(k, r, parent) {
    open({ kind: "entry", k, r, parent });
  }
  function toggle(fn) {
    const prev = structuredClone(v);
    edit((x) => {
      if (x.active?.id !== v.id) return;
      fn(x.active);
      remember({
        prev,
        after: structuredClone(x.active),
        until: Date.now() + 9000,
      });
    });
  }
  function checkRoom(r) {
    toggle((a) => {
      let b = a.rooms.find((z) => z.id === r.id);
      b.done = !b.done;
      if (b.done) {
        let s = b.spans.at(-1);
        if (s && s[1] == null) s[1] = Date.now();
      } else if (rid === r.id) {
        stop(a, Date.now());
        b.spans.push([Date.now(), null]);
      }
    });
  }
  function enter(r) {
    if (live && !paused(v))
      edit((x) => {
        let a = x.active;
        if (a?.id !== v.id) return;
        let n = Date.now();
        stop(a, n);
        let b = a.rooms.find((z) => z.id === r.id);
        if (!b.done) b.spans.push([n, null]);
      });
    go({ ...view, rid: r.id });
  }
  async function complete(end) {
    if (!v || end < v.start || end > Date.now() + 1000)
      return alert(t("Hibás időpont", "Ungültige Zeit"));
    await edit((x) => {
      let a = x.active;
      if (a?.id !== v.id) return;
      finish(a, end);
      closeOnce(x, a);
      x.visits[a.id] = a;
      rememberTerms(x, a);
      x.active = null;
    });
    close();
    go({ tab: 1, vid: v.id });
    pick(stamp(v.start).slice(0, 7));
  }
  function shift(k, r, dir) {
    edit((x) => {
      let arr = list(x[k], r.parent),
        i = arr.findIndex((a) => a.id === r.id);
      let [a] = arr.splice(i, 1);
      arr.splice(i + dir, 0, a);
      arr.forEach((a, i) => (a.order = i));
    });
  }
  function del(k, r) {
    if (
      !confirm(
        t("Biztosan törlöd? ", "Wirklich löschen? ") + (name(r) || r.place),
      )
    )
      return;
    edit((x) => {
      if (k === "places") {
        for (const v of list(x.visits, r.id)) rememberTerms(x, v);
        delete x.settings["plan-" + r.id];
      }
      if (k === "visits") delete x.payments[r.id];
      delete x[k][r.id];
      if (k === "places") delete x.contacts[r.id];
      if (["rooms", "places", "notes"].includes(k)) {
        for (const photo of list(x.attachments)) {
          if (
            photo.parent === r.id ||
            (k === "places" &&
              (x.notes[photo.parent]?.parent === r.id ||
                x.rooms[photo.parent]?.parent === r.id))
          )
            delete x.attachments[photo.id];
        }
      }
      if (k === "places" || k === "rooms") {
        if (k === "places")
          for (const group of ["supplies", "appointments", "keys", "settings"])
            for (const entry of list(x[group], r.id)) delete x[group][entry.id];
        for (let a of list(x.rooms, r.id)) delete x.rooms[a.id];
        for (let a of list(x.tasks))
          if (!x.rooms[a.parent]) delete x.tasks[a.id];
        for (let a of list(x.notes, r.id)) delete x.notes[a.id];
      }
      if (live && k === "rooms")
        x.active.rooms = x.active.rooms.filter((a) => a.id !== r.id);
      if (live && k === "tasks")
        for (let a of x.active.rooms)
          a.tasks = a.tasks.filter((b) => b.id !== r.id);
    });
    close();
    if (k === "places" || k === "visits") go({ tab: k === "places" ? 0 : 2 });
  }
  function tickBox(done, cb, title, disabled = false) {
    return (
      <button
        className="icon"
        disabled={disabled}
        aria-label={title}
        aria-pressed={!!done}
        onClick={cb}
      >
        <span className={"box " + (done ? "checked" : "")}>
          {done && <Check />}
        </span>
      </button>
    );
  }
  function collection(k, parent) {
    let arr = list(d[k], parent);
    if (k === "rooms")
      arr = arr.filter(
        (r) =>
          !r.activityRoom ||
          (live ? v.rooms.find((a) => a.id === r.id)?.tasks.length : false),
      );
    const all = arr.length;
    if (k === "tasks") {
      if (inside)
        arr = arr.filter((task) => inside.tasks.some((a) => a.id === task.id));
      else if (!view.showAll) arr = dueTasks(d, d.rooms[parent], today);
    }
    return (
      <section>
        <div className="row">
          <h2>{{ notes, rooms, tasks }[k]}</h2>
          <Icon
            label={add + " • " + labels[k]}
            onClick={() => detail(k, null, parent)}
          >
            <Plus />
          </Icon>
        </div>
        {arr.map((r) => {
          let b =
            k === "notes"
              ? r
              : k === "rooms"
                ? live && v.rooms.find((a) => a.id === r.id)
                : inside && inside.tasks.find((a) => a.id === r.id);
          const check = () =>
            k === "notes"
              ? edit((x) => {
                  x.notes[r.id].done = !r.done;
                  remember({
                    note: r.id,
                    prev: r,
                    after: structuredClone(x.notes[r.id]),
                    until: Date.now() + 9000,
                  });
                })
              : k === "rooms"
                ? checkRoom(r)
                : toggle((a) => {
                    let room = a.rooms.find((z) => z.id === rid),
                      task = room.tasks.find((z) => z.id === r.id);
                    task.done = !task.done;
                    task.skipped = false;
                    if (!task.done && room.done) {
                      room.done = false;
                      stop(a, Date.now());
                      room.spans.push([Date.now(), null]);
                    }
                  });
          return (
            <div key={r.id} className="item">
              {b && tickBox(b.done, check, name(r), k !== "notes" && paused(v))}
              <button
                className={"grow " + (b?.done ? "done" : "")}
                onClick={() =>
                  k === "rooms"
                    ? enter(r)
                    : b && (k === "notes" || !paused(v))
                      ? check()
                      : detail(k, r, parent)
                }
              >
                <span>
                  {name(r)}
                  {k === "tasks" &&
                    on(r.frequency === "once" ? "once" : "frequency") &&
                    r.frequency &&
                    r.frequency !== "all" && (
                      <small className="task-tag">
                        {r.frequency === "once"
                          ? t("Egyszeri", "Einmalig")
                          : r.frequency === "periodic"
                            ? t("1,5–2 havonta", "Alle 1,5–2 Monate")
                            : r.frequency === "week"
                              ? t("Hetente", "Wöchentlich")
                              : t("Havonta", "Monatlich")}
                      </small>
                    )}
                </span>
                {k === "rooms" && b && (b.done || b.spans.length > 0) && (
                  <small>
                    {b.spans.length
                      ? duration(sum(b.spans, now), true)
                      : unmeasured}
                  </small>
                )}
                {k === "rooms" && <ChevronRight />}
              </button>
              {on("skip") && k === "tasks" && b && !b.done && (
                <button
                  className="skip"
                  disabled={paused(v)}
                  aria-pressed={!!b.skipped}
                  onClick={() =>
                    toggle((a) => {
                      const task = a.rooms
                        .find((z) => z.id === rid)
                        .tasks.find((z) => z.id === r.id);
                      task.skipped = !task.skipped;
                    })
                  }
                >
                  {b.skipped ? "↪ " : ""}
                  {t("Kimaradt", "Auslassen")}
                </button>
              )}
              {on("photos") && k === "notes" && (
                <Photos compact ctx={ctx} parent={r.id} />
              )}
              <Icon
                label={modify + " • " + name(r)}
                onClick={() => detail(k, r, parent)}
              >
                <Pencil />
              </Icon>
            </div>
          );
        })}
        {k === "tasks" && !inside && (view.showAll || all > arr.length) && (
          <button
            className="full"
            onClick={() => go({ ...view, showAll: !view.showAll })}
          >
            {view.showAll
              ? t("Csak esedékes", "Nur fällige")
              : t("Összes feladat szerkesztése", "Alle Aufgaben bearbeiten")}
          </button>
        )}
        {!arr.length && (
          <button className="full soft" onClick={() => detail(k, null, parent)}>
            <Plus />
            {labels[k]} · {add}
          </button>
        )}
      </section>
    );
  }
  function editor({ k, r, parent, at, minutes, activityPid, preset }) {
    let entries = list(d[k], parent),
      index = entries.findIndex((a) => a.id === r?.id),
      isPlace = k === "places",
      attendance = k === "visits";
    function submit(e) {
      e.preventDefault();
      let f = Object.fromEntries(new FormData(e.target)),
        hu = f.hu.trim(),
        key = r?.id || id();
      if (!attendance && !hu)
        return alert(
          t("Adj meg egy nevet vagy szöveget!", "Name oder Text erforderlich!"),
        );
      let data = {
        ...r,
        id: key,
        hu,
        parent,
        order: r?.order ?? entries.length,
      };
      if (!isPlace)
        data.de =
          (f.de !== german(r) || r?.hu === hu ? f.de.trim() : "") || lookup(hu);
      if (isPlace) {
        if (
          f.planMinutes === "" &&
          !confirm(t("Törlöd a tervezett időt?", "Geplante Zeit löschen?"))
        )
          return;
        data.next = f.next;
        data.interval = Number(
          f.interval ?? (f.next && !on("repeat") ? r?.interval || 0 : 0),
        );
        if (
          r &&
          (r.next !== data.next || (r.interval || 0) !== data.interval)
        ) {
          if (
            r.next &&
            !data.next &&
            !confirm(
              t(
                "Törlöd az időpontot és az ismétlődést?",
                "Termin und Wiederholung löschen?",
              ),
            )
          )
            return;
          data.series = id();
        }
      }
      if (k === "tasks") {
        data.frequency = f.frequency ?? r?.frequency ?? preset?.[2] ?? "all";
        if (activityPid) data.activity = true;
        if (f.lastCleaned && data.frequency === "periodic")
          data.lastCleaned = f.lastCleaned;
        else if (f.frequency) delete data.lastCleaned;
        if (data.frequency === "once") data.day = f.frequency ? today : r.day;
        else delete data.day;
      }
      if (attendance) {
        let start = +new Date(f.start),
          end = +new Date(f.end),
          minutes = Number(f.pause);
        if (end <= start || minutes * 60000 > end - start)
          return alert(t("Ellenőrizd az időket!", "Zeiten prüfen!"));
        let change =
          !r ||
          stamp(r.start) !== f.start ||
          stamp(r.end) !== f.end ||
          Math.round(sum(r.breaks, r.end) / 60000) !== minutes;
        let place = d.places[f.place];
        Object.assign(data, {
          start: change ? start : r.start,
          end: change ? end : r.end,
          place: place?.hu || r?.place,
          parent: f.place,
          rooms: r?.rooms || [],
          breaks: change
            ? minutes
              ? [[start, start + minutes * 60000]]
              : []
            : r.breaks,
        });
      }
      edit((x) => {
        const current = x[k][key];
        if (!equal(current, r ?? undefined)) {
          x.conflicts[id()] = { k, key, value: data, time: Date.now() };
          return;
        }
        if (activityPid && !r) {
          if (!x.places[activityPid]) return;
          data.parent = ensureRoom(x, activityPid).id;
        }
        x[k][key] = data;
        if (isPlace && f.planMinutes !== undefined) {
          const ref = "plan-" + key,
            plan = x.settings[ref];
          if ((plan?.minutes || null) !== (Number(f.planMinutes) || null)) {
            for (const visit of list(x.visits, key)) rememberTerms(x, visit);
            x.settings[ref] = {
              ...plan,
              id: ref,
              minutes: Number(f.planMinutes) || null,
            };
          }
        }
        if (attendance) {
          if (r && r.parent !== data.parent && x.payments[key])
            delete x.payments[key].terms;
          rememberTerms(x, data);
        }
        if (isPlace && !r && f.template) applyTemplate(x, key, f.template);
        const a = x.active;
        if (a && isPlace && a.parent === key) a.place = hu;
        if (a && k === "rooms" && a.parent === parent) {
          let room = a.rooms.find((b) => b.id === key);
          if (room) Object.assign(room, data);
          else a.rooms.push({ ...data, tasks: [], spans: [] });
        }
        if (a && k === "tasks") {
          let room = a.rooms.find((b) => b.id === parent);
          if (room) {
            let task = room.tasks.find((b) => b.id === key);
            if (task) Object.assign(task, data);
            else if (
              !["periodic", "week", "month"].includes(data.frequency) ||
              dueTasks(x, x.rooms[parent], today).some(
                (item) => item.id === key,
              )
            ) {
              room.tasks.push({ ...data });
              room.done = false;
            }
          }
        }
      });
      if (attendance) pick(f.start.slice(0, 7));
      close();
    }
    return (
      <form onSubmit={submit}>
        <h2>
          {labels[k]} · {r ? modify : add}
        </h2>
        {attendance && (
          <>
            <label>
              {labels.places}
              <select name="place" required defaultValue={r?.parent || ""}>
                <option value="">—</option>
                {r && !d.places[r.parent] && (
                  <option value={r.parent}>{r.place}</option>
                )}
                {places.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.hu}
                  </option>
                ))}
              </select>
            </label>
            {["start", "end"].map((a, i) => (
              <label key={a}>
                {i ? t("Befejezés", "Ende") : t("Kezdés", "Beginn")}
                <input
                  type="datetime-local"
                  required
                  name={a}
                  defaultValue={stamp(r?.[a] ?? Date.now())}
                />
              </label>
            ))}
            <label>
              {pause} ({t("perc", "Min.")})
              <input
                type="number"
                min="0"
                name="pause"
                required
                defaultValue={r ? Math.round(sum(r.breaks, r.end) / 60000) : 0}
              />
            </label>
          </>
        )}
        <label>
          {attendance ? labels.notes : isPlace ? t("Név", "Name") : "Magyar"}
          <input
            name="hu"
            required={!attendance}
            maxLength="800"
            defaultValue={r?.hu ?? preset?.[0]}
          />
        </label>
        {on("voice") && (k === "notes" || attendance) && <Dictate t={t} />}
        {isPlace ? (
          <PlaceFields ctx={ctx} r={r} at={at} minutes={minutes} />
        ) : (
          <label>
            Deutsch
            <input
              name="de"
              maxLength="1200"
              defaultValue={german(r) || (!r ? preset?.[1] : "")}
              placeholder={t(
                "Automatikus vagy kézi",
                "Automatisch oder manuell",
              )}
            />
          </label>
        )}
        {on("speak") && !isPlace && <Speak t={t} />}
        {k === "tasks" && (
          <Frequency
            today={today}
            on={activityPid ? () => true : on}
            t={t}
            r={r || { frequency: preset?.[2] }}
          />
        )}
        {r && ["rooms", "tasks"].includes(k) && (
          <div className="row">
            {t("Sorrend", "Reihenfolge")} {index + 1}/{entries.length}
            <Icon
              label={t("Fel", "Hoch")}
              disabled={!index}
              onClick={() => shift(k, r, -1)}
            >
              <ArrowUp />
            </Icon>
            <Icon
              label={t("Le", "Runter")}
              disabled={index === entries.length - 1}
              onClick={() => shift(k, r, 1)}
            >
              <ArrowDown />
            </Icon>
          </div>
        )}
        <button className="primary full">{save()}</button>
        {r && (
          <button
            className="danger full"
            type="button"
            disabled={isPlace && v?.parent === r.id}
            onClick={() => del(k, r)}
          >
            <Trash2 />
            {remove}
          </button>
        )}
      </form>
    );
  }
  function start() {
    const a = {
      id: id(),
      parent: pid,
      place: p.hu,
      slot: pickSlot(d, p, Date.now()),
      start: Date.now(),
      breaks: [],
      hu: "",
      de: "",
      rooms: list(d.rooms, pid).map((r) => ({
        ...r,
        spans: [],
        tasks: dueTasks(d, r, today),
      })),
    };
    edit((x) => {
      if (!x.active) x.active = a;
      else
        alert(
          t("Már folyamatban van egy munka.", "Eine Arbeit läuft bereits."),
        );
    });
    go({ tab: 1, pid });
  }
  function summary(a) {
    return (
      <>
        <section>
          <div className="row">
            <h2>{a.place}</h2>
            <Icon label={modify} onClick={() => detail("visits", a, a.parent)}>
              <Pencil />
            </Icon>
          </div>
          <p>
            {date(a.start)} · {stamp(a.start).slice(11)} –{" "}
            {stamp(a.end).slice(11)}
          </p>
          <div className="row">
            {pause}
            <b>{duration(sum(a.breaks, a.end), true)}</b>
          </div>
          <div className="row">
            {total}
            <b>{duration(net(a), true)}</b>
          </div>
          <p>{name(a)}</p>
        </section>
        <Links ctx={ctx} v={a} />
        {on("report") && (
          <button
            className="full soft"
            onClick={() => open({ kind: "office", page: "report", vid: a.id })}
          >
            {t("Német munkalap PDF", "Arbeitsbericht als PDF")}
          </button>
        )}
        {a.rooms.map((r) => (
          <section key={r.id}>
            <div className="row">
              <b>
                {r.done ? "✓ " : ""}
                {name(r)}
              </b>
              {r.spans.length
                ? duration(sum(r.spans, a.end), true)
                : unmeasured}
            </div>
            {r.tasks
              .filter((b) => b.done || b.skipped)
              .map((b) => (
                <div key={b.id}>
                  {b.skipped
                    ? t("↪ Következő alkalomra · ", "↪ Nächstes Mal · ")
                    : "✓ "}
                  {name(b)}
                </div>
              ))}
          </section>
        ))}
      </>
    );
  }
  function restore(data) {
    try {
      validate(data);
      if (
        confirm(
          t(
            "A jelenlegi adatok mindkét eszközön lecserélődnek. Folytatod?",
            "Alle aktuellen Daten werden auf beiden Geräten ersetzt. Fortfahren?",
          ),
        )
      ) {
        edit(() => ({ ...data, epoch: id() }));
        go({ tab: 0 });
        close();
      }
    } catch {
      alert(t("Hibás mentés", "Ungültige Sicherung"));
    }
  }
  function resolve(key, c) {
    const value = c.value;
    if (c.k === "backup") return restore(value);
    if (!confirm(t("Ezt a változatot tartod meg?", "Diese Version behalten?")))
      return;
    edit((x) => {
      if (c.k === "active") {
        if (value) {
          const a = structuredClone(value);
          finish(a, Math.max(a.start, c.time));
          a.id = id();
          x.visits[a.id] = a;
        }
      } else if (!value) delete x[c.k][c.key];
      else x[c.k][c.key] = value;
      delete x.conflicts[key];
    });
  }
  let a = d.visits[vid],
    conflicts = Object.entries(d.conflicts);
  const rows = report(visits, month, de);
  const due = d.settings.backup !== stamp(now).slice(0, 7);
  const back = () =>
    go(rid ? { tab, pid } : vid && pid ? { tab, pid } : { tab });
  return (
    <>
      <nav>
        {[home, work, hours, "Mázli", more].map((s, i) => {
          const I = [
            House,
            BriefcaseBusiness,
            CalendarDays,
            Sparkles,
            Ellipsis,
          ][i];
          return (
            <button
              key={i}
              aria-pressed={tab === i}
              onClick={() => (i === 1 ? activePage() : go({ tab: i }))}
            >
              <I />
              {d.settings["view-large"]?.value && i === 1
                ? t("Munka", "Arbeit")
                : d.settings["view-large"]?.value && i === 2
                  ? t("Idő", "Zeit")
                  : s}
            </button>
          );
        })}
      </nav>
      <main className="work">
        <div className="row">
          {pid || vid ? (
            <button onClick={back}>
              <ChevronLeft />
              {t("Vissza", "Zurück")}
            </button>
          ) : (
            <span />
          )}
          {sync}
        </div>
        {conflicts.length > 0 && (
          <button
            className="warn full"
            onClick={() => open({ kind: "conflicts" })}
          >
            {t("Eltérő változatok", "Verschiedene Versionen")} (
            {conflicts.length})
          </button>
        )}
        {tab !== 1 && v && !live && (
          <button className="soft full" onClick={activePage}>
            {v.place} · {duration(net(v, now), true)}
            <ChevronRight />
          </button>
        )}
        {a ? (
          <>
            <h1>{t("Összegzés", "Übersicht")}</h1>
            {tab === 1 && <NextStop ctx={ctx} visit={a} />}
            {summary(a)}
          </>
        ) : p ? (
          <>
            <div className="row">
              <h1>{rid ? name(d.rooms[rid]) : p.hu}</h1>
              <Icon
                label={modify}
                onClick={() =>
                  rid ? detail("rooms", d.rooms[rid], pid) : detail("places", p)
                }
              >
                <Pencil />
              </Icon>
            </div>
            <PlaceInfo ctx={ctx} pid={pid} rid={rid} />
            {!rid && !live && <Links ctx={ctx} p={p} />}
            {live ? (
              <section className="controls">
                <div className="row">
                  <Clock3 />
                  {duration(net(v, now), true)}
                  <button
                    className="soft"
                    onClick={() =>
                      edit((x) => {
                        let b = x.active,
                          n = Date.now();
                        if (b?.id !== v.id) return;
                        if (paused(b)) {
                          b.breaks.at(-1)[1] = n;
                          let room = b.rooms.find(
                            (r) => r.id === (rid || b.resume),
                          );
                          if (room && !room.done) room.spans.push([n, null]);
                        } else {
                          b.resume = b.rooms.find(
                            (r) => r.spans.at(-1)?.[1] === null,
                          )?.id;
                          stop(b, n);
                          b.breaks.push([n, null]);
                        }
                      })
                    }
                  >
                    {paused(v) ? <Play /> : <Pause />}
                    {paused(v) ? t("Folytatás", "Weiter") : pause}
                  </button>
                  <button
                    className="primary"
                    onClick={() => open({ kind: "end", v })}
                  >
                    <Square />
                    {t("Befejezés", "Beenden")}
                  </button>
                </div>
              </section>
            ) : (
              !rid && (
                <>
                  <section>
                    <p>
                      {last} · {date(hist[0]?.start)}
                    </p>
                    <small>{next}</small>
                    <PlaceTools p={p} ctx={ctx} slot={nextSlot(d, p, today)} />
                  </section>
                  {!v && (
                    <button className="primary full" onClick={start}>
                      <Play />
                      {t("Munka indítása", "Arbeit starten")}
                    </button>
                  )}
                </>
              )
            )}
            {!rid && (
              <ActivityPanel ctx={ctx} p={p} live={live} enter={enter} />
            )}
            {rid ? (
              <>
                {collection("tasks", rid)}
                {on("photos") && <Photos ctx={ctx} parent={rid} />}
                {on("copy") && places.length > 1 && (
                  <button
                    className="full soft"
                    onClick={() => open({ kind: "copy", rid })}
                  >
                    {t("Helyiség másolása", "Raum kopieren")}
                  </button>
                )}
                {inside && (
                  <section>
                    {inside.spans.length
                      ? duration(sum(inside.spans, now), true)
                      : unmeasured}
                    {!inside.done &&
                      inside.tasks.length > 0 &&
                      inside.tasks.every((b) => b.done || b.skipped) && (
                        <p>
                          {t(
                            "Nincs több teendő. Lezárod a helyiséget?",
                            "Keine offenen Aufgaben. Raum abschließen?",
                          )}
                        </p>
                      )}
                    <button
                      disabled={paused(v)}
                      className="primary full"
                      onClick={() => checkRoom(inside)}
                    >
                      <Check />
                      {inside.done
                        ? t("Újranyitás", "Erneut öffnen")
                        : t("Helyiség kész", "Raum fertig")}
                    </button>
                  </section>
                )}
              </>
            ) : (
              <>
                <div className="columns">
                  {collection("rooms", pid)}
                  {collection("notes", pid)}
                </div>
                {!!hist.length && (
                  <section>
                    <h2>{history}</h2>
                    {hist.map((b) => (
                      <button
                        className="full row"
                        key={b.id}
                        onClick={() => go({ ...view, vid: b.id })}
                      >
                        {date(b.start)} · {duration(net(b), true)}
                        <ChevronRight />
                      </button>
                    ))}
                  </section>
                )}
              </>
            )}
          </>
        ) : tab < 2 ? (
          <>
            {on("today") && tab === 0 && <Today ctx={ctx} />}
            <div className="row">
              <h1>{tab ? work : t("Munkahelyek", "Arbeitsorte")}</h1>
              <button className="primary" onClick={() => detail("places")}>
                <Plus />
                {newPlace}
              </button>
            </div>
            {tab === 1 && (
              <p>
                {t("Válaszd ki, hol dolgozol.", "Wähle deinen Arbeitsort.")}
              </p>
            )}
            {!places.length && (
              <section className="empty">
                <img src="clean.svg" alt="" />
                <h2>
                  {t(
                    "Add hozzá az első munkahelyed!",
                    "Füge deinen ersten Arbeitsort hinzu!",
                  )}
                </h2>
              </section>
            )}
            <div className="grid">
              {places.map((b) => (
                <button key={b.id} onClick={() => go({ tab, pid: b.id })}>
                  <BriefcaseBusiness />
                  <h2>{b.hu}</h2>
                  <small>{last}</small>
                  {date(visits.find((z) => z.parent === b.id)?.start)}
                  <small>{next}</small>
                  {nextLabel(b)}
                </button>
              ))}
            </div>
            {due && places.length > 0 && (
              <button className="full soft" onClick={() => go({ tab: 4 })}>
                {t("Esedékes a havi mentés", "Monatliche Sicherung fällig")}
                <ChevronRight />
              </button>
            )}
          </>
        ) : tab === 2 ? (
          <>
            <h1>{hours}</h1>
            <div className="row">
              <input
                aria-label={t("Hónap", "Monat")}
                type="month"
                value={month}
                onChange={(e) => pick(e.target.value)}
              />
              <button
                className="primary"
                onClick={() =>
                  places.length ? detail("visits") : detail("places")
                }
              >
                <Plus />
                {places.length ? add : newPlace}
              </button>
            </div>
            <section className="scroll">
              <table>
                <thead>
                  <tr>
                    {rows.head.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.body.map((line, i) => (
                    <tr
                      key={rows.ids[i]}
                      onClick={() => go({ tab, vid: rows.ids[i] })}
                    >
                      {line.map((s, j) => (
                        <td key={j}>{!j ? <button>{s}</button> : s}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <div className="row">
              <b>{rows.total}</b>
              {["HU", "DE"].map((l) => (
                <button
                  key={l}
                  className="soft"
                  onClick={() =>
                    pdf(report(visits, month, l === "DE"), month, l)
                  }
                >
                  <Download /> PDF {l}
                </button>
              ))}
            </div>
          </>
        ) : tab === 3 ? (
          <>
            <OfficeTools messages ctx={ctx} />
            <Mazli t={t} places={places} rooms={list(d.rooms)} />
          </>
        ) : (
          <>
            <h1>{more}</h1>
            <Links ctx={ctx} />
            <Tools ctx={ctx} />
            <OfficeTools ctx={ctx} />
            <section>
              <h2>{backup}</h2>
              <button
                className="primary full"
                onClick={() => {
                  download(
                    new Blob([JSON.stringify(d)], { type: "application/json" }),
                    "Ragyogo-" + stamp(now).slice(0, 10) + ".json",
                  );
                  edit((x) => {
                    x.settings.backup = stamp(now).slice(0, 7);
                  });
                }}
              >
                <Download />
                {backup}
              </button>
              <label className="soft full file">
                <Upload />
                {t("Visszatöltés", "Wiederherstellen")}
                <input
                  hidden
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    let f = e.target.files[0];
                    e.target.value = "";
                    if (f)
                      try {
                        restore(JSON.parse(await f.text()));
                      } catch {
                        restore(null);
                      }
                  }}
                />
              </label>
            </section>
            <section>
              <h2>{t("Online fordítás", "Online-Übersetzung")}</h2>
              <p>
                {t(
                  "A szótárból hiányzó szövegeket a MyMemory kapja meg és tárolhatja. Ne írj be személyes vagy bizalmas adatot!",
                  "MyMemory erhält unbekannte Texte und kann sie speichern. Keine persönlichen oder vertraulichen Angaben eingeben!",
                )}
              </p>
              <button
                className="soft full"
                onClick={() => {
                  localStorage.translate = online ? "no" : "yes";
                  allow(!online);
                }}
              >
                <Globe />
                {online
                  ? t("Kikapcsolás", "Ausschalten")
                  : t(
                      "Engedélyezés ezen az eszközön",
                      "Auf diesem Gerät erlauben",
                    )}
              </button>
              {pending && (
                <p>
                  {t("Fordításra váró szöveg van.", "Übersetzung ausstehend.")}
                </p>
              )}
            </section>
            <button className="full" onClick={logout}>
              <LogOut />
              {t("Kijelentkezés", "Abmelden")}
            </button>
          </>
        )}
      </main>
      {undo &&
        now < undo.until &&
        equal(undo.after, undo.note ? d.notes[undo.note] : v) && (
          <button
            className="toast"
            onClick={() => {
              edit((x) => {
                if (undo.note && equal(x.notes[undo.note], undo.after))
                  x.notes[undo.note] = undo.prev;
                else if (equal(x.active, undo.after)) x.active = undo.prev;
              });
              remember(null);
            }}
          >
            <Undo2 />
            {t("Visszavonás", "Rückgängig")}
          </button>
        )}
      {modal && (
        <div className="overlay">
          <section role="dialog" aria-modal="true">
            <Icon label={cancel()} onClick={close}>
              <X />
            </Icon>
            {modal.kind === "activities" ? (
              <Activities ctx={ctx} pid={modal.pid} />
            ) : modal.kind === "balance" ? (
              <Balance ctx={ctx} modal={modal} Gallery={Gallery} />
            ) : modal.kind === "office" ? (
              <Office ctx={ctx} modal={modal} />
            ) : ["calendar", "copy", "supplies", "pack", "templates"].includes(
                modal.kind,
              ) ? (
              <Planner key={modal.kind} modal={modal} ctx={ctx} />
            ) : modal.kind === "entry" ? (
              editor(modal)
            ) : modal.kind === "end" && v?.id === modal.v.id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  let s = e.target.elements.end.value;
                  complete(s === stamp(now) ? Date.now() : +new Date(s));
                }}
              >
                {on("closing") && <Closing ctx={ctx} v={v} />}
                <h2>{t("Mikor végeztél?", "Wann warst du fertig?")}</h2>
                <input
                  required
                  name="end"
                  type="datetime-local"
                  defaultValue={stamp(Date.now())}
                />
                <button className="primary full">
                  {t("Munka befejezése", "Arbeit beenden")}
                </button>
              </form>
            ) : modal.kind === "conflicts" ? (
              conflicts.map(([key, c]) => (
                <section key={key}>
                  <h2>{labels[c.k] || t("Eltérés", "Konflikt")}</h2>
                  <p>
                    {t("Jelenlegi", "Aktuell")} ·{" "}
                    {name(d[c.k]?.[c.key]) ||
                      d[c.k]?.[c.key]?.place ||
                      date(c.time)}
                  </p>
                  <p>
                    {t("Másik változat", "Alternative")} ·{" "}
                    {name(c.value) || c.value?.place || date(c.time)}
                  </p>
                  <button
                    onClick={() =>
                      download(
                        new Blob([JSON.stringify(c.value)]),
                        "verzio.json",
                      )
                    }
                  >
                    <Download />
                    JSON
                  </button>
                  <button className="soft full" onClick={() => resolve(key, c)}>
                    {c.k === "active"
                      ? t("Mentés lezárt munkaként", "Als beendet sichern")
                      : t("Másik megtartása", "Alternative übernehmen")}
                  </button>
                  <button
                    className="full"
                    onClick={() =>
                      confirm(remove + "?") &&
                      edit((x) => {
                        delete x.conflicts[key];
                      })
                    }
                  >
                    {t("Jelenlegi megtartása", "Aktuelle behalten")}
                  </button>
                </section>
              ))
            ) : null}
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<Start />);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
