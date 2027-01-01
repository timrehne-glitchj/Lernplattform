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
  pruefe(istText(frage?.erklaerung), ort, "`erklaerung` fehlt");
  if (frage?.typ === "text") {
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
const quizze = liesOrdner("quizze");
const { kurse: verzeichnis } = lies("kurse.json");

if (pruefe(Array.isArray(verzeichnis), "kurse.json", "`kurse` muss eine Liste sein")) {
  pruefe(new Set(verzeichnis).size === verzeichnis.length, "kurse.json", "enthält doppelte IDs");
  for (const id of verzeichnis) pruefe(kurse.has(id), "kurse.json", `kurse/${id}.json fehlt`);
  for (const id of kurse.keys()) pruefe(verzeichnis.includes(id), "kurse.json", `Kurs „${id}“ ist nicht eingetragen`);
}

for (const [id, kurs] of kurse) {
  const ort = `kurse/${id}.json`;
  pruefe(istText(kurs.titel), ort, "`titel` fehlt");
  pruefe(istText(kurs.beschreibung), ort, "`beschreibung` fehlt");
  pruefe(kurs.dauerMinuten > 0, ort, "`dauerMinuten` muss größer als 0 sein");
  if (kurs.bild !== undefined) {
    pruefe(/^[a-z0-9-]+\.(svg|webp|jpg|png)$/.test(kurs.bild) && existsSync(new URL(`../bilder/${kurs.bild}`, DATEN)), ort, `Bild „${kurs.bild}“ fehlt in /bilder oder hat einen ungültigen Namen`);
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

for (const [id, quiz] of quizze) {
  const ort = `quizze/${id}.json`;
  pruefe(istText(quiz.titel), ort, "`titel` fehlt");
  pruefe(kurse.get(quiz.kurs)?.quiz === id, ort, `Kurs „${quiz.kurs}“ verweist nicht auf dieses Quiz`);
  pruefe(quiz.bestehensgrenze >= 0 && quiz.bestehensgrenze <= 100, ort, "`bestehensgrenze` muss zwischen 0 und 100 liegen");
  if (pruefe(istListe(quiz.fragen), ort, "`fragen` fehlt")) {
    quiz.fragen.forEach((frage, i) => pruefeFrage(frage, `${ort}, Frage ${i + 1}`));
  }
}

if (fehler.length) {
  console.error(`${fehler.length} Fehler in /data:\n${fehler.map((f) => `- ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`/data ist in Ordnung (Kurse: ${kurse.size}, Quizze: ${quizze.size}).`);
