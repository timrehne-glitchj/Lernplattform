const SCHLUESSEL = "lernplattform:v1";

const istObjekt = (wert) => typeof wert === "object" && wert !== null && !Array.isArray(wert);

function lies() {
  let daten;
  try {
    daten = JSON.parse(localStorage.getItem(SCHLUESSEL));
  } catch {
    // Speicher gesperrt oder Inhalt beschädigt: mit leerem Stand weiterarbeiten.
  }
  return {
    kurse: istObjekt(daten?.kurse) ? daten.kurse : {},
    uebungen: istObjekt(daten?.uebungen) ? daten.uebungen : {},
    quizze: istObjekt(daten?.quizze) ? daten.quizze : {},
  };
}

function schreibe(daten) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(daten));
  } catch {
    // Ohne Speicher bleibt die Seite nutzbar; ui.js zeigt einen Hinweis an.
  }
}

export function speicherVerfuegbar() {
  try {
    localStorage.setItem(`${SCHLUESSEL}:test`, "1");
    localStorage.removeItem(`${SCHLUESSEL}:test`);
    return true;
  } catch {
    return false;
  }
}

export function erledigteLektionen(kursId) {
  const lektionen = lies().kurse[kursId]?.lektionen;
  return new Set(Array.isArray(lektionen) ? lektionen : []);
}

export function markiereLektion(kursId, lektionId) {
  const daten = lies();
  const lektionen = erledigteLektionen(kursId).add(lektionId);
  daten.kurse[kursId] = { lektionen: [...lektionen] };
  schreibe(daten);
}

export function geloesteAufgaben(uebungId) {
  const geloest = lies().uebungen[uebungId]?.geloest;
  return new Set(Array.isArray(geloest) ? geloest : []);
}

export function markiereAufgabe(uebungId, aufgabeId, alleGeloest) {
  const daten = lies();
  daten.uebungen[uebungId] = {
    geloest: [...geloesteAufgaben(uebungId).add(aufgabeId)],
    fertig: alleGeloest || uebungFertig(uebungId),
  };
  schreibe(daten);
}

export const uebungFertig = (uebungId) => Boolean(lies().uebungen[uebungId]?.fertig);

export function quizErgebnis(quizId) {
  return lies().quizze[quizId] ?? null;
}

export function speichereQuizErgebnis(quizId, prozent, bestanden) {
  const daten = lies();
  const bisher = daten.quizze[quizId];
  daten.quizze[quizId] = {
    bestesErgebnis: Math.max(prozent, bisher?.bestesErgebnis ?? 0),
    bestanden: bestanden || Boolean(bisher?.bestanden),
    versuche: (bisher?.versuche ?? 0) + 1,
  };
  schreibe(daten);
}

/** Jede Lektion ist ein Schritt, dazu eine vollständig gelöste Übung und ein bestandenes Quiz. */
export function kursFortschritt(kurs) {
  const erledigt = erledigteLektionen(kurs.id);
  let fertig = kurs.lektionen.filter((lektion) => erledigt.has(lektion.id)).length;
  let gesamt = kurs.lektionen.length;
  if (kurs.uebung) {
    gesamt += 1;
    if (uebungFertig(kurs.uebung)) fertig += 1;
  }
  if (kurs.quiz) {
    gesamt += 1;
    if (quizErgebnis(kurs.quiz)?.bestanden) fertig += 1;
  }
  return { fertig, gesamt, prozent: Math.round((fertig / gesamt) * 100) };
}

export const hatFortschritt = () => Object.values(lies()).some((bereich) => Object.keys(bereich).length > 0);

export function loescheFortschritt() {
  try {
    localStorage.removeItem(SCHLUESSEL);
  } catch {
    // Nichts gespeichert, also auch nichts zu löschen.
  }
}
