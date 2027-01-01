const ID_MUSTER = /^[a-z0-9-]+$/;

async function ladeJson(pfad) {
  const antwort = await fetch(pfad);
  if (!antwort.ok) throw new Error(`${pfad} konnte nicht geladen werden (${antwort.status}).`);
  return antwort.json();
}

/** IDs stammen aus der URL und werden deshalb vor dem Laden geprüft. */
function pruefeId(id) {
  if (!ID_MUSTER.test(id ?? "")) throw new Error("Die Adresse enthält keine gültige ID.");
  return id;
}

export const ladeKurs = async (id) => ladeJson(`data/kurse/${pruefeId(id)}.json`);
export const ladeQuiz = async (id) => ladeJson(`data/quizze/${pruefeId(id)}.json`);

export const ladeUebung = async (id) => ladeJson(`data/uebungen/${pruefeId(id)}.json`);
export const ladeGruppen = async () => (await ladeJson("data/gruppen.json")).gruppen;
