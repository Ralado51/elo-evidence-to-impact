/**
 * Elo v3 — "Minha rotina": patient day-to-day flow (Entrar → Minha rotina → Atividade → Concluir → Pronto).
 *
 * Uses the SAME participant client, session key and local-first event stream as participant.html
 * (participant_api / arq05): a finished activity is recorded exactly like the report-only flow
 * (session.started + control/start → control/end → report.submitted), then the agentic check-in is sent.
 * Pure logic lives in rotina_model.mjs.
 */
import { announce } from "./a11y.mjs";
import { label, unitLabel } from "./i18n.mjs";
import { iconSvg } from "./ds/icons.mjs";
import { createParticipantClient } from "./participant_api.mjs";
import { describeParticipantError, projectPrescriptionForDisplay } from "./participant_model.mjs";
import { StorageAdapter } from "./arq05/storage_adapter.mjs";
import { RecoveryStore } from "./arq05/recovery_store.mjs";
import { EventOutbox } from "./arq05/event_outbox.mjs";
import { EventDispatcher } from "./arq05/event_dispatcher.mjs";
import { SessionController } from "./arq05/session_controller.mjs";
import {
  COMMENT_MAX, DISCOMFORT_ANCHORS, STATUS_TEXT, STOP_MESSAGE,
  activitiesFromPrescription, addCompletion, buildCompletion, buildPractice, checkinNote, OBJECT_CHOICES, OBJECT_OTHER_MAX,
  lastObjectFor, lastObjectStoreKey, normalizeObject, parseLastObjects, rememberObject, checkinPain, clampQuantity,
  completionsStoreKey, consumeCounterResult, demoSteps, didActivity, executionFor, formatTodayPt, greetingFor,
  hasZeroRecordToday, recordsForToday, initialQuantities, lastThreeDays, maxQuantity, needsStopNotice, newIntentId, paramsText,
  goalTargetText, isCameraEdited, originText, parseCompletions, planSummaryLine, pruneCompletions, statusForToday, validityText, weekdayShortPt,
} from "./rotina_model.mjs";
import {
  DEMO_CHECKIN_TEXT, DEMO_STORE_KEY, DEMO_STRIP_TEXT, DEMO_SYNC_TEXT, buildDemoPlan, counterAppliedText, counterUrl, demoSession, isDemoSearch,
} from "./rotina_demo.mjs";

// Demonstration mode (?demo=1): local only, synthetic plan, no API call, own storage key.
const DEMO = isDemoSearch(location.search);
const SESSION_KEY = "elo_v3_participant_session";
const PENDING_KEY = "elo_rotina_pending_activity";
const REQUEST_TIMEOUT_MS = 15000;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = (key, opts) => iconSvg(key, opts);
const nowIso = () => new Date().toISOString();

// ---------- storage (always guarded) ----------
function readSession() {
  if (DEMO) return demoSession();
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    if (!s || typeof s.token !== "string" || !s.token || !s.principal?.id) return null;
    if (s.expires_at && Date.parse(s.expires_at) <= Date.now()) return null;
    return s;
  } catch {
    return null;
  }
}
function writeSession(s) {
  if (DEMO) return; // the demo never touches the real session
  try {
    if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* storage unavailable */ }
}
const memoryCompletions = new Map();
function loadCompletions(pid) {
  if (DEMO) {
    try { return parseCompletions(sessionStorage.getItem(DEMO_STORE_KEY)); } catch { return memoryCompletions.get(pid) || []; }
  }
  try {
    return parseCompletions(localStorage.getItem(completionsStoreKey(pid)));
  } catch {
    return memoryCompletions.get(pid) || [];
  }
}
function saveCompletions(pid, list) {
  const pruned = pruneCompletions(list, nowIso());
  memoryCompletions.set(pid, pruned);
  if (DEMO) {
    try { sessionStorage.setItem(DEMO_STORE_KEY, JSON.stringify(pruned)); } catch { /* storage unavailable: memory only */ }
    return pruned;
  }
  try { localStorage.setItem(completionsStoreKey(pid), JSON.stringify(pruned)); } catch { /* storage unavailable */ }
  return pruned;
}

const memoryObjects = new Map();
function loadLastObjects(pid) {
  if (DEMO) return memoryObjects.get(pid) || {};
  try {
    return parseLastObjects(localStorage.getItem(lastObjectStoreKey(pid)));
  } catch {
    return memoryObjects.get(pid) || {};
  }
}
function saveLastObjects(pid, map) {
  memoryObjects.set(pid, map);
  if (DEMO) return;
  try { localStorage.setItem(lastObjectStoreKey(pid), JSON.stringify(map)); } catch { /* storage unavailable */ }
}

// ---------- state ----------
const state = {
  session: readSession(),
  projected: null,
  activities: [],
  load: "idle", // idle | loading | ok | empty | error
  loadError: "",
  completions: [],
  activityId: null,
  draft: null,
  done: null,
  pendingCounter: null,
  cameFrom: null,
  goals: [],
  goalsLoad: "idle", // idle | loading | ok | error
  goalsError: "",
  screen: null,
};
if (state.session) state.completions = loadCompletions(state.session.principal.id);

const client = createParticipantClient({ getToken: () => state.session?.token || null });
const activityById = (id) => state.activities.find((a) => a.id === id) || null;

// ---------- messages / focus ----------
function notify(text, kind = "info") {
  const box = $("msg");
  if (!text) { box.hidden = true; return; }
  box.className = `banner banner-${kind}`;
  $("msg-text").textContent = text;
  box.hidden = false;
  announce(text, { politeness: kind === "error" ? "assertive" : "polite" });
}
const clearNotice = () => { $("msg").hidden = true; };

