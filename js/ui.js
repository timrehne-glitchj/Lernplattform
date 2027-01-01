import { speicherVerfuegbar } from "./fortschritt.js";

/**
 * Erzeugt ein DOM-Element. Texte werden als Textknoten eingefügt, nie als HTML.
 * Eigenschaften mit `on…` werden zu Event-Listenern, `null`/`false` wird ausgelassen.
 */
export function h(tag, eigenschaften = {}, ...kinder) {
  const element = document.createElement(tag);
  for (const [name, wert] of Object.entries(eigenschaften)) {
    if (wert === null || wert === undefined || wert === false) continue;
    if (name.startsWith("on")) element.addEventListener(name.slice(2), wert);
    else element.setAttribute(name, wert === true ? "" : wert);
  }
  element.append(...kinder.flat().filter((kind) => kind !== null && kind !== undefined && kind !== false));
  return element;
}

export function fortschrittsbalken({ fertig, gesamt, prozent }) {
  const fuellung = h("div", { class: "h-full rounded-full bg-akzent" });
  fuellung.style.width = `${prozent}%`;
  return h(
    "div",
    {},
    h("p", { class: "mb-2 text-sm text-leise" }, `${fertig} von ${gesamt} Schritten erledigt`),
    h("div", { class: "h-2 overflow-hidden rounded-full bg-akzent-zart", "aria-hidden": "true" }, fuellung),
  );
}

export function zurueckLink(href, text) {
  return h("a", { href, class: "mb-6 inline-block text-akzent underline underline-offset-4" }, `← ${text}`);
}

export const kursUrl = (kursId, lektionId) =>
  `kurs.html?id=${kursId}${lektionId ? `&lektion=${lektionId}` : ""}`;
export const quizUrl = (quizId) => `quiz.html?id=${quizId}`;

export function setzeTitel(titel) {
  document.title = `${titel} – Lernplattform`;
}

/** Ersetzt den Seiteninhalt durch das Ergebnis von `baue` und zeigt Fehler lesbar an. */
export async function starte(baue) {
  const inhalt = document.querySelector("#inhalt");
  try {
    const elemente = [await baue(new URLSearchParams(location.search))].flat();
    const hinweis = !speicherVerfuegbar() &&
      h("p", { class: "mb-8 rounded-md bg-fehler-zart p-4 text-fehler" },
        "Dein Browser blockiert den Speicher dieser Seite. Du kannst lernen, aber dein Fortschritt geht verloren.");
    inhalt.replaceChildren(...[hinweis, ...elemente].filter(Boolean));
  } catch (fehler) {
    console.error(fehler);
    inhalt.replaceChildren(
      h("h1", { class: "mb-3 text-3xl font-bold" }, "Inhalt nicht gefunden"),
      h("p", { class: "mb-6" }, "Der Inhalt konnte nicht geladen werden. Prüfe die Adresse oder wähle einen Kurs aus der Übersicht."),
      h("a", { href: "index.html", class: "knopf" }, "Zur Kursübersicht"),
    );
  }
}
