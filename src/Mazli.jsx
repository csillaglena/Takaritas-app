import React, { useState, useRef } from "react";
import { Sparkles, Copy, ExternalLink, Check } from "lucide-react";

export default function Mazli({ t, places, rooms }) {
  const [mode, choose] = useState(0),
    [body, write] = useState(""),
    [status, mark] = useState(""),
    [place, pick] = useState("");
  const preview = useRef(null);
  const options = [
    [
      t("Fordítás németre", "Auf Deutsch übersetzen"),
      "Fordítsd németre a következő szöveget. Takarításnál használatos, Ausztriában természetes kifejezéseket használj. A sorok sorrendjét tartsd meg.",
    ],
    [
      t("Fordítás magyarra", "Auf Ungarisch übersetzen"),
      "Fordítsd le magyarra a következő német szöveget.",
    ],
    [
      t("Üzenet az ügyfélnek", "Nachricht an Kunden"),
      "Írj rövid, udvarias német üzenetet az ügyfélnek, és add meg a magyar változatát is.",
    ],
    [
      t("Teendők jegyzetből", "Aufgaben aus Notizen"),
      "Készíts rövid, magyar nyelvű takarítási feladatlistát a jegyzetemből.",
    ],
    [t("Saját kérdés", "Eigene Frage"), ""],
  ];
  const text = [options[mode][1], body.trim()].filter(Boolean).join("\n\n");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      mark(text);
    } catch {
      preview.current?.focus();
      preview.current?.select();
      mark("manual");
    }
  }
  function change(value) {
    write(value);
    mark("");
  }
  return (
    <div className="mazli">
      <h1>
        <Sparkles /> {t("Kérdezd Mázlit!", "Frag Mázli!")}
      </h1>
      <section>
        <label>
          {t("Miben segítsen?", "Wobei brauchst du Hilfe?")}
          <select
            value={mode}
            onChange={(e) => {
              choose(Number(e.target.value));
              mark("");
            }}
          >
            {options.map(([label], i) => (
              <option value={i} key={i}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {mode === 0 && places.length > 0 && (
          <div className="row">
            <select
              aria-label={t("Munkahely", "Arbeitsort")}
              value={place}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">
                {t("Munkahely kiválasztása", "Arbeitsort wählen")}
              </option>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.hu}
                </option>
              ))}
            </select>
            <button
              className="soft full"
              disabled={!place || !rooms.some((r) => r.parent === place)}
              onClick={() =>
                change(
                  [
                    ...new Set([
                      ...body.split("\n"),
                      ...rooms
                        .filter((r) => r.parent === place)
                        .map((r) => r.hu),
                    ]),
                  ]
                    .filter(Boolean)
                    .join("\n"),
                )
              }
            >
              {t("Helyiségnevek hozzáadása", "Raumnamen hinzufügen")}
            </button>
          </div>
        )}
        <label>
          {t("Szöveg vagy kérdés", "Text oder Frage")}
          <textarea
            rows="4"
            value={body}
            placeholder={t(
              "Ide írj vagy illessz be szöveget…",
              "Text eingeben oder einfügen…",
            )}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <small>
          {t(
            "A piszkozat csak itt marad meg, amíg ezen a fülön vagy. Hagyd ki a bizalmas adatokat.",
            "Der Entwurf bleibt nur in dieser Ansicht. Lass vertrauliche Daten weg.",
          )}
        </small>
      </section>
      <section>
        <label>
          {t("Ezt másolod a vágólapra", "Das wird kopiert")}
          <textarea
            readOnly
            ref={preview}
            rows="5"
            value={body.trim() ? text : ""}
          />
        </label>
        <button className="primary full" disabled={!body.trim()} onClick={copy}>
          {status === text && text ? (
            <>
              <Check />
              {t("Kimásolva", "Kopiert")}
            </>
          ) : (
            <>
              <Copy />
              {t("Kérdés másolása", "Frage kopieren")}
            </>
          )}
        </button>
        {status === "manual" && (
          <p role="alert">
            {t(
              "Tartsd nyomva a fenti szöveget, majd válaszd a Másolást.",
              "Halte den Text oben gedrückt und wähle Kopieren.",
            )}
          </p>
        )}
        <a
          className="soft full"
          href="https://chatgpt.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink />
          {t("ChatGPT megnyitása", "ChatGPT öffnen")}
        </a>
        <p>
          {t(
            "Válaszd ki Mázli beszélgetését, majd illeszd be a kérdést. Te döntöd el, mikor küldöd el. A választ kézzel másolhatod vissza.",
            "Öffne den Chat mit Mázli und füge die Frage ein. Du entscheidest, wann du sie sendest. Die Antwort kannst du zurückkopieren.",
          )}
        </p>
      </section>
    </div>
  );
}