const SCREENS = ["entrar", "rotina", "atividade", "plano", "concluir", "pronto"];
function render(name, { focus = true } = {}) {
  state.screen = name;
  clearNotice();
  for (const s of SCREENS) $(`screen-${s}`).hidden = s !== name;
  $("btn-sair").hidden = !state.session || DEMO;
  ({ entrar: renderEntrar, rotina: renderRotina, atividade: renderAtividade, plano: renderPlano, concluir: renderConcluir, pronto: renderPronto })[name]();
  const h = $(`h-${name}`);
  if (focus) {
    window.scrollTo(0, 0);
    h.focus({ preventScroll: true });
    announce(h.textContent);
  }
}

// ---------- routing (hash + history, Back works) ----------
function guard(name) {
  if (!state.session) return "entrar";
  if (name === "entrar") return "rotina";
  if (name === "atividade" || name === "concluir") {
    if (!activityById(state.activityId)) return "rotina";
    if (name === "concluir" && state.draft?.saved) return "rotina";
  }
  if (name === "pronto" && !state.done) return "rotina";
  return SCREENS.includes(name) ? name : "rotina";
}
function go(name, opts) {
  const target = guard(name);
  if (target === "plano") state.cameFrom = state.screen;
  if (location.hash !== `#${target}`) history.pushState({ screen: target }, "", `#${target}`);
  render(target, opts);
}
function replace(name, opts) {
  const target = guard(name);
  history.replaceState({ screen: target }, "", `#${target}`);
  render(target, opts);
}
window.addEventListener("popstate", () => {
  const wanted = location.hash.replace("#", "") || "rotina";
  const target = guard(wanted);
  if (target !== wanted) history.replaceState({ screen: target }, "", `#${target}`);
  if (target === "rotina" && state.load === "idle") loadRotina();
  if (target === "plano" && state.load === "idle") loadRotina();
  if (target === "concluir" && !state.draft) openConcluir(state.activityId, null, { navigate: false });
  render(target);
});

// ---------- 1. Entrar ----------
function renderEntrar() {
  const input = $("code");
  const pending = $("entrar-counter-note");
  if (pending) {
    pending.hidden = !state.pendingCounter;
    if (state.pendingCounter) pending.textContent = `O resultado do contador (${state.pendingCounter.reps} ${state.pendingCounter.reps === 1 ? "repetição" : "repetições"}) está guardado. Ele será aplicado quando você entrar.`;
  }
  if (!input.value) {
    const code = new URLSearchParams(location.search).get("code");
    if (code) input.value = code.trim();
  }
  $("code-error").hidden = true;
  $("btn-entrar").disabled = false;
}

$("form-entrar").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const input = $("code");
  const btn = $("btn-entrar");
  if (btn.disabled) return;
  const code = input.value.trim();
  const err = $("code-error");
  if (!code) {
    err.textContent = "Digite o código da sua terapeuta para entrar.";
    err.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.focus();
    announce(err.textContent, { politeness: "assertive" });
    return;
  }
  err.hidden = true;
  input.removeAttribute("aria-invalid");
  btn.disabled = true;
  btn.textContent = "Entrando...";
  try {
    const res = await client.redeemInvite(code);
    state.session = { token: res.data.token, expires_at: res.data.expires_at, principal: res.data.principal };
    writeSession(state.session);
    state.completions = loadCompletions(state.session.principal.id);
    state.projected = null; state.activities = []; state.load = "idle"; state.goals = []; state.goalsLoad = "idle";
    if (location.search.includes("code=")) history.replaceState(null, "", `${location.pathname}#entrar`);
    input.value = "";
    replace("rotina");
  } catch (e) {
    notify(describeParticipantError(e).message, "error");
    input.focus();
  } finally {
    btn.disabled = false;
    btn.textContent = "Entrar";
  }
});

$("btn-sair").addEventListener("click", () => {
  writeSession(null);
  Object.assign(state, { session: null, projected: null, activities: [], goals: [], goalsLoad: "idle", load: "idle", completions: [], activityId: null, draft: null, done: null });
  replace("entrar");
  notify("Você saiu. Seus registros continuam guardados neste aparelho.", "info");
});

// ---------- 2. Minha rotina ----------
function loadDemoPlan() {
  const plan = buildDemoPlan();
  state.projected = plan.projected;
  state.activities = plan.activities;
  state.goals = plan.goals;
  state.goalsLoad = "ok";
  state.load = "ok";
}

async function loadRotina() {
  if (!state.session) return;
  if (DEMO) {
    loadDemoPlan();
    if (state.screen === "rotina") renderRotina();
    else if (state.screen === "plano") renderPlano();
    applyPendingCounter();
    return;
  }
  state.load = "loading";
  if (state.screen === "rotina") renderRotina();
  else if (state.screen === "plano") renderPlano();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await client.getCurrentPrescription(state.session.principal.id, { signal: ctl.signal });
    state.projected = res.data?.payload ? projectPrescriptionForDisplay(res.data) : null;
    state.activities = activitiesFromPrescription(state.projected);
    state.load = state.activities.length ? "ok" : "empty";
  } catch (e) {
    if (e?.status === 404 || e?.code === "NOT_FOUND") {
      state.projected = null; state.activities = []; state.load = "empty";
    } else if (e?.status === 401 || e?.code === "UNAUTHENTICATED") {
      writeSession(null);
      state.session = null; state.load = "idle";
      replace("entrar");
      notify("Sua entrada expirou. Digite o código da sua terapeuta de novo.", "error");
      return;
    } else {
      state.load = "error";
      state.loadError = e?.code === "ABORTED" ? "A conexão demorou demais." : describeParticipantError(e).message;
    }
  } finally {
    clearTimeout(timer);
  }
  if (state.screen === "rotina") renderRotina();
  else if (state.screen === "plano") renderPlano();
  applyPendingCounter();
}

function applyPendingCounter() {
  if (state.load === "ok" && state.pendingCounter) {
    const counter = state.pendingCounter;
    state.pendingCounter = null;
    openConcluir(activityById(readPendingActivity())?.id || state.activities[0].id, counter);
  }
}

function readPendingActivity() {
  try { return sessionStorage.getItem(PENDING_KEY) || ""; } catch { return ""; }
}

