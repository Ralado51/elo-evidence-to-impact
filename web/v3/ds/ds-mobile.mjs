// Elo · acordeão de etapas no celular (≤ 640 px). Não altera a lógica dos portais:
// só mostra a etapa atual e abre a que for pedida pelo menu, por foco ou por âncora.
import { iconSvg } from "./icons.mjs";
const mq = window.matchMedia("(max-width: 640px)");
const role = document.body.dataset.ds === "workspace" ? "therapist" : "participant";
const KEY = role === "therapist" ? "elo_v3_therapist_session" : "elo_v3_participant_session";
const CHEVRON = iconSvg("action.expand", { size: "sm", strong: true });

function loggedIn() {
  try { return !!JSON.parse(sessionStorage.getItem(KEY) || "null")?.token; } catch { return false; }
}
function defaultOpen() {
  if (!loggedIn()) return new Set(["sec-signin"]);
  return role === "therapist" ? new Set(["sec-participant"]) : new Set(["sec-plan", "sec-session"]);
}
function setOpen(sec, open) {
  sec.classList.toggle("ds-collapsed", !open);
  const b = sec.querySelector(":scope > .ds-acc-head > .ds-acc-toggle");
  if (b) b.setAttribute("aria-expanded", String(open));
}
function title(sec) { return (sec.querySelector(":scope > .ds-acc-head > h2, :scope > h2")?.textContent || "").trim(); }

function enhance() {
  const open = defaultOpen();
  for (const sec of document.querySelectorAll("main section.step-card[id]")) {
    if (sec.querySelector(":scope > .ds-acc-head")) continue;
    const h2 = sec.querySelector(":scope > h2");
    if (!h2) continue;
    const head = document.createElement("div");
    head.className = "ds-acc-head";
    h2.before(head);
    head.append(h2);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ds-acc-toggle";
    btn.setAttribute("aria-controls", sec.id);
    btn.innerHTML = CHEVRON;
    const label = () => btn.setAttribute("aria-label", `${sec.classList.contains("ds-collapsed") ? "Mostrar" : "Ocultar"}: ${title(sec)}`);
    btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(sec, sec.classList.contains("ds-collapsed")); label(); });
    h2.addEventListener("click", () => btn.click());
    head.append(btn);
    setOpen(sec, open.has(sec.id));
    label();
  }
}
function openTarget(id) {
  const sec = id && document.getElementById(id);
  if (sec?.classList.contains("step-card")) { setOpen(sec, true); sec.scrollIntoView({ block: "start" }); }
}
function start() {
  if (!mq.matches) return;
  // Com o menu em abas (section_nav.mjs) só a seção escolhida aparece: o acordeão não é necessário.
  // Em ?secoes=todas (compatibilidade) o acordeão continua como antes.
  if (document.documentElement.dataset.secNav === "tabs") return;
  enhance();
  // menu de etapas e âncoras abrem a etapa
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#sec-"]');
    if (a) { e.preventDefault(); openTarget(a.getAttribute("href").slice(1)); history.replaceState(null, "", a.getAttribute("href")); }
  });
  window.addEventListener("hashchange", () => openTarget(location.hash.slice(1)));
  // se o portal levar o foco para dentro de uma etapa fechada (próximo passo, erro de campo), ela abre
  document.addEventListener("focusin", (e) => {
    const sec = e.target.closest?.("section.step-card.ds-collapsed");
    if (sec) setOpen(sec, true);
  });
  // ao entrar ou sair, refaz o estado padrão uma vez
  let was = loggedIn();
  setInterval(() => {
    const now = loggedIn();
    if (now !== was) { was = now; const open = defaultOpen(); document.querySelectorAll("main section.step-card[id]").forEach((s) => setOpen(s, open.has(s.id))); }
  }, 800);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
