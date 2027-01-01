import { ladeGruppen, ladeKurs } from "../daten.js";
import { kursFortschritt } from "../fortschritt.js";
import { abschnitt, buehne, fortschrittsbalken, h, kursUrl, setzeTitel, starte } from "../ui.js";

function umfang(kurs) {
  const teile = [`${kurs.lektionen.length} ${kurs.lektionen.length === 1 ? "Lektion" : "Lektionen"}`];
  if (kurs.uebung) teile.push("Übung");
  if (kurs.quiz) teile.push("Quiz");
  return `${teile.join(", ")}, ca. ${kurs.dauerMinuten} Minuten`;
}

/** Bild und Text nebeneinander; jedes zweite Thema ist gespiegelt. */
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
      h("h2", { class: "text-3xl leading-tight font-light" },
        h("a", { href: kursUrl(kurs.id), class: "underline-offset-8 after:absolute after:inset-0 group-hover:underline" }, kurs.titel)),
      h("p", { class: "mt-4 leading-relaxed" }, kurs.beschreibung),
      h("p", { class: "mt-4 mb-8 text-base text-leise" }, umfang(kurs)),
      fortschrittsbalken(kursFortschritt(kurs))),
  );
}

starte(async (parameter) => {
  const gruppe = (await ladeGruppen()).find(({ id }) => id === parameter.get("id"));
  if (!gruppe) throw new Error("Diese Lerngruppe gibt es nicht.");
  const kurse = await Promise.all(gruppe.kurse.map(ladeKurs));
  setzeTitel(gruppe.titel);
  return [
    buehne({ zurueck: { href: "index.html#gruppen", text: "Alle Lerngruppen" } },
      h("h1", { class: "text-4xl leading-tight font-light lg:text-5xl" }, gruppe.titel),
      h("p", { class: "mt-5" }, gruppe.beschreibung)),
    kurse.length
      ? h("div", { class: "breite py-16 lg:py-24" }, h("ul", { class: "grid gap-20 lg:gap-28" }, kurse.map(kursZeile)))
      : abschnitt({ marke: "Themen" }, h("p", {}, "Für diese Lerngruppe gibt es noch keine Übungen.")),
  ];
});