/** "09:41" of an ISO instant, in the civil time zone of the app. */
function timeOfDay(iso) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

const STATUS_CHIP = {
  a_fazer: () => `<span class="ds-badge">${icon("patient.play", { size: "xs" })}${STATUS_TEXT.a_fazer}</span>`,
  feita: () => `<span class="ds-badge ds-badge--ok">${STATUS_TEXT.feita}</span>`,
  parcial: () => `<span class="ds-badge ds-badge--wait">${STATUS_TEXT.parcial}</span>`,
};

function linkBtn(href, key, text) {
  return `<li><a class="btn btn-secondary target ro-quick" href="${esc(href)}">${icon(key)}<span>${esc(text)}</span></a></li>`;
}

function renderRotina() {
  const now = nowIso();
  $("ro-hello").textContent = `${greetingFor(now)}. Hoje é ${formatTodayPt(now)}.`;
  const body = $("rotina-body");
  if (state.load === "idle") { loadRotina(); return; }
  if (state.load === "loading") {
    body.innerHTML = `<p class="ds-loading" role="status"><span class="ds-spinner" aria-hidden="true"></span> Carregando sua rotina...</p>`;
    return;
  }
  if (state.load === "error") {
    body.innerHTML = `<div class="banner banner-error"><p>Não foi possível carregar sua rotina. ${esc(state.loadError)}</p></div>
<div class="actions-row"><button class="btn btn-primary target" data-act="retry" type="button">${icon("device.sync")}<span>Tentar de novo</span></button></div>${quickLinks()}`;
    return;
  }
  if (state.load === "empty") {
    body.innerHTML = `<div class="banner banner-info"><p>Sua terapeuta ainda não publicou um plano. Quando ela publicar, as atividades aparecem aqui.</p></div>
<div class="actions-row"><button class="btn btn-secondary target" data-act="retry" type="button">${icon("device.sync")}<span>Verificar de novo</span></button></div>${quickLinks()}`;
    return;
  }
  const cards = state.activities.map((a) => {
    const status = statusForToday(a.id, state.completions, now);
    const zero = status === "a_fazer" && hasZeroRecordToday(a.id, state.completions, now);
    const history = recordsForToday(a.id, state.completions, now);
    const histHtml = history.length
      ? `<ul class="ro-history" data-history="true" aria-label="Registros de hoje">${history.map((c) => `<li data-origin="${esc(c.source)}">${esc(timeOfDay(c.at))} · ${esc(c.sets)} × ${esc(c.reps)} · ${esc(originText(c.source, { edited: c.edited, reps: c.sets * c.reps }))}</li>`).join("")}</ul>`
      : "";
    const meta = [paramsText(a), a.frequency].filter(Boolean).map(esc).join(" · ");
    return `<li class="data-card ro-card" data-status="${status}">
<h2 class="ro-card-title">${esc(a.name)}</h2>
<p class="ro-params">${meta}</p>
<p class="ro-status">${STATUS_CHIP[status]()}</p>
${zero ? `<p class="ro-hint">Hoje você registrou 0 repetições.</p>` : ""}
${histHtml}
<button class="btn btn-primary target" data-act="open" data-id="${esc(a.id)}" type="button">${icon("patient.play")}<span>${status === "a_fazer" ? "Abrir atividade" : "Ver atividade"}<span class="sr-only"> ${esc(a.name)}</span></span></button>
</li>`;
  }).join("");
  const three = lastThreeDays(state.completions, now);
  const days = three.days.map((d) => `<li class="ro-day" data-has-record="${d.hasRecord}"><span class="ro-day-name">${d.isToday ? "hoje" : esc(weekdayShortPt(d.date))}</span> ${icon(d.hasRecord ? "evolution.day_done" : "status.pending", { size: "sm" })}<span>${d.hasRecord ? "com registro" : "sem registro"}</span></li>`).join("");
  body.innerHTML = `<h2 class="ro-section">Atividades de hoje</h2>
<ul class="card-list ro-cards">${cards}</ul>
<section aria-labelledby="h-plano-card" class="step-card ro-plan-card" data-card="plano">
<h2 id="h-plano-card">${icon("nav.plan")}<span>Meu plano</span></h2>
<p class="ro-params">${esc(planSummaryLine(state.projected))}</p>
<button class="btn btn-secondary target" data-act="plano" type="button">${icon("nav.plan")}<span>Ver meu plano</span></button>
</section>
<section aria-labelledby="h-3dias" class="step-card ro-three">
<h2 id="h-3dias">Seus últimos 3 dias: <span data-with-record="${three.withRecord}">${three.withRecord} de ${three.total}</span> com registro</h2>
<ul class="ro-days">${days}</ul>
<p class="step-lead">Dias sem registro não significam que você não fez.</p>
</section>${quickLinks()}`;
}

function planBtn() {
  return `<li><button class="btn btn-secondary target ro-quick" data-act="plano" type="button">${icon("nav.plan")}<span>Meu plano</span></button></li>`;
}

function quickLinks() {
  if (DEMO) {
    return `<section aria-labelledby="h-atalhos" class="ro-quicknav"><h2 class="ro-section" id="h-atalhos">Atalhos</h2><ul class="ro-quick-list">
${planBtn()}
${linkBtn("/", "action.back", "Sair da demonstração")}
</ul></section>`;
  }
  return `<section aria-labelledby="h-atalhos" class="ro-quicknav"><h2 class="ro-section" id="h-atalhos">Atalhos</h2><ul class="ro-quick-list">
${linkBtn("acompanhamento.html", "agent.companion", "Acompanhamento (check-in)")}
${linkBtn("relogio.html", "device.watch", "Relógio")}
${planBtn()}
${linkBtn("participant.html#sec-views", "evolution.line", "Minha evolução")}
${linkBtn("participant.html", "nav.plan", "Modo completo")}
</ul></section>`;
}

// ---------- 3. Atividade ----------
function openActivity(id) {
  state.activityId = id;
  state.draft = null;
  go("atividade");
}

