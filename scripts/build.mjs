// Kopiert alles, was veröffentlicht wird, nach dist/. Das CSS muss vorher gebaut sein.
import { cpSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
rmSync("dist", { recursive: true, force: true });

const seiten = readdirSync(".").filter((name) => name.endsWith(".html"));
for (const pfad of [...seiten, "favicon.svg", "bilder", "fonts", "css", "js", "data"]) {
  cpSync(pfad, `dist/${pfad}`, { recursive: true });
}
console.log("dist/ ist fertig.");
