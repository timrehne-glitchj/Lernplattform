# Lernplattform

Statische Lernplattform für GitHub Pages: ohne Login, ohne Backend, ohne Datenbank.
Oberfläche, Inhalte und Bezeichner im Code sind auf Deutsch (in Bezeichnern `ae/oe/ue/ss` statt Umlauten).

## Technik

- HTML, Tailwind CSS v4 und Vanilla JS (ES-Module). Keine Frameworks, kein Bundler.
- Kurse und Quizze liegen als JSON in `/data`.
- Der Lernfortschritt liegt ausschließlich im `localStorage` des Browsers.
- GitHub Actions baut und veröffentlicht jeden Push auf `main`.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm install` | Abhängigkeiten installieren (nur Tailwind, nur für den Build) |
| `npm run dev` | Server auf http://localhost:8080, CSS wird bei Änderungen neu gebaut |
| `npm run validate` | JSON-Dateien in `/data` prüfen |
| `npm run build` | Daten prüfen, CSS bauen, fertige Seite nach `dist/` kopieren |

Die HTML-Dateien nicht per Doppelklick öffnen: `fetch` und ES-Module brauchen einen Server.

## Aufbau

- `index.html`: Kursübersicht
- `kurs.html?id=<kurs>`: Lektionsliste, mit `&lektion=<lektion>` die einzelne Lektion
- `quiz.html?id=<quiz>`: Quiz
- `js/seiten/*.js`: je ein Einstiegspunkt pro HTML-Seite
- `js/daten.js`: lädt JSON; `js/fortschritt.js`: einziger Zugriff auf `localStorage`; `js/ui.js`: DOM-Helfer
- `src/input.css`: Tailwind-Einstieg und Farb-Tokens (hell und dunkel)
- `bilder/`: Kursbilder und Startbild; `fonts/`: Roboto, selbst gehostet
- `css/styles.css` und `dist/`: generiert, nicht bearbeiten und nicht committen
- `scripts/`: Build, Entwicklungsserver und Datenprüfung (Node, ohne Abhängigkeiten)

## Datenformat

IDs bestehen aus `a-z`, `0-9` und `-` und entsprechen dem Dateinamen.
**IDs nach der Veröffentlichung nicht mehr ändern**, sonst geht gespeicherter Fortschritt verloren.

Neuer Kurs: `data/kurse/<id>.json` anlegen und die ID in `data/kurse.json` eintragen (Reihenfolge = Anzeige).

- Kurs: `id`, `titel`, `beschreibung`, `dauerMinuten`, `lektionen[]`, optional `quiz` (Quiz-ID) und `bild` (Dateiname in `/bilder`)
- Lektion: `id`, `titel`, `inhalt[]` aus Blöcken:
  - `{ "typ": "absatz" | "ueberschrift" | "hinweis" | "code", "text": "…" }`
  - `{ "typ": "liste", "punkte": ["…"] }`
- Quiz: `id`, `titel`, `kurs` (Kurs-ID), `bestehensgrenze` (Prozent), `fragen[]`
- Frage: `typ`, `frage`, `erklaerung`, dazu je nach Typ:
  - `einfach` / `mehrfach`: `antworten[]` und `richtig[]` (Indizes ab 0; bei `einfach` genau einer)
  - `text`: `loesungen[]` (Groß-/Kleinschreibung und Leerzeichen am Rand sind egal)

Antworten werden gemischt angezeigt, also keine Antworten wie „Alle oben genannten“.
Ein neuer Block- oder Fragetyp muss in der Anzeige (`js/seiten/`), in `scripts/validate.mjs` und hier ergänzt werden.

## Fortschritt

Schlüssel `lernplattform:v1`:

```json
{
  "kurse": { "<kurs>": { "lektionen": ["<lektion>"] } },
  "quizze": { "<quiz>": { "bestesErgebnis": 80, "bestanden": true, "versuche": 2 } }
}
```

Bei inkompatiblen Änderungen die Version im Schlüssel erhöhen und alte Daten übernehmen.
Die Seite muss auch ohne verfügbaren `localStorage` funktionieren.

## Gestaltung

- Dunkelblau und Weiß, viel Freiraum, eckige Kanten, keine Schatten. Grün und Rot nur für Quiz-Rückmeldungen.
- Jede Ansicht beginnt mit `buehne()` (dunkelblauer Kopfbereich), danach folgen `abschnitt()`-Blöcke (Marke links, Inhalt rechts). Beide stehen in `js/ui.js`.
- Große Texte in Roboto Light (`font-light`), Knöpfe und Marken fett.
- Kursbilder: weiße Linienzeichnungen als SVG ohne Hintergrund; sie stehen auf `bg-buehne-bild`.

## Regeln

- Nur relative Pfade (`js/…`, nicht `/js/…`): Die Seite läuft unter `/<repo-name>/`.
- Inhalte aus JSON nur über `h()` bzw. `textContent` ausgeben, nie über `innerHTML`.
- Farben nur über die Tokens aus `src/input.css` (`bg-grund`, `text-akzent` …), dann stimmt auch der Dunkelmodus.
- Tailwind-Klassen immer ausgeschrieben, nicht zusammensetzen (`"bg-" + farbe` wird nicht erkannt).
- Semantisches HTML, per Tastatur bedienbar, Richtig/Falsch nie nur über Farbe anzeigen.
- Keine externen Skripte, Schriften oder Tracker, keine Zugangsdaten im Repo: Alles ist öffentlich, auch die Quizlösungen.
- Vor jedem Commit `npm run build` ausführen.

## Deployment

`.github/workflows/deploy.yml` baut bei Pull Requests und veröffentlicht bei Push auf `main`.
Einmalig nötig: Repository → Settings → Pages → Source: **GitHub Actions**.