function renderAtividade() {
  const a = activityById(state.activityId);
  if (!a) return;
  const status = statusForToday(a.id, state.completions, nowIso());
  $("h-atividade").textContent = a.name;
  const steps = demoSteps(a).map((s) => `<li><p>${esc(s)}</p></li>`).join("");
  $("atividade-body").innerHTML = `<p class="ro-status">${STATUS_CHIP[status]()}</p>
<section aria-labelledby="h-params" class="step-card">
<h2 id="h-params">${icon("to.repetition")}<span>Combinado com sua terapeuta</span></h2>
<dl class="ro-dl">
<div><dt>Séries</dt><dd>${a.sets ?? "não informado"}</dd></div>
<div><dt>Repetições</dt><dd>${a.reps ?? "não informado"}</dd></div>
${a.frequency ? `<div><dt>Frequência</dt><dd>${esc(a.frequency)}</dd></div>` : ""}
</dl>
<p class="ro-more"><a class="btn btn-secondary target" data-act="plano" href="#plano">${icon("nav.plan")}<span>Ver plano completo</span></a></p>
</section>
${orientationHtml(a.instructions, "h-orient-ativ")}
<section aria-labelledby="h-como" class="step-card">
<h2 id="h-como">${icon("to.hand")}<span>Como fazer</span></h2>
<ol class="guide-list">${steps}</ol>
</section>
<div class="ro-actions">
<a class="btn btn-primary target" data-act="camera" href="${counterUrl(DEMO)}">${icon("device.camera")}<span>Contar com a câmera</span></a>
<button class="btn btn-secondary target" data-act="manual" type="button">${icon("patient.done")}<span>Fiz sem a câmera</span></button>
<button class="btn btn-secondary target" data-act="back-rotina" type="button">${icon("action.back")}<span>Voltar</span></button>
</div>
<p class="ro-hint">${icon("safety.no_image", { size: "sm" })} A câmera é lida só neste aparelho. Nenhuma imagem é guardada nem enviada.</p>`;
}

function orientationHtml(text, headingId) {
  const t = String(text || "").trim();
  if (!t) return "";
  return `<section aria-labelledby="${headingId}" class="step-card ro-orient" data-orientation="true">
<h2 id="${headingId}">${icon("agent.human")}<span>Orientação da sua terapeuta</span></h2>
<p class="ro-orient-text">${esc(t)}</p>
</section>`;
}

// ---------- 3b. Meu plano ----------
async function loadGoals() {
  if (!state.session) return;
  if (DEMO) { state.goalsLoad = "ok"; if (state.screen === "plano") renderPlano(); return; }
  state.goalsLoad = "loading";
  if (state.screen === "plano") renderPlano();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await client.listGoals(state.session.principal.id, { signal: ctl.signal });
    state.goals = Array.isArray(res.data) ? res.data : [];
    state.goalsLoad = "ok";
  } catch (e) {
    if (e?.status === 401 || e?.code === "UNAUTHENTICATED") {
      writeSession(null);
      state.session = null; state.goalsLoad = "idle"; state.load = "idle";
      replace("entrar");
      notify("Sua entrada expirou. Digite o código da sua terapeuta de novo.", "error");
      return;
    }
    state.goalsLoad = "error";
    state.goalsError = e?.code === "ABORTED" ? "A conexão demorou demais." : describeParticipantError(e).message;
  } finally {
    clearTimeout(timer);
  }
  if (state.screen === "plano") renderPlano();
}

const GOAL_LABELS = { kind: (v) => label("goal_kind", v), unit: (v) => unitLabel(v) };

function goalsHtml() {
  if (state.goalsLoad === "idle" || state.goalsLoad === "loading") {
    return `<p class="ds-loading" role="status"><span class="ds-spinner" aria-hidden="true"></span> Carregando suas metas...</p>`;
  }
  if (state.goalsLoad === "error") {
    return `<div class="banner banner-error"><p>Não foi possível carregar suas metas. ${esc(state.goalsError)}</p></div>
<div class="actions-row"><button class="btn btn-primary target" data-act="retry-goals" type="button">${icon("device.sync")}<span>Tentar de novo</span></button></div>`;
  }
  if (!state.goals.length) return `<p class="ro-empty">Sua terapeuta ainda não cadastrou metas.</p>`;
  const items = state.goals.map((g) => {
    const target = goalTargetText(g, GOAL_LABELS);
    const seg = g.body_segment ? label("segment", g.body_segment) : "";
    return `<li class="data-card ro-goal" data-goal-item="true" data-goal-status="${esc(g.status)}">
<p class="ro-goal-text">${esc(g.goal_text || "")}</p>
<p class="ro-status"><span class="ds-badge">${esc(label("goal_status", g.status))}</span></p>
<dl class="ro-dl">
${seg ? `<div><dt>Parte do corpo</dt><dd>${esc(seg)}</dd></div>` : ""}
${target ? `<div><dt>Alvo</dt><dd>${esc(target)}</dd></div>` : ""}
</dl>
</li>`;
  }).join("");
  return `<ul class="card-list ro-goals">${items}</ul>`;
}

