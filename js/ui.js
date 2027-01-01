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
  const fuellung = h("div", { class: "h-full bg-akzent" });
  fuellung.style.width = `${prozent}%`;
  return h(
    "div",
    {},
    h("p", { class: "mb-3 text-base text-leise" }, `${fertig} von ${gesamt} Schritten erledigt`),
    h("div", { class: "h-1 bg-linie", "aria-hidden": "true" }, fuellung),
  );
}

export const pfeil = () => h("span", { class: "pfeil", "aria-hidden": "true" }, "→");

/** Dunkelblauer Kopfbereich; `bild` liegt in /bilder und füllt die rechte Seite. */
export function buehne({ bild, zurueck, gross = false }, ...kinder) {
  return h(
    "div",
    { class: "relative bg-buehne text-auf-buehne" },
    h("div", { class: gross ? "breite flex items-center py-16 lg:min-h-[78svh]" : "breite flex items-center py-12 lg:py-20" },
      h("div", { class: bild ? "w-full lg:w-1/2" : "w-full max-w-4xl" },
        zurueck &&
          h("a", { href: zurueck.href, class: "mb-8 inline-block text-base text-auf-buehne-leise underline-offset-8 hover:underline" },
            `← ${zurueck.text}`),
        kinder)),
    bild &&
      h("div", { class: "flex h-72 items-center justify-center bg-buehne-bild p-8 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-2/5 lg:p-14" },
        h("img", { src: `bilder/${bild}`, alt: "", class: "size-full object-contain" })),
  );
}

/** Abschnitt mit kleiner Überschrift links und Inhalt rechts. */
export function abschnitt({ marke, id, tag = "h2" }, ...kinder) {
  return h(
    "section",
    { id, class: "breite grid gap-8 py-16 lg:grid-cols-12 lg:gap-16 lg:py-24" },
    h("div", { class: "lg:col-span-4" }, h(tag, { class: "marke lg:mt-1" }, marke)),
    h("div", { class: "min-w-0 lg:col-span-8" }, kinder),
  );
}

export const kursUrl = (kursId, lektionId) =>
  `kurs.html?id=${kursId}${lektionId ? `&lektion=${lektionId}` : ""}`;
export const gruppeUrl = (gruppeId) => `gruppe.html?id=${gruppeId}`;
export const uebungUrl = (uebungId) => `uebung.html?id=${uebungId}`;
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
      h("p", { class: "bg-fehler-zart px-5 py-4 text-fehler lg:px-16" },
        "Dein Browser blockiert den Speicher dieser Seite. Du kannst lernen, aber dein Fortschritt geht verloren.");
    inhalt.replaceChildren(...[hinweis, ...elemente].filter(Boolean));
  } catch (fehler) {
    console.error(fehler);
    inhalt.replaceChildren(
      buehne({},
        h("h1", { class: "mb-4 text-4xl font-light lg:text-5xl" }, "Inhalt nicht gefunden"),
        h("p", { class: "mb-8" }, "Der Inhalt konnte nicht geladen werden. Prüfe die Adresse oder wähle deine Lerngruppe aus der Übersicht."),
        h("a", { href: "index.html", class: "knopf-hell" }, "Zur Übersicht", pfeil())),
    );
  }
}
