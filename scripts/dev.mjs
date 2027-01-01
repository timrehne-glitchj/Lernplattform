// Entwicklungsserver: liefert das Projekt aus und baut das CSS bei Änderungen neu.
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const WURZEL = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT) || 8080;
const TYPEN = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

const tailwind = spawn(
  process.execPath,
  ["node_modules/@tailwindcss/cli/dist/index.mjs", "-i", "src/input.css", "-o", "css/styles.css", "--watch=always"],
  { cwd: WURZEL, stdio: "inherit" },
);
process.on("exit", () => tailwind.kill());
process.on("SIGINT", () => process.exit());
process.on("SIGTERM", () => process.exit());

createServer(async (anfrage, antwort) => {
  try {
    const pfad = decodeURIComponent(new URL(anfrage.url, "http://localhost").pathname);
    const datei = join(WURZEL, pfad.endsWith("/") ? `${pfad}index.html` : pfad);
    if (!datei.startsWith(WURZEL + sep)) throw new Error("außerhalb des Projekts");
    const inhalt = await readFile(datei);
    antwort.writeHead(200, {
      "Content-Type": TYPEN[extname(datei)] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    antwort.end("Nicht gefunden");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Lernplattform: http://localhost:${PORT}`));