function renderPlano() {
  const body = $("plano-body");
  if (state.load === "idle") { loadRotina(); }
  if (state.load === "idle" || state.load === "loading") {
    body.innerHTML = `<p class="ds-loading" role="status"><span class="ds-spinner" aria-hidden="true"></span> Carregando seu plano...</p>`;
    return;
  }
  if (state.load === "error") {
    body.innerHTML = `<div class="banner banner-error"><p>Não foi possível carregar seu plano. ${esc(state.loadError)}</p></div>
<div class="actions-row"><button class="btn btn-primary target" data-act="retry-plano" type="button">${icon("device.sync")}<span>Tentar de novo</span></button></div>${backBtn()}`;
    return;
  }
  const p = state.projected;
  if (state.load === "empty" || !p) {
    body.innerHTML = `<div class="banner banner-info"><p>Sua terapeuta ainda não publicou um plano. Quando ela publicar, ele aparece aqui.</p></div>${backBtn()}`;
    return;
  }
  const what = [p.exerciseName, p.movementLabel, p.sideLabel && p.sideLabel !== label("side", "none") ? `lado ${String(p.sideLabel).toLowerCase()}` : ""].filter(Boolean).map(esc).join(" · ");
  const how = [paramsText({ sets: p.targetSets, reps: p.targetRepetitions }), activitiesFromPrescription(p)[0]?.frequency].filter(Boolean).map(esc).join(" · ");
  const when = validityText(p);
  if (state.goalsLoad === "idle") loadGoals();
  body.innerHTML = `<section aria-labelledby="h-oque" class="step-card ro-plan-sec">
<h2 id="h-oque">${icon("to.goal")}<span>O que fazer</span></h2>
<p class="ro-params">${what}</p>
</section>
<section aria-labelledby="h-quanto" class="step-card ro-plan-sec">
<h2 id="h-quanto">${icon("to.repetition")}<span>Quanto</span></h2>
<p class="ro-params">${how}</p>
</section>
${when ? `<section aria-labelledby="h-quando" class="step-card ro-plan-sec">
<h2 id="h-quando">${icon("nav.calendar")}<span>Quando</span></h2>
<p class="ro-params">${esc(when)}</p>
</section>` : ""}
${orientationHtml(p.instructionsPtBr, "h-orient-plano")}
<p class="ro-hint">${esc(p.originLabel)} · Versão ${esc(p.revision)} do plano</p>
<section aria-labelledby="h-metas" class="step-card ro-plan-sec" id="plano-metas">
<h2 id="h-metas">${icon("to.goal")}<span>Suas metas</span></h2>
<div id="metas-body">${goalsHtml()}</div>
</section>
${backBtn()}`;
}

function backBtn() {
  return `<div class="ro-actions"><button class="btn btn-secondary target" data-act="back-history" type="button">${icon("action.back")}<span>Voltar</span></button></div>`;
}

// ---------- 4. Concluir ----------
function openConcluir(activityId, counter, { navigate = true } = {}) {
  const a = activityById(activityId);
  if (!a) return;
  state.activityId = a.id;
  const q = initialQuantities(a, counter ? counter.reps : null, counter ? counter.source : "camera");
  state.draft = {
    id: newIntentId(a.id),
    activityId: a.id,
    sets: q.sets,
    reps: q.reps,
    source: q.source,
    counterReps: counter ? counter.reps : null,
    initial: { sets: q.sets, reps: q.reps },
    discomfort: null,
    comment: "",
    ...(state.session ? lastObjectFor(loadLastObjects(state.session.principal.id), a.id) : { object: null, objectOther: null }),
    saving: false,
    saved: false,
    steps: { local: false, session: false, checkin: false },
    outcome: {},
  };
  if (navigate) go("concluir");
}

function stepperHtml(field, labelText, value, prescribed) {
  const max = maxQuantity(prescribed);
  const limit = prescribed ? `Máximo ${max} (o dobro do combinado, ${prescribed}).` : `Máximo ${max}.`;
  return `<div class="ro-stepper" data-field="${field}">
<label for="in-${field}">${labelText}</label>
<div class="ro-stepper-row">
<button aria-label="Diminuir ${labelText.toLowerCase()}" class="btn btn-secondary target ro-step" data-act="step" data-field="${field}" data-delta="-1" type="button">${icon("action.remove")}</button>
<input aria-describedby="hint-${field}" class="ro-qty" id="in-${field}" inputmode="numeric" max="${max}" min="0" name="${field}" step="1" type="number" value="${value}"/>
<button aria-label="Aumentar ${labelText.toLowerCase()}" class="btn btn-secondary target ro-step" data-act="step" data-field="${field}" data-delta="1" type="button">${icon("action.add")}</button>
</div>
<p class="ro-hint" id="hint-${field}">${limit}${prescribed ? ` Combinado: ${prescribed}.` : ""}</p>
</div>`;
}

function objectHtml(d) {
  const chips = OBJECT_CHOICES.map((c) => `<label class="ro-chip"><input ${d.object === c.value ? "checked" : ""} name="object" type="radio" value="${c.value}"/><span class="ro-chip-box">${esc(c.label)}</span></label>`).join("");
  return `<fieldset class="ro-object-set">
<legend>Com o que você praticou? (opcional)</legend>
<div class="ro-chips">${chips}</div>
<div class="field ro-object-other" id="object-other-wrap"${d.object === "outro" ? "" : " hidden"}>
<label for="object-other">Qual objeto?</label>
<input autocomplete="off" id="object-other" maxlength="${OBJECT_OTHER_MAX}" name="object_other" type="text" value="${esc(d.objectOther || "")}"/>
</div>
</fieldset>`;
}

function faceFor(n) { return n <= 2 ? "patient.good" : n <= 6 ? "patient.neutral" : "patient.bad"; }

function scaleHtml(selected) {
  const items = Array.from({ length: 11 }, (_, n) => {
    const anchor = DISCOMFORT_ANCHORS[n];
    return `<label class="ro-face"><input aria-label="${n}${anchor ? `, ${anchor}` : ""}" ${selected === n ? "checked" : ""} name="discomfort" type="radio" value="${n}"/><span class="ro-face-box">${icon(faceFor(n), { size: "sm" })}<b>${n}</b></span></label>`;
  }).join("");
  return `<fieldset class="ro-scale-set">
<legend>Qual foi o seu desconforto? (opcional)</legend>
<div class="ro-scale">${items}</div>
<p class="ro-anchors"><span>0 = sem dor</span><span>5 = moderada</span><span>10 = a pior</span></p>
<p class="ro-hint" id="discomfort-summary" aria-live="polite"></p>
<button class="btn btn-secondary target" data-act="clear-discomfort" type="button">Prefiro não informar</button>
</fieldset>`;
}

