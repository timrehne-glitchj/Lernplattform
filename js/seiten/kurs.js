import { ladeKurs } from "../daten.js";
import { erledigteLektionen, kursFortschritt, markiereLektion, quizErgebnis } from "../fortschritt.js";
import { fortschrittsbalken, h, kursUrl, quizUrl, setzeTitel, starte, zurueckLink } from "../ui.js";

const BLOECKE = {
  absatz: ({ text }) => h("p", {}, text),
  ueberschrift: ({ text }) => h("h2", { class: "pt-4 text-xl font-bold" }, text),
  hinweis: ({ text }) => h("p", { class: "rounded-md bg-akzent-zart p-4" }, text),
  code: ({ text }) =>
    h("pre", { class: "overflow-x-auto rounded-md border border-linie bg-flaeche p-4 text-sm", tabindex: "0" },
      h("code", {}, text)),
  liste: ({ punkte }) =>
    h("ul", { class: "list-disc space-y-1 pl-6" }, punkte.map((punkt) => h("li", {}, punkt))),
};

function schritt(href, titel, status) {
  return h(
    "li",
    {},
    h("a", { href, class: "flex items-baseline justify-between gap-4 px-5 py-4 hover:bg-akzent-zart" },
      h("span", { class: "font-semibold" }, titel),
      h("span", { class: "shrink-0 text-sm text-leise" }, status)),
  );
}

function uebersicht(kurs) {
  setzeTitel(kurs.titel);
  const erledigt = erledigteLektionen(kurs.id);
  const naechste = kurs.lektionen.find((lektion) => !erledigt.has(lektion.id));
  const ergebnis = kurs.quiz && quizErgebnis(kurs.quiz);

  let weiter = null;
  if (naechste) {
    weiter = { href: kursUrl(kurs.id, naechste.id), text: erledigt.size ? "Weiterlernen" : "Kurs starten" };
  } else if (kurs.quiz && !ergebnis?.bestanden) {
    weiter = { href: quizUrl(kurs.quiz), text: "Zum Quiz" };
  }

  return [
    zurueckLink("index.html", "Alle Kurse"),
    h("h1", { class: "text-3xl font-bold" }, kurs.titel),
    h("p", { class: "mt-3 mb-6" }, kurs.beschreibung),
    fortschrittsbalken(kursFortschritt(kurs)),
    weiter
      ? h("a", { href: weiter.href, class: "knopf mt-6" }, weiter.text)
      : h("p", { class: "mt-6 font-semibold text-akzent" }, "Kurs abgeschlossen. Gut gemacht!"),
    h("ol", { class: "mt-8 divide-y divide-linie overflow-hidden rounded-lg border border-linie bg-flaeche" },
      kurs.lektionen.map((lektion) =>
        schritt(kursUrl(kurs.id, lektion.id), lektion.titel, erledigt.has(lektion.id) ? "✓ Erledigt" : "Offen")),
      kurs.quiz &&
        schritt(quizUrl(kurs.quiz), "Abschlussquiz",
          ergebnis ? `${ergebnis.bestanden ? "✓ Bestanden" : "Nicht bestanden"}, ${ergebnis.bestesErgebnis} %` : "Offen")),
  ];
}

function lektionsansicht(kurs, lektionId) {
  const index = kurs.lektionen.findIndex((lektion) => lektion.id === lektionId);
  if (index === -1) throw new Error(`Lektion „${lektionId}“ gibt es in diesem Kurs nicht.`);

  const lektion = kurs.lektionen[index];
  const vorherige = kurs.lektionen[index - 1];
  const naechste = kurs.lektionen[index + 1];
  setzeTitel(lektion.titel);

  let ziel = kursUrl(kurs.id);
  let text = "Kurs abschließen";
  if (naechste) {
    ziel = kursUrl(kurs.id, naechste.id);
    text = "Erledigt, weiter";
  } else if (kurs.quiz) {
    ziel = quizUrl(kurs.quiz);
    text = "Erledigt, zum Quiz";
  }

  return [
    zurueckLink(kursUrl(kurs.id), kurs.titel),
    h("p", { class: "text-sm text-leise" }, `Lektion ${index + 1} von ${kurs.lektionen.length}`),
    h("h1", { class: "mt-1 mb-6 text-3xl font-bold" }, lektion.titel),
    h("div", { class: "max-w-prose space-y-4 leading-relaxed" },
      lektion.inhalt.map((block) => BLOECKE[block.typ](block))),
    h("div", { class: "mt-10 flex flex-wrap gap-3" },
      vorherige && h("a", { href: kursUrl(kurs.id, vorherige.id), class: "knopf-zweitrangig" }, "Zurück"),
      h("button", {
        type: "button",
        class: "knopf",
        onclick: () => {
          markiereLektion(kurs.id, lektion.id);
          location.href = ziel;
        },
      }, text)),
  ];
}

starte(async (parameter) => {
  const kurs = await ladeKurs(parameter.get("id"));
  const lektionId = parameter.get("lektion");
  return lektionId ? lektionsansicht(kurs, lektionId) : uebersicht(kurs);
});
