import { ladeGruppen } from "../daten.js";
import { hatFortschritt, loescheFortschritt } from "../fortschritt.js";
import { abschnitt, buehne, gruppeUrl, h, pfeil, starte } from "../ui.js";

function gruppenKachel(gruppe) {
  return h(
    "li",
    {},
    h("a", {
      href: gruppeUrl(gruppe.id),
      class: "flex h-full min-h-72 flex-col bg-buehne-bild p-8 text-auf-buehne outline-offset-4 hover:bg-buehne",
    },
      h("h3", { class: "text-4xl font-light" }, gruppe.titel),
      h("p", { class: "mt-4 mb-8 text-auf-buehne-leise" }, gruppe.beschreibung),
      h("span", { class: "mt-auto font-bold" }, "Zu den Übungen ", pfeil())),
  );
}

async function baue() {
  const gruppen = await ladeGruppen();
  return [
    buehne({ bild: "start.svg", gross: true },
      h("h1", { class: "text-4xl leading-snug font-light lg:text-5xl lg:leading-snug" },
        "Mathe üben, in deinem Tempo."),
      h("p", { class: "mt-5 max-w-prose leading-relaxed" },
        "Mit Tipps, Lösungswegen und so vielen Versuchen, wie du brauchst."),
      h("a", { href: "#gruppen", class: "mt-8 inline-flex items-center gap-3 font-bold" }, "Lerngruppe wählen", pfeil())),
    abschnitt({ marke: "Lerngruppen", id: "gruppen" },
      h("p", { class: "text-2xl leading-relaxed font-light" },
        "Wähle deine Lerngruppe. Anmelden musst du dich nicht.")),
    h("div", { class: "breite pb-24" },
      h("ul", { class: "grid gap-5 md:grid-cols-3" }, gruppen.map(gruppenKachel)),
      hatFortschritt() &&
        h("button", {
          type: "button",
          class: "knopf-zweitrangig mt-16",
          onclick: () => {
            if (!confirm("Gesamten Fortschritt in diesem Browser löschen?")) return;
            loescheFortschritt();
            starte(baue);
          },
        }, "Fortschritt löschen")),
  ];
}

// Die Gruppen entstehen erst nach dem Laden, deshalb den Sprung zu #gruppen nachholen.
starte(baue).then(() => {
  if (location.hash === "#gruppen") document.querySelector("#gruppen")?.scrollIntoView();
});