function discomfortSummary(n) {
  if (n === null) return "Desconforto: não informado.";
  const anchor = n === 0 ? "sem dor" : n === 5 ? "moderada" : n === 10 ? "a pior" : "";
  return `Você escolheu ${n} de 10${anchor ? ` (${anchor})` : ""}.`;
}

function renderConcluir() {
  const a = activityById(state.activityId);
  if (!a) return;
  if (!state.draft) { openConcluir(a.id, null, { navigate: false }); }
  const d = state.draft;
  const cameraNote = d.source === "camera"
    ? `<div class="banner banner-info" data-counter-applied="true" data-origin="camera"><p><b>${esc(counterAppliedText(d.sets, d.reps))}</b> <span id="origin-text" data-origin-text="true">${esc(cameraLine(d))}</span>. Confira e ajuste se precisar. A contagem vale para uma série; mude o número de séries se fez mais de uma.</p></div>`
    : d.source === "simulation"
      ? `<div class="banner banner-warning" data-counter-applied="true" data-origin="simulation"><p><b>${esc(counterAppliedText(d.sets, d.reps))}</b> <span id="origin-text" data-origin-text="true">${esc(originText("simulation", { reps: d.counterReps }))}</span>. Estes números vêm da demonstração, não de uma contagem real. Confira e ajuste se precisar.</p></div>`
      : "";
  $("concluir-body").innerHTML = `<p class="step-lead">${esc(a.name)}. Confira o que você fez. Você pode ajustar os números.</p>
${cameraNote}
<form id="form-concluir" novalidate="">
<div class="ro-steppers">
${stepperHtml("sets", "Séries", d.sets, a.sets)}
${stepperHtml("reps", "Repetições por série", d.reps, a.reps)}
</div>
${objectHtml(d)}
${scaleHtml(d.discomfort)}
<div class="banner banner-error" hidden="" id="stop-banner" role="alert" tabindex="-1"><p>${esc(STOP_MESSAGE)}</p></div>
<div class="field">
<label for="comment">Quer contar mais alguma coisa? (opcional)</label>
<textarea id="comment" maxlength="${COMMENT_MAX}" name="comment" rows="3">${esc(d.comment)}</textarea>
<p class="ro-hint" id="comment-count">${d.comment.length} de ${COMMENT_MAX}</p>
</div>
<div class="ro-actions">
<button class="btn btn-primary target" id="btn-salvar" type="submit">${icon("action.save")}<span>Salvar</span></button>
<button class="btn btn-secondary target" data-act="back-atividade" type="button">${icon("action.back")}<span>Voltar</span></button>
</div>
</form>`;
  $("discomfort-summary").textContent = discomfortSummary(d.discomfort);
  syncStopBanner();
}

function syncOrigin() {
  const d = state.draft;
  const el = $("origin-text");
  if (!d || !el || d.source !== "camera") return;
  el.textContent = cameraLine(d);
}

/** "Contado pela câmera: 5 repetições" or, after a manual change, "Contagem revisada por você (a câmera contou 5 repetições)". */
function cameraLine(d) {
  const counted = `${d.counterReps} ${d.counterReps === 1 ? "repetição" : "repetições"}`;
  return isCameraEdited(d.source, d.initial, d.sets, d.reps) ? `${originText("camera", { edited: true })} (a câmera contou ${counted})` : `${originText("camera")}: ${counted}`;
}

function syncStopBanner() {
  const d = state.draft;
  const banner = $("stop-banner");
  if (!banner || !d) return;
  const show = needsStopNotice(d.discomfort);
  banner.hidden = !show;
}

function setQuantity(field, raw, { explain = true } = {}) {
  const a = activityById(state.activityId);
  const d = state.draft;
  const prescribed = field === "sets" ? a.sets : a.reps;
  const asked = Math.round(Number(raw));
  const value = clampQuantity(raw, prescribed);
  d[field] = value;
  $(`in-${field}`).value = String(value);
  const hint = $(`hint-${field}`);
  const max = maxQuantity(prescribed);
  if (explain && Number.isFinite(asked) && asked !== value) {
    const msg = asked > max ? `O máximo aqui é ${max}. Ajustamos para ${max}.` : "O mínimo é 0. Ajustamos para 0.";
    hint.textContent = msg;
    announce(msg);
  } else {
    hint.textContent = `${prescribed ? `Máximo ${max} (o dobro do combinado, ${prescribed}).` : `Máximo ${max}.`}${prescribed ? ` Combinado: ${prescribed}.` : ""}`;
  }
  syncOrigin();
}

document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (!state.draft) return;
  if (t.id === "object-other") {
    state.draft.objectOther = t.value.slice(0, OBJECT_OTHER_MAX);
  } else if (t.id === "comment") {
    state.draft.comment = t.value.slice(0, COMMENT_MAX);
    $("comment-count").textContent = `${state.draft.comment.length} de ${COMMENT_MAX}`;
  }
});
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (!state.draft) return;
  if (t.name === "object") {
    state.draft.object = t.value;
    if (t.value !== "outro") state.draft.objectOther = null;
    $("object-other-wrap").hidden = t.value !== "outro";
  } else if (t.name === "discomfort") {
    state.draft.discomfort = Number(t.value);
    $("discomfort-summary").textContent = discomfortSummary(state.draft.discomfort);
    syncStopBanner();
  } else if (t.id === "in-sets" || t.id === "in-reps") {
    setQuantity(t.id.slice(3), t.value);
  }
});

