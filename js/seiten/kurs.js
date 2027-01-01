import { ladeGruppen, ladeKurs } from "../daten.js";
import { erledigteLektionen, kursFortschritt, markiereLektion, quizErgebnis, uebungFertig } from "../fortschritt.js";
import { abschnitt, buehne, fortschrittsbalken, gruppeUrl, h, kursUrl, pfeil, quizUrl, setzeTitel, starte, uebungUrl } from "../ui.js";

const BLOECKE = {
  absatz: ({ text }) => h("p", {}, text),
  ueberschrift: ({ text }) => h("h2", { class: "pt-6 text-2xl font-light" }, text),
  hinweis: ({ text }) => h("p", { class: "border-l-2 border-akzent bg-akzent-zart p-5" }, text),
  code: ({ text }) =>
    h("pre", { class: "overflow-x-auto bg-buehne p-5 text-base text-auf-buehne", tabindex: "0" },
      h("code", {}, text)),
  liste: ({ punkte }) =>
    h("ul", { class: "list-disc space-y-1 pl-6" }, punkte.map((punkt) => h("li", {}, punkt))),
};

function schritt(href, titel, status) {
  return h(
    "li",
    {},
    h("a", { href, class: "flex items-baseline justify-between gap-4 py-5 underline-offset-8 hover:underline" },
      h("span", { class: "text-xl" }, titel),
      h("span", { class: "shrink-0 text-base text-leise" }, status)),
  );
}

function uebersicht(kurs, gruppe) {
  setzeTitel(kurs.titel);
  const erledigt = erledigteLektionen(kurs.id);
  const naechste = kurs.lektionen.find((lektion) => !erledigt.has(lektion.id));
  const uebungOffen = kurs.uebung && !uebungFertig(kurs.uebung);
  const ergebnis = kurs.quiz && quizErgebnis(kurs.quiz);

  let weiter = null;
  if (naechste) {
    weiter = { href: kursUrl(kurs.id, naechste.id), text: erledigt.size ? "Weiterlernen" : "Thema starten" };
  } else if (uebungOffen) {
    weiter = { href: uebungUrl(kurs.uebung), text: "Zur Übung" };
  } else if (kurs.quiz && !ergebnis?.bestanden) {
    weiter = { href: quizUrl(kurs.quiz), text: "Zum Quiz" };
  }

  return [
    buehne({ bild: kurs.bild, zurueck: gruppe ? { href: gruppeUrl(gruppe.id), text: gruppe.titel } : { href: "index.html", text: "Übersicht" } },
      h("h1", { class: "text-4xl leading-tight font-light lg:text-5xl" }, kurs.titel),
      h("p", { class: "mt-5 mb-8 max-w-prose leading-relaxed" }, kurs.beschreibung),
      weiter
        ? h("div", { class: "flex flex-wrap items-center gap-x-8 gap-y-5" },
            h("a", { href: weiter.href, class: "knopf-hell" }, weiter.text, pfeil()),
            naechste && uebungOffen &&
              h("a", { href: uebungUrl(kurs.uebung), class: "font-bold underline-offset-8 hover:underline" }, "Direkt zur Übung"))
        : h("p", { class: "font-bold" }, "✓ Thema abgeschlossen. Gut gemacht!")),
    abschnitt({ marke: "Inhalt" },
      fortschrittsbalken(kursFortschritt(kurs)),
      h("ol", { class: "mt-8 divide-y divide-linie border-y border-linie" },
        kurs.lektionen.map((lektion) =>
          schritt(kursUrl(kurs.id, lektion.id), lektion.titel, erledigt.has(lektion.id) ? "✓ Erledigt" : "Offen")),
        kurs.uebung && schritt(uebungUrl(kurs.uebung), "Übung", uebungOffen ? "Offen" : "✓ Erledigt"),
      kurs.quiz &&
          schritt(quizUrl(kurs.quiz), "Abschlussquiz",
            ergebnis ? `${ergebnis.bestanden ? "✓ Bestanden" : "Nicht bestanden"}, ${ergebnis.bestesErgebnis} %` : "Offen"))),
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
  let text = "Thema abschließen";
  if (naechste) {
    ziel = kursUrl(kurs.id, naechste.id);
    text = "Erledigt, weiter";
  } else if (kurs.uebung) {
    ziel = uebungUrl(kurs.uebung);
    text = "Erledigt, zur Übung";
  } else if (kurs.quiz) {
    ziel = quizUrl(kurs.quiz);
    text = "Erledigt, zum Quiz";
  }

  return [
    buehne({ zurueck: { href: kursUrl(kurs.id), text: kurs.titel } },
      h("h1", { class: "text-4xl leading-tight font-light lg:text-5xl" }, lektion.titel)),
    abschnitt({ marke: `Lektion ${index + 1} von ${kurs.lektionen.length}`, tag: "p" },
      h("div", { class: "max-w-prose space-y-4 leading-relaxed" },
        lektion.inhalt.map((block) => BLOECKE[block.typ](block))),
      h("div", { class: "mt-12 flex flex-wrap gap-3" },
        vorherige && h("a", { href: kursUrl(kurs.id, vorherige.id), class: "knopf-zweitrangig" }, "Zurück"),
        h("button", {
          type: "button",
          class: "knopf",
          onclick: () => {
            markiereLektion(kurs.id, lektion.id);
            location.href = ziel;
          },
        }, text, pfeil()))),
  ];
}

starte(async (parameter) => {
  const kurs = await ladeKurs(parameter.get("id"));
  const lektionId = parameter.get("lektion");
  if (lektionId) return lektionsansicht(kurs, lektionId);
  const gruppe = (await ladeGruppen()).find(({ kurse }) => kurse.includes(kurs.id));
  return uebersicht(kurs, gruppe);
});
