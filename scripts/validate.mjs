// Prüft alle JSON-Dateien in /data, damit fehlerhafte Inhalte nicht veröffentlicht werden.
import { existsSync, readdirSync, readFileSync } from "node:fs";

const DATEN = new URL("../data/", import.meta.url);
const ID = /^[a-z0-9-]+$/;
const fehler = [];

const istText = (wert) => typeof wert === "string" && wert.trim() !== "";
const istTextliste = (wert) => Array.isArray(wert) && wert.length > 0 && wert.every(istText);
const istListe = (wert) => Array.isArray(wert) && wert.length > 0;

function pruefe(bedingung, ort, meldung) {
  if (!bedingung) fehler.push(`${ort}: ${meldung}`);
  return Boolean(bedingung);
}

function lies(pfad) {
  try {
    const daten = JSON.parse(readFileSync(new URL(pfad, DATEN), "utf8"));
    if (pruefe(typeof daten === "object" && daten !== null, pfad, "muss ein Objekt enthalten")) return daten;
  } catch (e) {
    fehler.push(`${pfad}: ${e.message}`);
  }
  return {};
}

function liesOrdner(ordner) {
  const dateien = readdirSync(new URL(`${ordner}/`, DATEN)).filter((name) => name.endsWith(".json"));
  return new Map(dateien.map((name) => {
    const id = name.slice(0, -".json".length);
    const daten = lies(`${ordner}/${name}`);
    pruefe(ID.test(id) && daten.id === id, `${ordner}/${name}`, "`id` muss gültig sein und dem Dateinamen entsprechen");
    return [id, daten];
  }));
}

function pruefeBlock(block, ort) {
  if (["absatz", "ueberschrift", "hinweis", "code"].includes(block?.typ)) {
    pruefe(istText(block.text), ort, "`text` fehlt");
  } else if (block?.typ === "liste") {
    pruefe(istTextliste(block.punkte), ort, "`punkte` muss eine Liste von Texten sein");
  } else {
    pruefe(false, ort, `unbekannter Blocktyp „${block?.typ}“`);
  }
}

function pruefeFrage(frage, ort) {
  pruefe(istText(frage?.frage), ort, "`frage` fehlt");
  if (frage?.typ === "zahl") {
    pruefe(Number.isFinite(frage.loesung), ort, "`loesung` muss eine Zahl sein (mit Punkt, ohne Anführungszeichen)");
    pruefe(frage.toleranz === undefined || frage.toleranz >= 0, ort, "`toleranz` ist ungültig");
  } else if (frage?.typ === "text" || frage?.typ === "term") {
    pruefe(istTextliste(frage.loesungen), ort, "`loesungen` muss eine Liste von Texten sein");
  } else if (frage?.typ === "einfach" || frage?.typ === "mehrfach") {
    if (!pruefe(istTextliste(frage.antworten) && frage.antworten.length > 1, ort, "mindestens zwei `antworten` nötig")) return;
    if (!pruefe(istListe(frage.richtig), ort, "`richtig` fehlt")) return;
    pruefe(frage.richtig.every((i) => Number.isInteger(i) && i >= 0 && i < frage.antworten.length), ort, "`richtig` verweist auf eine Antwort, die es nicht gibt");
    pruefe(new Set(frage.richtig).size === frage.richtig.length, ort, "`richtig` enthält doppelte Einträge");
    if (frage.typ === "einfach") pruefe(frage.richtig.length === 1, ort, "genau eine richtige Antwort nötig");
  } else {
    pruefe(false, ort, `unbekannter Fragetyp „${frage?.typ}“`);
  }
}

const kurse = liesOrdner("kurse");
const uebungen = liesOrdner("uebungen");
const quizze = liesOrdner("quizze");
const { gruppen } = lies("gruppen.json");

if (pruefe(istListe(gruppen), "gruppen.json", "`gruppen` muss eine Liste sein")) {
  const ids = gruppen.map((gruppe) => gruppe?.id);
  pruefe(new Set(ids).size === ids.length, "gruppen.json", "enthält doppelte IDs");
  for (const gruppe of gruppen) {
    const ort = `gruppen.json, „${gruppe?.id}“`;
    pruefe(ID.test(gruppe?.id ?? ""), ort, "`id` ist ungültig");
    pruefe(istText(gruppe?.titel), ort, "`titel` fehlt");
    pruefe(istText(gruppe?.beschreibung), ort, "`beschreibung` fehlt");
    if (!pruefe(Array.isArray(gruppe?.kurse), ort, "`kurse` muss eine Liste sein")) continue;
    for (const id of gruppe.kurse) pruefe(kurse.has(id), ort, `kurse/${id}.json fehlt`);
  }
  for (const id of kurse.keys()) {
    if (!gruppen.some((gruppe) => gruppe?.kurse?.includes?.(id))) {
      console.log(`Hinweis: Kurs „${id}“ gehört zu keiner Lerngruppe und ist nur über seinen Link erreichbar.`);
    }
  }
}

