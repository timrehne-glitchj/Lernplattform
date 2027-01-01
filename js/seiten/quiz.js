import { erzeugeEingabe } from "../aufgaben.js";
import { ladeQuiz } from "../daten.js";
import { speichereQuizErgebnis } from "../fortschritt.js";
import { abschnitt, buehne, h, kursUrl, pfeil, setzeTitel, starte } from "../ui.js";

function quizAnsicht(quiz) {
  const ansicht = h("div");
  let nummer = 0;
  let punkte = 0;

  /** Tauscht die Ansicht aus und setzt den Fokus auf deren Überschrift (Tastatur, Screenreader). */
  function zeige(fokus, ...elemente) {
    ansicht.replaceChildren(...elemente);
    if (ansicht.isConnected) fokus.focus();
  }

  function zeigeFrage() {
    const frage = quiz.fragen[nummer];
    const eingabe = erzeugeEingabe(frage);
    const rueckmeldung = h("div", { class: "mt-6", role: "status" });
    const knopf = h("button", { type: "submit", class: "knopf mt-6" }, "Antwort prüfen");
    const titel = h("h2", { class: "text-2xl leading-snug font-light outline-none lg:text-3xl", tabindex: "-1" }, frage.frage);
    const felder = h("fieldset", { class: "min-w-0" },
      h("legend", { class: "mb-8" },
        titel,
        eingabe.hinweis && h("p", { class: "mt-2 text-base text-leise" }, eingabe.hinweis)),
      eingabe.element);
    let geprueft = false;

    function absenden(ereignis) {
      ereignis.preventDefault();
      if (geprueft) {
        nummer += 1;
        if (nummer < quiz.fragen.length) zeigeFrage();
        else zeigeErgebnis();
        return;
      }

      const { richtig, fehlt } = eingabe.pruefe();
      if (fehlt) {
        rueckmeldung.replaceChildren(h("p", { class: "text-fehler" }, fehlt));
        return;
      }

      geprueft = true;
      eingabe.zeigeLoesung();
      if (richtig) punkte += 1;
      felder.disabled = true;
      rueckmeldung.replaceChildren(
        h("div", { class: richtig ? "bg-richtig-zart p-5" : "bg-fehler-zart p-5" },
          h("p", { class: richtig ? "font-bold text-richtig" : "font-bold text-fehler" },
            richtig ? "✓ Richtig" : "✗ Leider falsch"),
          !richtig && eingabe.loesung && h("p", { class: "mt-1" }, eingabe.loesung),
          h("p", { class: "mt-1" }, frage.erklaerung)));
      knopf.textContent = nummer + 1 < quiz.fragen.length ? "Nächste Frage" : "Ergebnis anzeigen";
      knopf.focus();
    }

    zeige(titel,
      abschnitt({ marke: `Frage ${nummer + 1} von ${quiz.fragen.length}`, tag: "p" },
        h("form", { onsubmit: absenden }, felder, rueckmeldung, knopf)));
  }

  function zeigeErgebnis() {
    const prozent = Math.round((punkte / quiz.fragen.length) * 100);
    const bestanden = prozent >= quiz.bestehensgrenze;
    speichereQuizErgebnis(quiz.id, prozent, bestanden);

    const titel = h("h2", { class: "text-4xl font-light outline-none", tabindex: "-1" },
      bestanden ? "Bestanden!" : "Noch nicht bestanden");
    zeige(titel, abschnitt({ marke: "Ergebnis", tag: "p" },
      titel,
      h("p", { class: "mt-4" },
        `Du hast ${punkte} von ${quiz.fragen.length} Fragen richtig beantwortet (${prozent} %). ` +
        `Zum Bestehen brauchst du ${quiz.bestehensgrenze} %.`),
      h("div", { class: "mt-8 flex flex-wrap gap-3" },
        h("a", { href: kursUrl(quiz.kurs), class: "knopf" }, "Zurück zum Thema", pfeil()),
        h("button", {
          type: "button",
          class: "knopf-zweitrangig",
          onclick: () => {
            nummer = 0;
            punkte = 0;
            zeigeFrage();
          },
        }, "Quiz wiederholen"))));
  }

  zeigeFrage();
  return ansicht;
}

starte(async (parameter) => {
  const quiz = await ladeQuiz(parameter.get("id"));
  setzeTitel(quiz.titel);
  return [
    buehne({ zurueck: { href: kursUrl(quiz.kurs), text: "Zum Thema" } },
      h("h1", { class: "text-4xl leading-tight font-light lg:text-5xl" }, quiz.titel)),
    quizAnsicht(quiz),
  ];
});
