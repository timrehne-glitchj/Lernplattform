// Eingabefelder und Auswertung für alle Aufgabentypen; genutzt von Übung und Quiz.
import { h } from "./ui.js";

const HOCHZAHLEN = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9 };

const ohneLeerzeichen = (text) => text.replace(/\s/g, "").replace(/[−–]/g, "-");

/** Liest „3,5“, „3.5“, „-2“, „4/3“ oder „x = 3“; liefert NaN, wenn es keine Zahl ist. */
export function leseZahl(text, einheit = "") {
  let wert = ohneLeerzeichen(text).replace(/^.*=/, "");
  const kurzeEinheit = ohneLeerzeichen(einheit);
  if (kurzeEinheit && wert.endsWith(kurzeEinheit)) wert = wert.slice(0, -kurzeEinheit.length);
  const teile = wert.match(/^([-+]?\d+(?:[.,]\d+)?)(?:\/(\d+(?:[.,]\d+)?))?$/);
  if (!teile) return NaN;
  const [zaehler, nenner] = [teile[1], teile[2] ?? "1"].map((teil) => Number(teil.replace(",", ".")));
  return nenner === 0 ? NaN : zaehler / nenner;
}

/** Vereinheitlicht einfache Summenterme: Schreibweise der Potenzen und Reihenfolge sind egal. */
export function normalisiereTerm(text) {
  return ohneLeerzeichen(text)
    .toLowerCase()
    .replace(/^.*=/, "")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (hoch) => `^${[...hoch].map((zeichen) => HOCHZAHLEN[zeichen]).join("")}`)
    .replace(/[·*]/g, "")
    .replace(/,/g, ".")
    .split(/(?=[+-])/)
    .map((summand) => summand.replace(/^\+/, "").replace(/^(-?)1x/, "$1x"))
    .sort()
    .join("+");
}

const normalisiereText = (text) => text.trim().toLocaleLowerCase("de");

function mische(liste) {
  const kopie = [...liste];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

function auswahl(aufgabe, name) {
  const typ = aufgabe.typ === "einfach" ? "radio" : "checkbox";
  const optionen = mische(aufgabe.antworten.map((text, index) => ({ text, index }))).map(({ text, index }) => {
    const feld = h("input", { type: typ, name, value: index, class: "size-5 shrink-0 accent-akzent" });
    const markierung = h("span", { class: "ml-auto shrink-0 text-base font-bold" });
    const zeile = h("label", {
      class: "flex cursor-pointer items-center gap-4 border border-linie bg-grund p-5 hover:border-akzent has-checked:border-akzent",
    }, feld, h("span", {}, text), markierung);
    return { feld, markierung, zeile, sollte: aufgabe.richtig.includes(index) };
  });

  return {
    element: h("div", { class: "grid gap-3" }, optionen.map((option) => option.zeile)),
    hinweis: aufgabe.typ === "mehrfach" ? "Mehrere Antworten sind möglich." : null,
    pruefe() {
      if (!optionen.some(({ feld }) => feld.checked)) return { fehlt: "Bitte gib zuerst eine Antwort." };
      return { richtig: optionen.every(({ feld, sollte }) => feld.checked === sollte) };
    },
    zeigeLoesung() {
      for (const { feld, markierung, zeile, sollte } of optionen) {
        if (sollte) {
          markierung.textContent = "✓ Richtig";
          zeile.classList.replace("bg-grund", "bg-richtig-zart");
        } else if (feld.checked) {
          markierung.textContent = "✗ Falsch";
          zeile.classList.replace("bg-grund", "bg-fehler-zart");
        }
      }
    },
  };
}

const FREITEXT = {
  text: (aufgabe) => ({
    loesung: aufgabe.loesungen?.[0],
    vergleiche: (wert) => aufgabe.loesungen.some((loesung) => normalisiereText(loesung) === normalisiereText(wert)),
  }),
  term: (aufgabe) => ({
    hinweis: "Potenzen schreibst du mit ^, zum Beispiel 3x^2.",
    loesung: aufgabe.loesungen?.[0],
    vergleiche: (wert) => aufgabe.loesungen.some((loesung) => normalisiereTerm(loesung) === normalisiereTerm(wert)),
  }),
  zahl: (aufgabe) => ({
    loesung: `${aufgabe.loesungstext ?? String(aufgabe.loesung).replace(".", ",").replace("-", "−")}${aufgabe.einheit ? ` ${aufgabe.einheit}` : ""}`,
    formatfehler: (wert) =>
      Number.isNaN(leseZahl(wert, aufgabe.einheit)) ? "Bitte gib nur eine Zahl ein, zum Beispiel 2,5 oder 3/4." : null,
    vergleiche: (wert) => Math.abs(leseZahl(wert, aufgabe.einheit) - aufgabe.loesung) <= (aufgabe.toleranz ?? 1e-9),
  }),
};

function freitext(aufgabe) {
  const { hinweis, loesung, formatfehler, vergleiche } = FREITEXT[aufgabe.typ](aufgabe);
  const feld = h("input", {
    type: "text",
    "aria-label": "Deine Antwort",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
    class: "w-full max-w-sm border border-linie bg-grund p-4 hover:border-akzent",
  });
  return {
    element: h("div", { class: "flex items-center gap-3" }, feld, aufgabe.einheit && h("span", {}, aufgabe.einheit)),
    hinweis,
    loesung: `Lösung: ${loesung}`,
    pruefe() {
      if (!feld.value.trim()) return { fehlt: "Bitte gib zuerst eine Antwort." };
      const fehlt = formatfehler?.(feld.value);
      return fehlt ? { fehlt } : { richtig: vergleiche(feld.value) };
    },
    zeigeLoesung() {},
  };
}

/**
 * Liefert `element` (Eingabe), `hinweis` (zur Eingabe), `loesung` (Text, nur bei Freitext),
 * `pruefe()` → `{ richtig }` oder `{ fehlt: Meldung }` und `zeigeLoesung()`.
 */
export const erzeugeEingabe = (aufgabe, name = "antwort") =>
  aufgabe.typ === "einfach" || aufgabe.typ === "mehrfach" ? auswahl(aufgabe, name) : freitext(aufgabe);
