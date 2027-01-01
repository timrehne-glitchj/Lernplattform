import { ladeAlleKurse } from "../daten.js";
import { kursFortschritt, loescheFortschritt } from "../fortschritt.js";
import { abschnitt, buehne, fortschrittsbalken, h, kursUrl, pfeil, starte } from "../ui.js";

/** Bild und Text nebeneinander; jeder zweite Kurs ist gespiegelt. */
function kursZeile(kurs, index) {
  const gespiegelt = index % 2 === 1;
  return h(
    "li",
    { class: "group relative grid items-center gap-8 lg:grid-cols-12 lg:gap-16" },
    h("div", {
      class: gespiegelt
        ? "flex aspect-4/3 items-center justify-center bg-buehne-bild p-10 lg:order-last lg:col-span-7"
        : "flex aspect-4/3 items-center justify-center bg-buehne-bild p-10 lg:col-span-7",
    }, kurs.bild && h("img", { src: `bilder/${kurs.bild}`, alt: "", loading: "lazy", class: "size-full object-contain" })),
    h("div", { class: "lg:col-span-5" },
      h("h3", { class: "text-3xl leading-tight font-light" },
        h("a", { href: kursUrl(kurs.id), class: "underline-offset-8 after:absolute after:inset-0 group-hover:underline" }, kurs.titel)),
      h("p", { class: "mt-4 leading-relaxed" }, kurs.beschreibung),
      h("p", { class: "mt-4 mb-8 text-base text-leise" },
        `${kurs.lektionen.length} Lektionen${kurs.quiz ? " und Quiz" : ""}, ca. ${kurs.dauerMinuten} Minuten`),
      fortschrittsbalken(kursFortschritt(kurs))),
  );
}

async function baue() {
  const kurse = await ladeAlleKurse();
  const hatFortschritt = kurse.some((kurs) => kursFortschritt(kurs).fertig > 0);
  return [
    buehne({ bild: "start.svg", gross: true },
      h("h1", { class: "text-4xl leading-snug font-light lg:text-5xl lg:leading-snug" },
        "Lerne in kurzen Lektionen und prüfe dein Wissen im Quiz."),
      h("a", { href: "#kurse", class: "mt-8 inline-flex items-center gap-3 font-bold" }, "Kurse entdecken", pfeil())),
    abschnitt({ marke: "Kurse", id: "kurse" },
      h("p", { class: "text-2xl leading-relaxed font-light" },
        "Such dir ein Thema aus und fang direkt an. Ein Konto brauchst du nicht.")),
    h("div", { class: "breite pb-24" },
      h("ul", { class: "grid gap-20 lg:gap-28" }, kurse.map(kursZeile)),
      hatFortschritt &&
        h("button", {
          type: "button",
          class: "knopf-zweitrangig mt-20",
          onclick: () => {
            if (!confirm("Gesamten Fortschritt in diesem Browser löschen?")) return;
            loescheFortschritt();
            starte(baue);
          },
        }, "Fortschritt löschen")),
  ];
}

// Die Kurse entstehen erst nach dem Laden, deshalb den Sprung zu #kurse nachholen.
starte(baue).then(() => {
  if (location.hash === "#kurse") document.querySelector("#kurse")?.scrollIntoView();
});