// ---------- saving ----------
async function recordSession(did) {
  if (DEMO) return { status: "demo" };
  const p = state.session.principal;
  const rx = state.projected;
  if (!p?.org_id || !rx?.prescriptionId) return { status: "blocked" };
  let outbox;
  try {
    outbox = new EventOutbox(new RecoveryStore({ orgId: p.org_id, participantId: p.id }, new StorageAdapter()));
  } catch {
    return { status: "blocked" };
  }
  const controller = new SessionController(outbox);
  const dispatcher = new EventDispatcher(outbox, (evs) => client.postEventsBatch(evs));
  let rec = await outbox.read();
  if (rec.events.length && rec.acknowledged < rec.events.length && !rec.conflict) await dispatcher.dispatch().catch(() => null);
  rec = await outbox.read();
  const open = rec.phase !== "idle" && rec.phase !== "reported";
  if (open || rec.conflict || (rec.phase === "reported" && rec.acknowledged !== rec.events.length)) return { status: "blocked" };
  await controller.start({ prescriptionId: rx.prescriptionId, prescriptionRevision: rx.revision, exerciseId: rx.exerciseId });
  await controller.stop("end");
  await controller.submitReport({ execution: executionFor(did), assistance: "unreported" });
  const res = await dispatcher.dispatch().catch(() => ({ status: "pending" }));
  return { status: res.status === "synced" ? "synced" : "pending", dispatcher };
}

