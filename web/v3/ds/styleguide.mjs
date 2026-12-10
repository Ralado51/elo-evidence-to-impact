import { CATALOG, CATEGORIES, SIZES, LUCIDE_VERSION, iconSvg } from "./icons.mjs";
for (const [btn, dlg] of [["sg-open-confirm", "sg-confirm"], ["sg-open-danger", "sg-danger"]]) {
  document.getElementById(btn)?.addEventListener("click", () => document.getElementById(dlg)?.showModal());
}

// Iconografia: prévia gerada do próprio catálogo (fonte única)
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const v = document.getElementById("sg-lucide-version");
if (v) v.textContent = LUCIDE_VERSION;
const sizes = document.getElementById("sg-icon-sizes");
if (sizes) sizes.innerHTML = Object.entries(SIZES).map(([k, px]) => `<span class="sg-icon-size">${iconSvg("agent.companion", { size: k })}<code>${k} · ${px} px</code></span>`).join("");
const states = document.getElementById("sg-icon-states");
if (states) {
  const st = [["", "status.info", "Padrão"], ["muted", "safety.time", "Secundário"], ["success", "status.success", "Concluído"],
    ["warning", "status.warning", "Atenção"], ["error", "status.error", "Erro"], ["info", "action.info", "Informação"]];
  states.innerHTML = st.map(([state, key, label]) => `<span class="sg-icon-state"><span class="${state ? `ds-icon--${state}` : ""}">${iconSvg(key, { state: state || undefined })}${esc(label)}</span><code>${state ? `ds-icon--${state}` : "currentColor"}</code></span>`).join("")
    + `<span class="sg-icon-state"><button class="btn btn-secondary" type="button" disabled>${iconSvg("action.save")}Desativado</button><code>:disabled</code></span>`;
}
const cat = document.getElementById("sg-icon-catalog");
if (cat) {
  const groups = {};
  for (const [key, [name, meaning]] of Object.entries(CATALOG)) {
    const g = key.split(".")[0] === "trend" || key.split(".")[0] === "report" ? (key.startsWith("trend") ? "evolution" : "status") : key.split(".")[0];
    (groups[g] ||= []).push([key, name, meaning]);
  }
  cat.innerHTML = Object.entries(CATEGORIES).filter(([g]) => groups[g]).map(([g, title]) => `
    <h4 class="sg-icon-cat">${esc(title)}</h4>
    <ul class="sg-icons">${groups[g].map(([key, name, meaning]) => `<li>${iconSvg(key)}<code>${esc(key)}</code><small>Lucide ${esc(name)}</small><small>${esc(meaning)}</small></li>`).join("")}</ul>`).join("");
}