for (const [id, kurs] of kurse) {
  const ort = `kurse/${id}.json`;
  pruefe(istText(kurs.titel), ort, "`titel` fehlt");
  pruefe(istText(kurs.beschreibung), ort, "`beschreibung` fehlt");
  pruefe(kurs.dauerMinuten > 0, ort, "`dauerMinuten` muss größer als 0 sein");
  if (kurs.bild !== undefined) {
    pruefe(/^[a-z0-9-]+\.(svg|webp|jpg|png)$/.test(kurs.bild) && existsSync(new URL(`../bilder/${kurs.bild}`, DATEN)), ort, `Bild „${kurs.bild}“ fehlt in /bilder oder hat einen ungültigen Namen`);
  }
  if (kurs.uebung !== undefined) {
    pruefe(uebungen.get(kurs.uebung)?.kurs === id, ort, `Übung „${kurs.uebung}“ fehlt oder gehört zu einem anderen Kurs`);
  }
  if (kurs.quiz !== undefined) {
    pruefe(quizze.get(kurs.quiz)?.kurs === id, ort, `Quiz „${kurs.quiz}“ fehlt oder gehört zu einem anderen Kurs`);
  }
  if (!pruefe(istListe(kurs.lektionen), ort, "`lektionen` fehlt")) continue;
  const ids = kurs.lektionen.map((lektion) => lektion?.id);
  pruefe(new Set(ids).size === ids.length, ort, "Lektions-IDs sind nicht eindeutig");
  kurs.lektionen.forEach((lektion, i) => {
    const stelle = `${ort}, Lektion ${i + 1}`;
    pruefe(ID.test(lektion?.id ?? ""), stelle, "`id` ist ungültig");
    pruefe(istText(lektion?.titel), stelle, "`titel` fehlt");
    if (pruefe(istListe(lektion?.inhalt), stelle, "`inhalt` fehlt")) {
      lektion.inhalt.forEach((block, j) => pruefeBlock(block, `${stelle}, Block ${j + 1}`));
    }
  });
}

for (const [id, uebung] of uebungen) {
  const ort = `uebungen/${id}.json`;
  pruefe(istText(uebung.titel), ort, "`titel` fehlt");
  pruefe(kurse.get(uebung.kurs)?.uebung === id, ort, `Kurs „${uebung.kurs}“ verweist nicht auf diese Übung`);
  if (!pruefe(istListe(uebung.aufgaben), ort, "`aufgaben` fehlt")) continue;
  const ids = uebung.aufgaben.map((aufgabe) => aufgabe?.id);
  pruefe(new Set(ids).size === ids.length, ort, "Aufgaben-IDs sind nicht eindeutig");
  uebung.aufgaben.forEach((aufgabe, i) => {
    const stelle = `${ort}, Aufgabe ${i + 1}`;
    pruefe(ID.test(aufgabe?.id ?? ""), stelle, "`id` ist ungültig");
    pruefe([1, 2, 3].includes(aufgabe?.niveau), stelle, "`niveau` muss 1, 2 oder 3 sein");
    pruefe(i === 0 || aufgabe?.niveau >= uebung.aufgaben[i - 1]?.niveau, stelle, "Aufgaben müssen nach `niveau` sortiert sein");
    pruefe(istText(aufgabe?.tipp), stelle, "`tipp` fehlt");
    pruefe(istTextliste(aufgabe?.loesungsweg), stelle, "`loesungsweg` muss eine Liste von Texten sein");
    pruefeFrage(aufgabe, stelle);
  });
}

for (const [id, quiz] of quizze) {
  const ort = `quizze/${id}.json`;
  pruefe(istText(quiz.titel), ort, "`titel` fehlt");
  pruefe(kurse.get(quiz.kurs)?.quiz === id, ort, `Kurs „${quiz.kurs}“ verweist nicht auf dieses Quiz`);
  pruefe(quiz.bestehensgrenze >= 0 && quiz.bestehensgrenze <= 100, ort, "`bestehensgrenze` muss zwischen 0 und 100 liegen");
  if (pruefe(istListe(quiz.fragen), ort, "`fragen` fehlt")) {
    quiz.fragen.forEach((frage, i) => {
      const stelle = `${ort}, Frage ${i + 1}`;
      pruefeFrage(frage, stelle);
      pruefe(istText(frage?.erklaerung), stelle, "`erklaerung` fehlt");
    });
  }
}

if (fehler.length) {
  console.error(`${fehler.length} Fehler in /data:\n${fehler.map((f) => `- ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`/data ist in Ordnung (Kurse: ${kurse.size}, Übungen: ${uebungen.size}, Quizze: ${quizze.size}).`);
