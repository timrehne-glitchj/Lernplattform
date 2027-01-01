import { ladeAlleKurse } from "../daten.js";
import { kursFortschritt, loescheFortschritt } from "../fortschritt.js";
import { fortschrittsbalken, h, kursUrl, starte } from "../ui.js";

function kursKarte(kurs) {
  const fortschritt = kursFortschritt(kurs);
  return h(
    "li",
    { class: "relative rounded-lg border border-linie bg-flaeche p-6 hover:border-akzent" },
    h("h2", { class: "text-xl font-bold" },
      h("a", { href: kursUrl(kurs.id), class: "after:absolute after:inset-0" }, kurs.titel)),
    h("p", { class: "mt-2" }, kurs.beschreibung),
    h("p", { class: "mt-2 mb-5 text-sm text-leise" },
      `${kurs.lektionen.length} Lektionen${kurs.quiz ? " und Quiz" : ""}, ca. ${kurs.dauerMinuten} Minuten`),
    fortschrittsbalken(fortschritt),
  );
}

async function baue() {
  const kurse = await ladeAlleKurse();
  const hatFortschritt = kurse.some((kurs) => kursFortschritt(kurs).fertig > 0);
  return [
    h("h1", { class: "text-3xl font-bold" }, "Kurse"),
    h("p", { class: "mt-2 mb-8 text-leise" }, "Ohne Anmeldung: Kurs auswählen und loslegen."),
    h("ul", { class: "grid gap-5" }, kurse.map(kursKarte)),
    hatFortschritt &&
      h("button", {
        type: "button",
        class: "knopf-zweitrangig mt-8",
        onclick: () => {
          if (!confirm("Gesamten Fortschritt in diesem Browser löschen?")) return;
          loescheFortschritt();
          starte(baue);
        },
      }, "Fortschritt löschen"),
  ];
}

starte(baue);
