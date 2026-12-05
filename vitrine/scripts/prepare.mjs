/**
 * Antes do build da vitrine: copia a pasta public/ da loja (imagens e prévias 3D
 * de demonstração, ícone) para vitrine/public, que o Next.js publica junto com o site.
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const dest = path.join(root, "vitrine/public");
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(path.join(root, "public"), dest, { recursive: true });
// .nojekyll: impede o GitHub Pages de ignorar a pasta "_next" (Jekyll ignora pastas com "_")
fs.writeFileSync(path.join(dest, ".nojekyll"), "");
console.log("✔ public/ copiada para vitrine/public");
