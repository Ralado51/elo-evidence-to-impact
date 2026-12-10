// EloIcon: componente único de ícones do Elo (JavaScript nativo, sem dependências em tempo de execução).
//   iconSvg("agent.wearable")                    → <svg …> decorativo (aria-hidden)
//   iconSvg("status.success", { label: "Concluído" }) → <svg role="img" aria-label="Concluído">
//   eloIcon(key, opts)                            → elemento SVG pronto para append
//   hydrateIcons(root)                            → preenche <span data-icon="chave"> no HTML estático
// Tamanhos: xs 16 · sm 20 · md 24 (padrão) · lg 32 · xl 48 (tokens --ds-icon-size-*).
import { CATALOG, CATEGORIES, SIZES } from "./icon-catalog.mjs";
import { ICON_NODES, LUCIDE_VERSION } from "./icons.data.mjs";

export { CATALOG, CATEGORIES, SIZES, LUCIDE_VERSION };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kebab = (n) => n.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Za-z])([0-9])/g, "$1-$2").toLowerCase();

/** Chave semântica → nome Lucide (ou null). Aceita também o nome Lucide direto, se estiver no subconjunto. */
export function resolveIcon(key) {
  if (CATALOG[key]) return CATALOG[key][0];
  return ICON_NODES[key] ? key : null;
}

/** Significado registrado no catálogo (para títulos e documentação). */
export function iconMeaning(key) {
  return CATALOG[key]?.[1] ?? null;
}

/**
 * @param {string} key chave semântica (ex.: "device.watch")
 * @param {{label?: string, size?: keyof SIZES, state?: string, strong?: boolean, className?: string}} [opts]
 */
export function iconSvg(key, opts = {}) {
  const name = resolveIcon(key);
  if (!name) {
    if (typeof console !== "undefined") console.warn(`[EloIcon] ícone desconhecido: ${key}`);
    return "";
  }
  const size = SIZES[opts.size] ? opts.size : "md";
  const cls = ["ds-icon", `ds-icon--${size}`, opts.state ? `ds-icon--${opts.state}` : "", opts.strong ? "ds-icon--strong" : "", opts.className || ""]
    .filter(Boolean).join(" ");
  const a11y = opts.label
    ? `role="img" aria-label="${esc(opts.label)}"`
    : `aria-hidden="true"`;
  const body = ICON_NODES[name].map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(" ")}></${tag}>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="0 0 24 24" width="${SIZES[size]}" height="${SIZES[size]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" data-icon="${esc(key)}" data-lucide="${kebab(name)}" ${a11y}>${body}</svg>`;
}

/** Mesmo que iconSvg, devolvendo um elemento (null se a chave não existir). */
export function eloIcon(key, opts = {}) {
  const html = iconSvg(key, opts);
  if (!html) return null;
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  return tpl.content.firstElementChild;
}

/**
 * HTML estático: <span class="elo-icon" aria-hidden="true" data-icon="action.back"></span>.
 * O span continua decorativo; para ícone com significado próprio use data-icon-label="…" (sem aria-hidden no span).
 */
export function hydrateIcons(root = document) {
  for (const host of root.querySelectorAll("[data-icon]:not(svg):not([data-icon-ready])")) {
    const label = host.getAttribute("data-icon-label") || undefined;
    host.innerHTML = iconSvg(host.getAttribute("data-icon"), { label, size: host.getAttribute("data-icon-size") || "md", state: host.getAttribute("data-icon-state") || undefined });
    host.setAttribute("data-icon-ready", "");
  }
}

if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => hydrateIcons());
  else hydrateIcons();
}