async function sendCheckin(body) {
  if (DEMO) return { status: "demo" };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const r = await fetch("/api/agentic/v1/me/checkins", {
      method: "POST",
      headers: { Authorization: `Bearer ${state.session.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    const data = await r.json().catch(() => ({}));
    if (r.status === 409 && (data?.error?.code === "CONSENT_REQUIRED" || !data?.error?.code)) return { status: "consent" };
    if (!r.ok) return { status: "error" };
    return { status: "ok", reply: String(data.reply || ""), origin: data.reply_origin, escalated: Boolean(data.escalated), paused: Boolean(data.paused) };
  } catch {
    return { status: "error" };
  } finally {
    clearTimeout(timer);
  }
}

async function saveDraft() {
  const d = state.draft;
  const a = activityById(state.activityId);
  if (!d || !a || d.saving || d.saved) return; // double click / resubmit: one record only
  d.saving = true;
  setQuantity("sets", $("in-sets").value, { explain: false });
  setQuantity("reps", $("in-reps").value, { explain: false });
  const btn = $("btn-salvar");
  btn.disabled = true;
  btn.querySelector("span").textContent = "Salvando...";
  announce("Salvando...");
  const at = d.at || (d.at = nowIso());
  const did = didActivity(d.sets, d.reps, a.sets, a.reps);
  const edited = isCameraEdited(d.source, d.initial, d.sets, d.reps);
  const pid = state.session.principal.id;
  try {
    if (!d.steps.local) {
      const record = buildCompletion({ id: d.id, activityId: a.id, at, sets: d.sets, reps: d.reps, discomfort: d.discomfort, source: d.source, edited, did, object: d.object, objectOther: d.objectOther });
      state.completions = saveCompletions(pid, addCompletion(state.completions, record));
      const chosen = normalizeObject(d.object, d.objectOther);
      if (chosen.object) saveLastObjects(pid, rememberObject(loadLastObjects(pid), a.id, chosen.object, chosen.objectOther));
      d.steps.local = true;
    }
    if (!d.steps.session) {
      try { d.outcome.sync = await recordSession(did); } catch { d.outcome.sync = { status: "blocked" }; }
      d.steps.session = true;
    }
    if (!d.steps.checkin) {
      d.outcome.checkin = await sendCheckin({
        did_activity: did,
        pain: checkinPain(d.discomfort),
        fatigue: null,
        practice: buildPractice({ activityId: a.id, activityName: a.name, sets: d.sets, reps: d.reps, source: d.source, edited, object: d.object, objectOther: d.objectOther }),
        note: checkinNote({ activityName: a.name, sets: d.sets, reps: d.reps, prescribedSets: a.sets, prescribedReps: a.reps, discomfort: d.discomfort, comment: d.comment, source: d.source, edited, object: d.object, objectOther: d.objectOther }),
      });
      d.steps.checkin = true;
    }
    d.saved = true;
    state.done = { activityName: a.name, sets: d.sets, reps: d.reps, did, discomfort: d.discomfort, source: d.source, edited, sync: d.outcome.sync, checkin: d.outcome.checkin };
    try { sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
    go("pronto");
  } catch (e) {
    d.saving = false;
    btn.disabled = false;
    btn.querySelector("span").textContent = "Salvar";
    notify("Não foi possível salvar agora. Tente de novo.", "error");
  }
}

document.addEventListener("submit", (ev) => {
  if (ev.target.id === "form-concluir") { ev.preventDefault(); saveDraft(); }
});

// ---------- 5. Pronto ----------
function renderPronto() {
  const r = state.done;
  if (!r) return;
  const quantity = r.reps * r.sets === 0
    ? "0 repetições (registro de que não fez hoje)"
    : `${r.sets} ${r.sets === 1 ? "série" : "séries"} de ${r.reps} ${r.reps === 1 ? "repetição" : "repetições"}`;
  const stop = needsStopNotice(r.discomfort) ? `<div class="banner banner-error" role="alert"><p>${esc(STOP_MESSAGE)}</p></div>` : "";
  let companion = "";
  const c = r.checkin || {};
  if (c.status === "ok" && c.reply) {
    companion = `<section aria-labelledby="h-comp" class="step-card ro-companion"><h2 id="h-comp">${icon("agent.companion")}<span>Mensagem do Acompanhamento</span></h2>
<p>${esc(c.reply)}</p>
<p class="ro-hint">${c.origin === "llm" ? "Texto redigido por IA e conferido por regras de segurança." : "Texto gerado por regras de segurança."}${c.escalated ? " Sua terapeuta foi avisada." : ""}</p></section>`;
  } else if (c.status === "consent") {
    companion = `<section aria-labelledby="h-comp" class="step-card"><h2 id="h-comp">${icon("safety.consent")}<span>Acompanhamento</span></h2>
<p>Seu registro foi salvo. Para receber a mensagem do Acompanhamento e avisar sua terapeuta, autorize o acompanhamento.</p>
${needsStopNotice(r.discomfort) ? `<p class="ro-hint">Sem a autorização, sua terapeuta não é avisada por aqui. Se precisar, fale com ela diretamente.</p>` : ""}
<div class="actions-row"><a class="btn btn-secondary target" href="acompanhamento.html">${icon("agent.companion")}<span>Autorizar o acompanhamento</span></a></div></section>`;
  } else if (c.status === "error") {
    companion = `<div class="banner banner-warning"><p>Seu registro foi salvo, mas não conseguimos enviar o check-in agora.${needsStopNotice(r.discomfort) ? " Sua terapeuta ainda não foi avisada: se precisar, fale com ela diretamente." : ""}</p></div>`;
  }
  const s = r.sync?.status;
  let sync = "";
  if (c.status === "demo") {
    companion = `<section aria-labelledby="h-comp" class="step-card"><h2 id="h-comp">${icon("agent.companion")}<span>Acompanhamento</span></h2><p>${esc(DEMO_CHECKIN_TEXT)}</p></section>`;
  }
  if (s === "demo") sync = `<p class="ro-hint">${icon("device.offline", { size: "sm" })} ${esc(DEMO_SYNC_TEXT)}</p>`;
  else if (s === "synced") sync = `<p class="ro-hint">${icon("device.online", { size: "sm" })} Registro enviado ao seu plano.</p>`;
  else if (s === "pending") sync = `<p class="ro-hint">${icon("device.offline", { size: "sm" })} Registro guardado neste aparelho. Ele será enviado quando houver conexão.</p>
<div class="actions-row"><button class="btn btn-secondary target" data-act="sync" type="button">${icon("device.sync")}<span>Enviar agora</span></button></div>`;
  else sync = `<div class="banner banner-warning"><p>Seu registro ficou guardado aqui, mas o envio ao plano está pendente porque há uma prática em aberto no Modo completo. Abra o Modo completo para concluir.</p></div>
<div class="actions-row"><a class="btn btn-secondary target" href="participant.html">${icon("nav.plan")}<span>Abrir o Modo completo</span></a></div>`;
  $("pronto-body").innerHTML = `${stop}
<section aria-labelledby="h-resumo" class="step-card">
<h2 id="h-resumo">${icon("patient.done")}<span>Resumo</span></h2>
<dl class="ro-dl">
<div><dt>Atividade</dt><dd>${esc(r.activityName)}</dd></div>
<div><dt>Você fez</dt><dd>${esc(quantity)}</dd></div>
<div><dt>Desconforto</dt><dd>${r.discomfort === null ? "não informado" : `${r.discomfort} de 10`}</dd></div>
<div><dt>Origem dos números</dt><dd>${esc(originText(r.source, { edited: r.edited, reps: r.sets * r.reps }))}</dd></div>
</dl>
${sync}
</section>
${companion}
<div class="ro-actions"><button class="btn btn-primary target" data-act="back-rotina" id="btn-voltar-rotina" type="button">${icon("action.back")}<span>Voltar para a rotina</span></button></div>`;
}

async function syncNow(btn) {
  btn.disabled = true;
  try {
    const out = await recordPendingOnly();
    if (state.done) state.done.sync = out;
  } finally {
    renderPronto();
    announce(state.done?.sync?.status === "synced" ? "Registro enviado." : "Ainda não foi possível enviar. Seu registro continua guardado.");
  }
}
async function recordPendingOnly() {
  const p = state.session.principal;
  try {
    const outbox = new EventOutbox(new RecoveryStore({ orgId: p.org_id, participantId: p.id }, new StorageAdapter()));
    const res = await new EventDispatcher(outbox, (evs) => client.postEventsBatch(evs)).dispatch();
    return { status: res.status === "synced" ? "synced" : "pending" };
  } catch {
    return { status: "pending" };
  }
}

// ---------- actions ----------
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "retry") { state.load = "idle"; renderRotina(); }
  else if (act === "open") openActivity(el.dataset.id);
  else if (act === "plano") { ev.preventDefault(); go("plano"); }
  else if (act === "retry-goals") loadGoals();
  else if (act === "retry-plano") { state.load = "idle"; renderPlano(); }
  else if (act === "back-history") { if (state.cameFrom) { state.cameFrom = null; history.back(); } else go("rotina"); }
  else if (act === "camera") { try { sessionStorage.setItem(PENDING_KEY, state.activityId || ""); } catch { /* ignore */ } }
  else if (act === "manual") openConcluir(state.activityId, null);
  else if (act === "back-rotina") { state.draft = null; if (state.screen === "pronto") state.done = null; go("rotina"); }
  else if (act === "back-atividade") go("atividade");
  else if (act === "step") {
    const field = el.dataset.field;
    setQuantity(field, state.draft[field] + Number(el.dataset.delta));
  } else if (act === "clear-discomfort") {
    state.draft.discomfort = null;
    document.querySelectorAll('input[name="discomfort"]').forEach((i) => { i.checked = false; });
    $("discomfort-summary").textContent = discomfortSummary(null);
    syncStopBanner();
  } else if (act === "sync") syncNow(el);
});

// ---------- demonstration chrome ----------
function setupDemoChrome() {
  const strip = $("demo-strip");
  strip.hidden = false;
  $("demo-strip-text").textContent = DEMO_STRIP_TEXT;
  $("link-modo-completo").hidden = true;
  $("btn-sair").hidden = true;
  document.title = "Elo — Minha rotina (demonstração)";
  $("btn-demo-reset").addEventListener("click", () => {
    try { sessionStorage.removeItem(DEMO_STORE_KEY); } catch { /* ignore */ }
    memoryCompletions.clear();
    Object.assign(state, { completions: [], activityId: null, draft: null, done: null, pendingCounter: null });
    replace("rotina");
    notify("Demonstração recomeçada.", "info");
  });
}

// ---------- boot ----------
(function boot() {
  const counter = consumeCounterResult((() => { try { return sessionStorage; } catch { return null; } })());
  if (counter) state.pendingCounter = counter;
  if (DEMO) setupDemoChrome();
  const start = state.session ? "rotina" : "entrar";
  history.replaceState({ screen: start }, "", `${location.pathname}${location.search}#${start}`);
  render(start, { focus: false });
})();
