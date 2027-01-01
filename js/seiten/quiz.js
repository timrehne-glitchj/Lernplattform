import { ladeQuiz } from "../daten.js";
import { speichereQuizErgebnis } from "../fortschritt.js";
import { h, kursUrl, setzeTitel, starte, zurueckLink } from "../ui.js";

const normalisiere = (text) => text.trim().toLocaleLowerCase("de");

function mische(liste) {
  const kopie = [...liste];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

/** Liefert die Eingabefelder einer Frage und eine Funktion, die die Antwort auswertet (null = leer). */
function auswahl(frage) {
  const typ = frage.typ === "einfach" ? "radio" : "checkbox";
  const optionen = mische(frage.antworten.map((text, index) => ({ text, index }))).map(({ text, index }) => {
    const feld = h("input", { type: typ, name: "antwort", value: index, class: "size-5 shrink-0 accent-akzent" });
    const markierung = h("span", { class: "ml-auto shrink-0 text-sm font-semibold" });
    const zeile = h("label", {
      class: "flex cursor-pointer items-center gap-3 rounded-md border border-linie bg-flaeche p-4 has-checked:border-akzent",
    }, feld, h("span", {}, text), markierung);
    return { feld, index, markierung, zeile };
  });

  return {
    element: h("div", { class: "grid gap-3" }, optionen.map((option) => option.zeile)),
    werteAus() {
      if (!optionen.some(({ feld }) => feld.checked)) return null;
      let richtig = true;
      for (const { feld, index, markierung, zeile } of optionen) {
        const sollte = frage.richtig.includes(index);
        if (sollte !== feld.checked) richtig = false;
        if (sollte) {
          markierung.textContent = "✓ Richtig";
          zeile.classList.replace("bg-flaeche", "bg-akzent-zart");
        } else if (feld.checked) {
          markierung.textContent = "✗ Falsch";
          zeile.classList.replace("bg-flaeche", "bg-fehler-zart");
        }
      }
      return richtig;
    },
  };
}

function texteingabe(frage) {
  const feld = h("input", {
    type: "text",
    "aria-label": "Deine Antwort",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
    class: "w-full rounded-md border border-linie bg-flaeche p-4",
  });
  return {
    element: feld,
    loesung: `Lösung: ${frage.loesungen[0]}`,
    werteAus() {
      const antwort = normalisiere(feld.value);
      return antwort ? frage.loesungen.some((loesung) => normalisiere(loesung) === antwort) : null;
    },
  };
}

function quizAnsicht(quiz) {
  const buehne = h("div");
  let nummer = 0;
  let punkte = 0;

  /** Tauscht die Ansicht aus und setzt den Fokus auf deren Überschrift (Tastatur, Screenreader). */
  function zeige(fokus, ...elemente) {
    buehne.replaceChildren(...elemente);
    if (buehne.isConnected) fokus.focus();
  }

  function zeigeFrage() {
    const frage = quiz.fragen[nummer];
    const eingabe = frage.typ === "text" ? texteingabe(frage) : auswahl(frage);
    const rueckmeldung = h("div", { class: "mt-5", role: "status" });
    const knopf = h("button", { type: "submit", class: "knopf mt-5" }, "Antwort prüfen");
    const titel = h("h2", { class: "text-xl font-bold outline-none", tabindex: "-1" }, frage.frage);
    const felder = h("fieldset", { class: "min-w-0" },
      h("legend", { class: "mb-5" },
        titel,
        frage.typ === "mehrfach" && h("p", { class: "mt-1 text-sm text-leise" }, "Mehrere Antworten sind möglich.")),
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

      const richtig = eingabe.werteAus();
      if (richtig === null) {
        rueckmeldung.replaceChildren(h("p", { class: "text-fehler" }, "Bitte gib zuerst eine Antwort."));
        return;
      }

      geprueft = true;
      if (richtig) punkte += 1;
      felder.disabled = true;
      rueckmeldung.replaceChildren(
        h("div", { class: richtig ? "rounded-md bg-akzent-zart p-4" : "rounded-md bg-fehler-zart p-4" },
          h("p", { class: richtig ? "font-bold text-akzent" : "font-bold text-fehler" },
            richtig ? "✓ Richtig" : "✗ Leider falsch"),
          !richtig && eingabe.loesung && h("p", { class: "mt-1" }, eingabe.loesung),
          h("p", { class: "mt-1" }, frage.erklaerung)));
      knopf.textContent = nummer + 1 < quiz.fragen.length ? "Nächste Frage" : "Ergebnis anzeigen";
      knopf.focus();
    }

    zeige(titel,
      h("p", { class: "mb-2 text-sm text-leise" }, `Frage ${nummer + 1} von ${quiz.fragen.length}`),
      h("form", { onsubmit: absenden }, felder, rueckmeldung, knopf));
  }

  function zeigeErgebnis() {
    const prozent = Math.round((punkte / quiz.fragen.length) * 100);
    const bestanden = prozent >= quiz.bestehensgrenze;
    speichereQuizErgebnis(quiz.id, prozent, bestanden);

    const titel = h("h2", { class: "text-2xl font-bold outline-none", tabindex: "-1" },
      bestanden ? "Bestanden!" : "Noch nicht bestanden");
    zeige(titel,
      titel,
      h("p", { class: "mt-3" },
        `Du hast ${punkte} von ${quiz.fragen.length} Fragen richtig beantwortet (${prozent} %). ` +
        `Zum Bestehen brauchst du ${quiz.bestehensgrenze} %.`),
      h("div", { class: "mt-6 flex flex-wrap gap-3" },
        h("a", { href: kursUrl(quiz.kurs), class: "knopf" }, "Zurück zum Kurs"),
        h("button", {
          type: "button",
          class: "knopf-zweitrangig",
          onclick: () => {
            nummer = 0;
            punkte = 0;
            zeigeFrage();
          },
        }, "Quiz wiederholen")));
  }

  zeigeFrage();
  return buehne;
}

starte(async (parameter) => {
  const quiz = await ladeQuiz(parameter.get("id"));
  setzeTitel(quiz.titel);
  return [
    zurueckLink(kursUrl(quiz.kurs), "Zum Kurs"),
    h("h1", { class: "mb-8 text-3xl font-bold" }, quiz.titel),
    quizAnsicht(quiz),
  ];
});
