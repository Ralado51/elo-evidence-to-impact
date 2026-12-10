// Gera, a partir do catálogo semântico e da versão FIXADA do Lucide (package.json):
//   web/v3/ds/icons.data.mjs  — só os desenhos que o Elo usa (nada de importar a biblioteca inteira)
//   web/v3/ds/ds-icons.css    — classes .ds-icon, estados e máscaras CSS para pseudo-elementos
// Uso: npm run build   |   npm run check (falha se os arquivos gerados estiverem desatualizados)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as lucide from "lucide";
import { CATALOG, CSS_MASKS } from "../../web/v3/ds/icon-catalog.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const DS = path.resolve(here, "../../web/v3/ds");
const version = JSON.parse(fs.readFileSync(path.join(here, "node_modules/lucide/package.json"), "utf8")).version;
const pinned = JSON.parse(fs.readFileSync(path.join(here, "package.json"), "utf8")).devDependencies.lucide;
if (version !== pinned) throw new Error(`lucide instalado ${version} difere do fixado ${pinned}: rode npm ci`);

const names = [...new Set(Object.values(CATALOG).map(([n]) => n))].sort();
const missing = names.filter((n) => !Array.isArray(lucide[n]));
if (missing.length) throw new Error(`Ícones inexistentes no Lucide ${version}: ${missing.join(", ")}`);

const kebab = (n) => n.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Za-z])([0-9])/g, "$1-$2").toLowerCase();
const header = `// GERADO por tools/icons/build.mjs — não editar à mão.\n// Desenhos: Lucide ${version} (https://lucide.dev), licença ISC (tools/icons/LUCIDE_LICENSE.txt).\n`;

const nodes = Object.fromEntries(names.map((n) => [n, lucide[n]]));
const data = `${header}export const LUCIDE_VERSION = ${JSON.stringify(version)};\nexport const ICON_NODES = ${JSON.stringify(nodes)};\n`;

const svgOf = (n) => {
  const inner = lucide[n].map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}='${v}'`).join(" ")}/>`).join("");
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'>${inner}</svg>`;
};
const masks = CSS_MASKS.map((key) => {
  const n = CATALOG[key][0];
  return `  --ds-icon-${key.replace(/[._]/g, "-")}: url("data:image/svg+xml,${encodeURIComponent(svgOf(n)).replace(/'/g, "%27")}"); /* ${kebab(n)} */`;
}).join("\n");

const css = `/* GERADO por tools/icons/build.mjs — não editar à mão. Lucide ${version}, licença ISC. */
/* Iconografia do Elo: tamanhos e espessura vêm dos tokens (ds-tokens.css); cor = currentColor. */
:root {
${masks}
}
.ds-icon {
  width: var(--ds-icon-size, var(--ds-icon-size-md, 24px));
  height: var(--ds-icon-size, var(--ds-icon-size-md, 24px));
  stroke-width: var(--ds-icon-stroke, 2);
  flex: none; display: inline-block; vertical-align: -0.2em; color: inherit;
}
.ds-icon--xs { --ds-icon-size: var(--ds-icon-size-xs, 16px); }
.ds-icon--sm { --ds-icon-size: var(--ds-icon-size-sm, 20px); }
.ds-icon--md { --ds-icon-size: var(--ds-icon-size-md, 24px); }
.ds-icon--lg { --ds-icon-size: var(--ds-icon-size-lg, 32px); --ds-icon-stroke: var(--ds-icon-stroke-thin, 1.75); }
.ds-icon--xl { --ds-icon-size: var(--ds-icon-size-xl, 48px); --ds-icon-stroke: var(--ds-icon-stroke-thin, 1.75); }
.ds-icon--strong { --ds-icon-stroke: var(--ds-icon-stroke-strong, 2.5); }
/* estados: cores semânticas já existentes; sempre acompanhadas de texto */
.ds-icon--muted { color: var(--ds-icon-color-muted, #4b5661); }
.ds-icon--success { color: var(--ds-icon-color-success, #2c5c4a); }
.ds-icon--warning { color: var(--ds-icon-color-warning, #9a3b22); }
.ds-icon--error { color: var(--ds-icon-color-error, #a12626); }
.ds-icon--info { color: var(--ds-icon-color-info, #1c242b); }
:disabled .ds-icon, [aria-disabled="true"] .ds-icon { opacity: .55; }
.ds-icon--spin { animation: ds-icon-spin 1s linear infinite; }
@keyframes ds-icon-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ds-icon--spin { animation: none; } }
/* ícone + texto: o rótulo visível é o nome acessível */
.ds-icon-label { display: inline-flex; align-items: center; gap: var(--ds-icon-gap, .5em); }
/* ícone em pseudo-elemento (sem JS): background = cor do texto, recorte = desenho do Lucide */
.ds-icon-mask, [data-icon-mask]::before {
  content: ""; display: inline-block; flex: none;
  width: var(--ds-icon-size, 1em); height: var(--ds-icon-size, 1em); vertical-align: -0.15em;
  background-color: currentColor;
  -webkit-mask: var(--ds-icon-mask) center / contain no-repeat; mask: var(--ds-icon-mask) center / contain no-repeat;
}
@media (forced-colors: active) { .ds-icon-mask, [data-icon-mask]::before { background-color: CanvasText; } }
`;

const out = [[path.join(DS, "icons.data.mjs"), data], [path.join(DS, "ds-icons.css"), css]];
if (process.argv.includes("--check")) {
  const stale = out.filter(([f, c]) => !fs.existsSync(f) || fs.readFileSync(f, "utf8") !== c).map(([f]) => path.basename(f));
  if (stale.length) { console.error(`Desatualizado: ${stale.join(", ")}. Rode npm run build.`); process.exit(1); }
  console.log(`ok: ${names.length} ícones, Lucide ${version}`);
} else {
  for (const [f, c] of out) fs.writeFileSync(f, c);
  console.log(`${names.length} ícones do Lucide ${version} → icons.data.mjs (${Buffer.byteLength(data)} B), ds-icons.css`);
}
