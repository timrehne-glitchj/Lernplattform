import { erzeugeEingabe } from "../aufgaben.js";
import { ladeUebung } from "../daten.js";
import { geloesteAufgaben, markiereAufgabe } from "../fortschritt.js";
import { abschnitt, buehne, h, kursUrl, pfeil, setzeTitel, starte } from "../ui.js";

const NIVEAUS = ["Basis", "Mittel", "Knifflig"];

function aufgabenAnsicht(aufgabe, nummer, istGeloest, beiGeloest) {
  const eingabe = erzeugeEingabe(aufgabe, `antwort-${aufgabe.id}`);
  const status = h("span", { class: "text-base font-bold text-richtig" }, istGeloest ? "✓ Gelöst" : "");
  const rueckmeldung = h("div", { class: "mt-5 outline-none", role: "status", tabindex: "-1" });
  const tipp = h("p", { class: "mt-5 border-l-2 border-akzent bg-akzent-zart p-5", hidden: true }, aufgabe.tipp);

  const loesungswegBox = (klasse, titel, mitLoesung) =>
    h("div", { class: klasse },
      titel,
      mitLoesung && eingabe.loesung && h("p", { class: "mt-1 font-bold" }, eingabe.loesung),
      h("ul", { class: "mt-2 space-y-1" }, aufgabe.loesungsweg.map((schritt) => h("li", {}, schritt))));

  function beende(inhalt) {
    eingabe.zeigeLoesung();
    felder.disabled = true;
    knoepfe.hidden = true;
    rueckmeldung.replaceChildren(inhalt);
    rueckmeldung.focus({ preventScroll: true });
  }

  const loesungKnopf = h("button", {
    type: "button",
    class: "knopf-zweitrangig",
    hidden: true,
    onclick: () =>
      beende(loesungswegBox("bg-akzent-zart p-5", h("p", { class: "font-bold" }, "So geht es"), true)),
  }, "Lösung anzeigen");
  const tippKnopf = h("button", {
    type: "button",
    class: "knopf-zweitrangig",
    onclick: () => {
      tipp.hidden = false;
      tippKnopf.hidden = true;
    },
  }, "Tipp");
  const knoepfe = h("div", { class: "mt-6 flex flex-wrap gap-3" },
    h("button", { type: "submit", class: "knopf" }, "Prüfen"), tippKnopf, loesungKnopf);

  const felder = h("fieldset", { class: "min-w-0" },
    h("legend", { class: "mb-6 w-full" },
      h("span", { class: "flex justify-between gap-4" },
        h("span", { class: "text-base text-leise" }, `Aufgabe ${nummer}`), status),
      h("span", { class: "mt-2 block text-xl leading-relaxed" }, aufgabe.frage),
      eingabe.hinweis && h("span", { class: "mt-1 block text-base text-leise" }, eingabe.hinweis)),
    eingabe.element);

  function absenden(ereignis) {
    ereignis.preventDefault();
    const ergebnis = eingabe.pruefe();
    if (ergebnis.fehlt) {
      rueckmeldung.replaceChildren(h("p", { class: "text-fehler" }, ergebnis.fehlt));
    } else if (ergebnis.richtig) {
      beende(loesungswegBox("bg-richtig-zart p-5", h("p", { class: "font-bold text-richtig" }, "✓ Richtig"), false));
      status.textContent = "✓ Gelöst";
      beiGeloest(aufgabe.id);
    } else {
      loesungKnopf.hidden = false;
      rueckmeldung.replaceChildren(
        h("p", { class: "bg-fehler-zart p-5 font-bold text-fehler" }, "✗ Noch nicht richtig. Versuch es noch einmal."));
    }
  }

  return h("li", { class: "border-t border-linie py-10 first:border-0 first:pt-0" },
    h("form", { onsubmit: absenden }, felder, tipp, rueckmeldung, knoepfe));
}

function uebungsAnsicht(uebung) {
  const geloest = geloesteAufgaben(uebung.id);
  const gesamt = uebung.aufgaben.length;
  const stand = h("p", { class: "mt-5", role: "status" });
  const zeigeStand = () => {
    const anzahl = uebung.aufgaben.filter(({ id }) => geloest.has(id)).length;
    stand.textContent = anzahl === gesamt ? `✓ Alle ${gesamt} Aufgaben gelöst` : `${anzahl} von ${gesamt} Aufgaben gelöst`;
    return anzahl === gesamt;
  };
  const beiGeloest = (id) => {
    geloest.add(id);
    markiereAufgabe(uebung.id, id, zeigeStand());
  };
  zeigeStand();

  const ansichten = uebung.aufgaben.map((aufgabe, index) => ({
    niveau: aufgabe.niveau,
    element: aufgabenAnsicht(aufgabe, index + 1, geloest.has(aufgabe.id), beiGeloest),
  }));
  return [
    buehne({ zurueck: { href: kursUrl(uebung.kurs), text: "Zum Thema" } },
      h("h1", { class: "text-4xl leading-tight font-light lg:text-5xl" }, uebung.titel), stand),
    ...NIVEAUS.map((name, index) => {
      const elemente = ansichten.filter(({ niveau }) => niveau === index + 1).map(({ element }) => element);
      return elemente.length > 0 && abschnitt({ marke: name }, h("ul", {}, elemente));
    }),
    h("div", { class: "breite flex flex-wrap gap-3 pb-24" },
      h("a", { href: kursUrl(uebung.kurs), class: "knopf" }, "Zurück zum Thema", pfeil()),
      h("button", {
        type: "button",
        class: "knopf-zweitrangig",
        onclick: () => {
          starte(() => uebungsAnsicht(uebung));
          scrollTo(0, 0);
        },
      }, "Noch einmal üben")),
  ];
}

starte(async (parameter) => {
  const uebung = await ladeUebung(parameter.get("id"));
  setzeTitel(uebung.titel);
  return uebungsAnsicht(uebung);
});
