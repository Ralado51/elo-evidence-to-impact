// Painel "Entre sessões" da terapeuta (/api/agentic/v1 + lista do console).
import { iconSvg } from "./ds/icons.mjs";
import { MAX_CONCURRENT, attentionItems, clinicRow, mapLimited, sortClinic } from "./dashboard_model.mjs";
import { createV3Client } from "./api_client.mjs";
import { readSession, writeSession, resolveActivePid, writeActivePid, syncPidLinks, pickDefaultPatient } from "./therapist_session.mjs";
import { markClinicSelected, renderClinic, renderDashboard } from "./dashboard_view.mjs";
import { participantLabels } from "./participant_label.mjs";
import { windowText } from "./dashboard_model.mjs";
import { initSectionNav, showSection, refreshSections } from "./section_nav.mjs";
import { ENTRE_GROUPS } from "./nav_groups.mjs";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// A única sessão da terapeuta (a mesma do portal e do painel): therapist_session.mjs.
let session = readSession();
const BRT = "America/Sao_Paulo"; // todos os horários desta tela: horário de Brasília
const fmt = (iso) => new Date(iso).toLocaleString("pt-BR", { timeZone: BRT, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const DID = { sim: "fez", parcial: "fez em parte", nao: "não fez" };
const STATUS = { succeeded: "concluído", denied: "negado pela política", failed: "falhou", running: "em execução" };
const AGENT_ICON = { data_quality_agent: "device.scan", safety_sentinel: "safety.alert", critic_agent: "evidence.lookup", session_prep_agent: "nav.plan", wearable_agent: "agent.wearable", patient_companion: "agent.companion", clinical_insight_agent: "agent.insight", progress_agent: "agent.progress", movement_agent: "agent.movement" };
const AGENT = { data_quality_agent: "Qualidade de dados", safety_sentinel: "Sentinela", critic_agent: "Crítico", session_prep_agent: "Preparo de sessão", wearable_agent: "Wearable", patient_companion: "Companion", clinical_insight_agent: "Clinical Insight", progress_agent: "Progress", movement_agent: "Movement" };

async function call(base, method, path, body) {
  const r = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${session.token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data?.error?.message || `Erro ${r.status}`), { status: r.status });
  return data;
}
const ag = (m, p, b) => call("/api/agentic/v1", m, p, b);

async function loadParticipants() {
  const { participants } = await call("/api/console/v1", "GET", "/participants");
  const sel = $("who");
  linked = participants;
  // ?pid= (tem prioridade) ou o paciente já escolhido em outra tela; sem nenhum, a escolha padrão vem depois da lista "Seus pacientes".
  const wanted = resolveActivePid(location.search);
  fillSelector(wanted && participants.some((p) => p.participant_id === wanted) ? wanted : "");
  if (!participants.length) sel.innerHTML = '<option value="">Nenhum participante vinculado</option>';
}

// Origem do "sem dados": só o que a visão da clínica já mediu (desconhecido não é rotulado).
const hasDataById = new Map();
const labelMap = () => participantLabels(linked, { hasData: (id) => (hasDataById.has(id) ? hasDataById.get(id) : undefined) });
function fillSelector(prefer = "") {
  const sel = $("who");
  const keep = prefer || sel.value;
  const labels = labelMap();
  const has = keep && linked.some((p) => p.participant_id === keep);
  // Sem paciente escolhido o seletor mostra um convite, nunca um paciente qualquer (ou vazio) como se fosse a escolha.
  sel.innerHTML = (has ? "" : '<option value="">Escolha um paciente</option>') + linked.map((p) => `<option value="${esc(p.participant_id)}">${esc(labels.get(p.participant_id))}</option>`).join("");
  if (has) sel.value = keep;
  paintHead();
}
function paintHead() {
  const pid = $("who").value;
  $("patientName").textContent = pid ? (labelMap().get(pid) || "Paciente") : "Nenhum paciente escolhido";
  $("selTag").hidden = !pid;
}

/** Escolhe o paciente (lista, seletor, ?pid ou padrão): grava a chave compartilhada e atualiza os links entre as telas. */
function choose(id) {
  fillSelector(id); // reconstrói o seletor sem o convite "Escolha um paciente"
  writeActivePid(id);
  syncPidLinks(document, id);
}

// ---------- painel da paciente e visão da clínica ----------
let linked = [];
let dashKey = "";
let dashAt = 0;
let dashPid = "";
const DASH_REFRESH_MS = 30000; // a página inteira atualiza a cada 10 s; o painel diário muda devagar e o servidor limita requisições
// Cada cartão vive em uma seção do menu; antes de rolar, abre a seção dele.
const SECTION_OF = { clinicCard: "sec-pacientes", dashCard: "sec-hoje", escCard: "sec-semana", swarmCard: "sec-agentes" };
const scrollTo = (id) => {
  const el = $(id);
  if (SECTION_OF[id]) showSection(SECTION_OF[id], { focus: false, scroll: false, hash: "replace" });
  el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
};

async function renderDash(pid_) {
  if (pid_ === dashPid && Date.now() - dashAt < DASH_REFRESH_MS) return;
  dashPid = pid_;
  dashAt = Date.now();
  try {
    const data = await ag("GET", `/participants/${pid_}/dashboard?days=14`);
    if (encodeURIComponent($("who").value) !== pid_) return; // a seleção mudou durante a chamada
    $("dash").removeAttribute("aria-busy");
    renderAttention(data);
    const key = pid_ + JSON.stringify(data);
    if (key === dashKey) return; // nada mudou: não redesenha (preserva foco e tooltip)
    dashKey = key;
    renderDashboard($("dash"), data, { onAlert: () => { scrollTo("escCard"); } });
  } catch {
    dashKey = "";
    if (encodeURIComponent($("who").value) === pid_) { $("dash").removeAttribute("aria-busy"); $("dash").innerHTML = '<p class="muted">Painel indisponível no momento.</p>'; }
  }
}

// Ponto de atenção: só o que pede uma decisão (encaminhamento aberto) ou foi achado pelo sentinela. Texto simples, estado com ícone + texto.
function renderAttention(data) {
  const items = attentionItems(data);
  $("attnCard").hidden = !items.length;
  $("attn").innerHTML = items.map((a) => `<li class="attn-item" data-state="${esc(a.state)}"><span class="attn-state">${iconSvg(a.open ? "safety.alert" : "evidence.lookup", { size: "xs" })}<b>${esc(a.stateText)}</b></span> ${esc(a.text)}</li>`).join("");
}

let clinicBusy = false;
async function renderClinicCard() {
  if (clinicBusy) return;
  const box = $("clinic");
  if (!linked.length) { box.innerHTML = '<p class="muted">Nenhum participante vinculado.</p>'; return; }
  clinicBusy = true;
  try {
    const results = await mapLimited(linked, MAX_CONCURRENT, (p) => ag("GET", `/participants/${encodeURIComponent(p.participant_id)}/dashboard?days=14`));
    results.forEach((r, i) => { if (r) hasDataById.set(linked[i].participant_id, (r.days || []).some((d) => d.has_data)); });
    fillSelector();
    const labels = labelMap();
    const rows = sortClinic(linked.map((p, i) => clinicRow({ ...p, label: labels.get(p.participant_id) }, results[i])));
    // Sem paciente escolhido: o primeiro da ordem de atenção (alerta aberto, depois dados mais recentes), nunca um "sem dados" havendo outro com dados.
    if (!$("who").value) { const first = pickDefaultPatient(rows); if (first) choose(first); }
    renderClinic(box, rows, {
      selectedId: $("who").value,
      onSelect: (id) => {
        choose(id);
        render().catch(() => {});
        scrollTo("dashCard");
        $("dashTitle").focus({ preventScroll: true });
      },
    });
  } finally { clinicBusy = false; }
}

// Troca de paciente: os cartões esvaziam na hora (estado "Carregando…") e respostas atrasadas do paciente anterior são descartadas.
const CARDS = ["dash", "brief", "insight", "progress", "swAgents", "swChains", "swBoard", "esc", "camera", "watch"];
let renderSeq = 0;
let shownPid = "";
function clearCards() {
  for (const id of CARDS) { const n = $(id); n.innerHTML = '<p class="muted">Carregando…</p>'; n.setAttribute("aria-busy", "true"); }
  for (const id of ["checkins", "runs"]) { const n = $(id); n.innerHTML = '<tr><td colspan="5" class="muted">Carregando…</td></tr>'; n.setAttribute("aria-busy", "true"); }
  $("watchLimits").textContent = "";
  $("updated").textContent = "";
  $("attnCard").hidden = true;
}
function cardsReady() { for (const id of [...CARDS, "checkins", "runs"]) $(id).removeAttribute("aria-busy"); }

async function render() {
  const pid = $("who").value;
  if (!pid) return;
  writeActivePid(pid);
  syncPidLinks(document, pid);
  paintHead();
  const mine = ++renderSeq;
  const stale = () => mine !== renderSeq || $("who").value !== pid;
  if (pid !== shownPid) {
    shownPid = pid;
    dashKey = ""; dashPid = ""; dashAt = 0; editing = false;
    clearCards();
    markClinicSelected($("clinic"), pid);
  }
  const pid_ = encodeURIComponent(pid);
  renderDash(pid_); // independente do resto: uma falha aqui não derruba os outros cards
  const [comp, runs] = await Promise.all([ag("GET", `/participants/${pid_}/companion`), ag("GET", `/participants/${pid_}/agent-runs`)]);
  if (stale()) return;
  let watch = null;
  try { watch = await ag("GET", `/participants/${pid_}/wearable/summary?days=14`); } catch { watch = null; }
  if (stale()) return;

  // encaminhamentos: abertos primeiro
  const escs = [...comp.escalations].sort((a, b) => (a.state === "aberto" ? -1 : 1) - (b.state === "aberto" ? -1 : 1));
  $("esc").innerHTML = escs.length ? escs.map((e) => `
    <div class="card ${e.state === "aberto" ? (["alta", "emergencia"].includes(e.data.urgency) ? "danger" : "warn") : ""}" style="margin:.5rem 0">
      <span class="tag ${e.data.urgency}">${esc(e.data.urgency)}</span><span class="tag">${esc(e.state)}</span>
      <span class="muted">${fmt(e.created_at)}</span>
      <p>${esc(e.data.summary)}</p>
      <p class="muted">Sinais: ${e.data.flags.map(esc).join(", ")}${e.data.therapist_note ? ` · Sua nota: ${esc(e.data.therapist_note)}` : ""}</p>
      ${e.state === "aberto" ? `<div class="row"><input data-note="${esc(e.record_id)}" placeholder="Nota (opcional)" style="flex:1;padding:.45rem;border-radius:4px;border:1px solid #6b7177"><button data-ack="${esc(e.record_id)}">Marcar como revisado</button></div>` : ""}
    </div>`).join("") : '<p class="muted">Nenhum.</p>';
  document.querySelectorAll("[data-ack]").forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.ack;
      const note = document.querySelector(`[data-note="${CSS.escape(id)}"]`)?.value || null;
      await ag("POST", `/participants/${pid_}/escalations/${encodeURIComponent(id)}/ack`, { note });
      render();
    };
  });

  // câmera
  try {
    const mov = await ag("GET", `/participants/${pid_}/movement/summary?days=14`);
    if (stale()) return;
    $("camera").innerHTML = mov.sessions.length ? mov.sessions.slice(0, 3).map((m) => `
      <div style="margin:.4rem 0 .8rem"><strong>${m.started_at ? fmt(m.started_at) : "—"}</strong> · ${esc(m.mode || "")}
      <ul class="stmts">${m.statements.map((st) => `<li><span class="kind">${esc(st.kind)}</span> ${esc(st.text)}</li>`).join("")}</ul></div>`).join("")
      : '<p class="muted">Sem sessões de câmera nos últimos 14 dias.</p>';
  } catch { /* opcional */ }

  // relógio
  if (watch && watch.sessions.length) {
    $("watch").innerHTML = watch.sessions.slice(0, 3).map((s) => `
      <div style="margin:.4rem 0 .8rem">
        <strong>${fmt(s.start)}</strong> · ${esc(s.device_model || "relógio")} · <span class="tag">qualidade ${esc(s.quality)}</span>
        <ul class="stmts">${s.statements.map((st) => `<li><span class="kind">${esc(st.kind)}</span> ${esc(st.text)}</li>`).join("")}</ul>
      </div>`).join("");
    $("watchLimits").textContent = watch.limitations.join(" ");
  } else {
    $("watch").innerHTML = '<p class="muted">Sem dados do relógio nos últimos 14 dias. Ausência de dado não significa ausência de atividade.</p>';
    $("watchLimits").textContent = "";
  }

  // check-ins
  $("checkins").innerHTML = comp.checkins.length ? comp.checkins.map((c) => {
    const ci = c.data.checkin;
    return `<tr><td data-l="Quando">${fmt(c.created_at)}</td><td data-l="Atividade">${DID[ci.did_activity]}</td><td data-l="Dor">${ci.pain == null ? "não informada" : `${ci.pain}/10`}</td><td data-l="Cansaço">${esc(ci.fatigue || "não informado")}</td><td data-l="Nota">${esc(ci.note || "")}</td></tr>`;
  }).join("") : '<tr><td colspan="5" class="muted">Nenhum.</td></tr>';

  // trilha
  $("runs").innerHTML = runs.runs.length ? runs.runs.slice(0, 30).map((r) => `
    <tr><td data-l="Quando">${fmt(r.started_at)}</td><td data-l="Agente"><span class="agent-ico">${AGENT_ICON[r.agent] ? iconSvg(AGENT_ICON[r.agent], { size: "xs" }) : ""}${esc(AGENT[r.agent] || r.agent)}</span> <span class="muted">${esc(r.agent_version)}</span></td>
    <td data-l="Ação">${esc(r.action)}</td><td data-l="Nível"><span class="tag">${esc(r.level)}</span></td>
    <td data-l="Resultado">${esc(STATUS[r.status] || r.status)}${r.safety && !r.safety.allowed ? ` · <span class="muted">${esc(r.safety.reasons.join("; "))}</span>` : ""}</td></tr>`).join("")
    : '<tr><td colspan="5" class="muted">Nenhuma.</td></tr>';
  await renderSwarm(pid_, stale).catch(() => { if (!stale()) $("swAgents").innerHTML = '<p class="muted">Enxame indisponível no momento.</p>'; });
  await renderProgress(pid_, stale).catch(() => { if (!stale()) $("progress").innerHTML = '<p class="muted">Comparação indisponível no momento.</p>'; });
  await renderInsight(pid_, stale);
  if (stale()) return;
  cardsReady();
  $("updated").textContent = `Atualizado às ${new Date().toLocaleTimeString("pt-BR", { timeZone: BRT, hour: "2-digit", minute: "2-digit" })}`;
}

async function loadPolicy() {
  const p = await ag("GET", "/policy");
  $("policy").innerHTML = Object.entries(p.actions).map(([a, s]) =>
    `<tr><td>${esc(a)}</td><td><span class="tag">${esc(s.level)}</span></td><td>${esc(s.consent || "—")}</td></tr>`).join("");
}

// ---------- entrada e arranque ----------
let started = false;
function showSignin(message = "") {
  $("app").hidden = true;
  $("signin").hidden = false;
  $("btnSignout").hidden = true;
  document.querySelectorAll("#es-nav .nav-auth").forEach((a) => { a.hidden = true; });
  document.documentElement.dataset.tabbar = "off";
  refreshSections();
  const err = $("signinError");
  err.textContent = message;
  err.hidden = !message;
}

async function startApp() {
  $("signin").hidden = true;
  $("app").hidden = false;
  $("btnSignout").hidden = false;
  document.querySelectorAll("#es-nav .nav-auth").forEach((a) => { a.hidden = false; });
  document.documentElement.dataset.tabbar = "on";
  refreshSections();
  syncPidLinks(document, resolveActivePid(location.search));
  loadPolicy().catch(() => {});
  try {
    await loadParticipants();
    await renderClinicCard().catch(() => {}); // também escolhe o paciente padrão quando nenhum foi escolhido
    if ($("who").value) await render();
  } catch (e) {
    if (e.status === 401) { writeSession(null); session = null; showSignin("Sua entrada expirou. Entre de novo."); return; }
  }
  if (started) return;
  started = true;
  $("who").onchange = () => { if ($("who").value) { choose($("who").value); markClinicSelected($("clinic"), $("who").value); render().catch(() => {}); } };
  setInterval(() => renderClinicCard().catch(() => {}), 60000);
  setInterval(() => render().catch(() => {}), 10000);
}

$("form-signin").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const username = $("signin-username").value.trim();
  const password = $("signin-password").value;
  const err = $("signinError");
  if (!username || !password) { err.textContent = "Digite o usuário e a senha."; err.hidden = false; return; }
  $("btn-signin").disabled = true;
  try {
    const res = await createV3Client().loginTherapist(username, password);
    session = { token: res.data.token, expires_at: res.data.expires_at, principal: res.data.principal };
    writeSession(session);
    $("signin-password").value = "";
    await startApp();
  } catch {
    err.textContent = "Não foi possível entrar. Confira o usuário e a senha.";
    err.hidden = false;
  } finally {
    $("btn-signin").disabled = false;
  }
});
$("btnSignout").addEventListener("click", () => { writeSession(null); session = null; showSignin(); });
$("attnBtn").addEventListener("click", () => { scrollTo("escCard"); $("escTitle").focus({ preventScroll: true }); });

initSectionNav({ nav: "#es-nav", isLoggedIn: () => !!session?.token, signinId: "sec-entrar", workId: "sec-pacientes", hideWhenLoggedIn: ["sec-entrar"], groups: ENTRE_GROUPS, ariaFallback: "Abas de Entre sessões" });
if (!session?.token) showSignin();
else startApp();

const KIND = { observado: "Observado", medido: "Medido", relatado: "Relatado pelo paciente", desconhecido: "Desconhecido", limitacao: "Limitação" };
// "Aprovado" aqui é só a revisão de um rascunho dos agentes; não é resumo publicado (isso é outra etapa, no painel).
const STATE = { rascunho: "rascunho dos agentes, ainda sem revisão", aprovado: "Rascunho dos agentes revisado pela terapeuta", rejeitado: "rascunho dos agentes rejeitado pela terapeuta", corrigido: "rascunho dos agentes corrigido e revisado pela terapeuta" };
let editing = false;

async function renderInsight(pid_, stale = () => false) {
  if (editing) return; // não sobrescreve a edição em andamento
  const { insights } = await ag("GET", `/participants/${pid_}/insights`);
  if (stale()) return;
  const ins = insights[0];
  if (!ins) { $("insight").innerHTML = '<p class="muted">Nenhum rascunho ainda.</p>'; return; }
  const d = ins.data;
  const ev = (refs) => refs.length ? `<span class="muted" title="${esc(refs.map((r) => d.evidence[r] || r).join("\n"))}"> · ${plural(refs.length, "evidência", "evidências")}</span>` : "";
  $("insight").innerHTML = `
    <p class="muted">${fmt(d.period.since)} – ${fmt(d.period.until)} · Fontes: ${d.sources.map(esc).join(", ") || "nenhuma"} ·
      Método: ${esc(d.method.agent)} ${esc(d.method.version)} (${esc(d.method.origin)}) · <span class="tag">${esc(STATE[ins.state] || ins.state)}</span></p>
    <ul class="stmts" id="stmts">${d.statements.map((st) => `<li><span class="kind">${esc(KIND[st.kind] || st.kind)}</span> ${esc(st.text)}${ev(st.evidence_refs)}${st.authored_by ? ' <span class="tag">terapeuta</span>' : ""}${st.warnings ? ` <span class="tag media">${esc(st.warnings.join("; "))}</span>` : ""}</li>`).join("")}</ul>
    ${d.blocked_claims.length ? `<div class="card danger" style="margin:.6rem 0"><strong>Afirmações bloqueadas pelo Safety Engine (${d.blocked_claims.length})</strong>
      <ul class="stmts">${d.blocked_claims.map((b) => `<li><s>${esc(b.text)}</s> <span class="muted">— ${esc(b.blocked_reasons.join("; "))}</span></li>`).join("")}</ul></div>` : ""}
    ${d.critic ? (d.critic.conflicts.length ? `<div class="card warn" style="margin:.6rem 0"><strong class="agent-ico">${iconSvg("evidence.lookup", { size: "sm" })}Revisão do crítico: ${plural(d.critic.conflicts.length, "ponto", "pontos")} para conferir</strong>
      <ul class="stmts">${d.critic.conflicts.map((c) => `<li>${esc(c.text)} <em>${esc(c.question)}</em>${c.evidence_refs.length ? ` <span class="muted">· ${plural(c.evidence_refs.length, "evidência", "evidências")}</span>` : ""}</li>`).join("")}</ul>
      <p class="muted">O crítico não apaga frases: só aponta evidência contrária. ${esc(d.critic.method)}</p></div>`
      : `<p class="muted agent-ico">${iconSvg("evidence.lookup", { size: "xs" })}O crítico não encontrou evidência contrária às frases.</p>`) : ""}
    ${d.questions.length ? `<p><strong>Perguntas para a terapeuta</strong></p><ul class="stmts">${d.questions.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
    <p class="muted">Limitações: ${d.limitations.map(esc).join(" ")}</p>
    ${d.review?.note ? `<p class="muted">Sua nota: ${esc(d.review.note)}</p>` : ""}
    ${ins.state === "rascunho" ? `<div class="row"><button id="approve">Aprovar</button><button id="correct" class="secondary">Corrigir</button><button id="reject" class="secondary">Rejeitar</button></div>` : ""}`;
  if (ins.state !== "rascunho") return;
  const review = async (body) => { await ag("POST", `/participants/${pid_}/insights/${encodeURIComponent(ins.record_id)}/review`, body); editing = false; render(); };
  $("approve").onclick = () => review({ decision: "approve" });
  $("reject").onclick = () => { const note = prompt("Motivo da rejeição (opcional):") || null; review({ decision: "reject", note }); };
  $("correct").onclick = () => {
    editing = true;
    $("stmts").innerHTML = d.statements.map((st, i) => `<li><span class="kind">${esc(KIND[st.kind] || st.kind)}</span>
      <textarea data-i="${i}" rows="2">${esc(st.text)}</textarea></li>`).join("");
    const btn = $("correct"); btn.textContent = "Salvar correção";
    btn.onclick = () => review({ decision: "correct", statements: d.statements.map((st, i) => ({ ...st, text: document.querySelector(`[data-i="${i}"]`).value })) });
  };
}

$("draft").onclick = async () => {
  const pid = $("who").value; if (!pid) return;
  $("draft").disabled = true; $("draft").textContent = "Preparando…";
  try { await ag("POST", `/participants/${encodeURIComponent(pid)}/insights/draft?days=14`); editing = false; await render(); }
  catch (e) { alert(e.message); }
  finally { $("draft").disabled = false; $("draft").textContent = "Preparar rascunho"; }
};
$("probeBtn").onclick = async () => {
  const r = await ag("POST", "/safety/check", { text: $("probe").value, evidence_refs: ["evidencia-de-teste"], assume_refs_exist: true });
  $("probeOut").innerHTML = r.allowed ? '<span class="tag">permitida</span> A frase descreve sem concluir além da evidência.'
    : `<span class="tag alta">bloqueada</span> ${r.reasons.map(esc).join("; ")}`;
};

const dm = (iso) => iso.split("-").reverse().slice(0, 2).join("/");
const num = (v, unit) => v == null ? "—" : `${Number.isInteger(v) ? v : v.toFixed(1).replace(".", ",")}${unit && unit !== "dia(s)" ? ` ${unit}` : ""}`;

async function renderProgress(pid_, stale = () => false) {
  const p = await ag("GET", `/participants/${pid_}/progress`);
  if (stale()) return;
  const a = p.periods.anterior, c = p.periods.atual;
  const rows = p.metrics.filter((m) => m.direction !== "sem_base").map((m) => {
    const d = m.delta == null ? "" : `${m.delta > 0 ? "+" : m.delta < 0 ? "−" : "±"}${num(Math.abs(m.delta), m.unit)}`;
    return `<tr><td data-l="Indicador">${esc(m.label)} <span class="kind">${esc(m.source)}</span></td>
      <td data-l="Semana anterior, de ${dm(a.inicio)} a ${dm(a.fim)}">${num(m.anterior, m.unit)}</td>
      <td data-l="Semana atual, de ${dm(c.inicio)} a ${dm(c.fim)}">${num(m.atual, m.unit)}</td>
      <td data-l="Diferença">${esc(d)}</td></tr>`;
  }).join("");
  const unknown = p.statements.filter((s) => s.kind === "desconhecido");
  $("progress").innerHTML = `
    <p class="muted"><b>Semana atual: de ${dm(c.inicio)} a ${dm(c.fim)}</b> (sete dias até hoje, calculada agora) · <b>Semana anterior: de ${dm(a.inicio)} a ${dm(a.fim)}</b>. Registros do dia a dia (Minha rotina e check-ins), câmera e relógio.</p>
    ${rows ? `<table class="stack"><thead><tr><th>Indicador</th><th>Semana anterior<br><span class="muted">de ${dm(a.inicio)} a ${dm(a.fim)}</span></th><th>Semana atual<br><span class="muted">de ${dm(c.inicio)} a ${dm(c.fim)}</span></th><th>Diferença</th></tr></thead><tbody>${rows}</tbody></table>`
      : '<p class="muted">Ainda não há duas semanas com registros para comparar.</p>'}
    ${unknown.length ? `<ul class="stmts">${unknown.map((s) => `<li><span class="kind">desconhecido</span> ${esc(s.text)}</li>`).join("")}</ul>` : ""}
    ${p.blocked_claims?.length ? `<p class="muted">${p.blocked_claims.length === 1 ? "1 afirmação bloqueada" : `${p.blocked_claims.length} afirmações bloqueadas`} pelo Safety Engine.</p>` : ""}
    <p class="muted">Limitações: ${p.limitations.map(esc).join(" ")}</p>`;
}

// ---------------- enxame ----------------
const EVT = {
  "wearable.batch_received": "Relógio enviou dados", "wearable.session_summarized": "Sessão do relógio resumida",
  "camera.sessions_changed": "Novas sessões de câmera", "checkin.received": "Check-in recebido", "quality.issue": "Problema de qualidade",
  "progress.updated": "Comparação semanal atualizada", "escalation.opened": "Encaminhamento aberto", "insight.drafted": "Rascunho do Insight criado",
  "insight.criticized": "Rascunho revisado pelo crítico", "brief.updated": "Preparo de sessão atualizado",
};
const SRC = { "relógio": "relógio", "câmera (núcleo v3)": "câmera", patient_companion: "Companion (paciente)", clinical_insight_agent: "Clinical Insight" };
const DSTATUS = { executou: ["executou", "ok"], desligado: ["desligado", "baixa"], orcamento_esgotado: ["orçamento esgotado", "media"],
  intervalo_minimo: ["aguardando intervalo", "baixa"], profundidade_maxima: ["profundidade máxima", "media"], ignorado_proprio_evento: ["próprio evento", "baixa"],
  negado: ["negado pela política", "alta"], falhou: ["falhou", "alta"], sem_handler: ["sem handler", "baixa"] };
const agentName = (a) => AGENT[a] || SRC[a] || a;
const agentIco = (a) => AGENT_ICON[a] ? iconSvg(AGENT_ICON[a], { size: "xs" }) : "";
let swarmOrg = null;

async function renderSwarm(pid_, stale = () => false) {
  const v = await ag("GET", `/participants/${pid_}/swarm`);
  if (stale()) return;
  // preparo
  const b = v.brief;
  const winText = (w) => (w ? ` <span class="muted">· de ${dm(w.inicio)} a ${dm(w.fim)}${w.anterior_inicio ? `, comparada com de ${dm(w.anterior_inicio)} a ${dm(w.anterior_fim)}` : ""}</span>` : "");
  const curWin = v.windows?.atual;
  const builtDay = b?.data?.built_for_day;
  // O preparo é uma foto do quadro no momento em que foi montado; "Semana a semana" é calculado na hora. Se o dia mudou, isso fica escrito.
  const staleNote = b && builtDay && curWin && builtDay !== curWin.fim
    ? `<p class="muted"><b>Atenção:</b> este resumo foi montado em ${dm(builtDay)} e não se atualiza sozinho; a semana atual agora é de ${dm(curWin.inicio)} a ${dm(curWin.fim)}. Os números do cartão "Semana a semana" são calculados na hora, por isso podem ser diferentes.</p>` : "";
  $("brief").innerHTML = b ? `<ul class="stmts">${b.data.lines.map((l) => `<li><span class="kind">${esc(KIND[l.kind] || l.kind)}</span> ${esc(l.text)}${winText(l.window)}${l.source_agent ? ` <span class="agent-ico muted">${agentIco(l.source_agent)}${esc(agentName(l.source_agent))}</span>` : ""}${l.evidence_refs?.length ? ` <span class="muted">· ${plural(l.evidence_refs.length, "evidência", "evidências")}</span>` : ""}</li>`).join("")}</ul>
    <p class="muted">Montado em ${fmt(b.updated_at)} (horário de Brasília) · ${esc(b.data.method)}. A janela de datas aparece ao lado de cada número que depende de período.</p>${staleNote}` : '<p class="muted">Ainda sem resumo. Ele aparece quando o enxame publica achados (relógio, check-in, câmera ou rascunho).</p>';
  // agentes
  $("swAgents").innerHTML = v.agents.concat(v.direct).map((a) => {
    const direct = !v.agents.includes(a);
    return `<div class="sw-agent${a.enabled ? "" : " off"}">
      <div class="sw-top"><span class="agent-ico"><b>${agentIco(a.agent)}${esc(a.title)}</b></span><span class="tag">${esc(a.level)}</span></div>
      <p class="muted">${esc(a.does)}</p>
      <p class="sw-io"><span class="kind">escuta</span> ${a.listens.map((x) => esc(EVT[x] || x)).join(" · ")}${a.emits.length ? `<br><span class="kind">emite</span> ${a.emits.map((x) => esc(EVT[x] || x)).join(" · ")}` : ""}</p>
      <p class="muted">${plural(a.runs_last_hour, "execução", "execuções")} na última hora${a.budget_per_hour ? ` de ${a.budget_per_hour}` : ""}${a.last_run_at ? ` · última ${fmt(a.last_run_at)}` : ""}</p>
      ${direct ? '<p class="muted">Acionado por pedido direto.</p>' : `<button class="secondary sw-toggle" data-agent="${esc(a.agent)}" data-on="${a.enabled}" aria-pressed="${a.enabled}">${iconSvg(a.enabled ? "patient.pause" : "patient.play", { size: "xs" })}${a.enabled ? "Desligar" : "Ligar"}<span class="vh"> ${esc(a.title)}</span></button>`}
    </div>`;
  }).join("");
  document.querySelectorAll(".sw-toggle").forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      await ag("POST", `/swarm/agents/${encodeURIComponent(btn.dataset.agent)}/switch`, { enabled: btn.dataset.on !== "true" }).catch(() => {});
      render();
    };
  });
  // cadeias: as 4 mais recentes, em árvore pela causa
  const roots = [...new Set(v.events.map((e) => e.root_event_id))].slice(0, 4);
  const chains = await Promise.all(roots.map((r) => ag("GET", `/participants/${pid_}/swarm/chains/${encodeURIComponent(r)}`).catch(() => null)));
  if (stale()) return;
  $("swChains").innerHTML = chains.filter(Boolean).map((c) => `<div class="sw-chain">${tree(c.events, null)}</div>`).join("") || '<p class="muted">Nenhum evento ainda.</p>';
  // quadro
  const byAgent = {};
  for (const f of v.board) (byAgent[f.agent] ||= []).push(f);
  $("swBoard").innerHTML = Object.keys(byAgent).length ? Object.entries(byAgent).map(([a, fs]) => `
    <div class="sw-board"><p><span class="agent-ico"><b>${agentIco(a)}${esc(agentName(a))}</b></span> <span class="muted">${fmt(fs[0].created_at)}</span></p>
    <ul class="stmts">${fs.slice(0, 5).map((f) => `<li><span class="kind">${esc(KIND[f.kind] || f.kind)}</span> ${esc(f.text)}${f.evidence_refs.length ? ` <span class="muted">· ${plural(f.evidence_refs.length, "evidência", "evidências")}</span>` : ""}</li>`).join("")}</ul></div>`).join("")
    : '<p class="muted">Quadro vazio.</p>';
}

function tree(events, parent) {
  const kids = events.filter((e) => e.cause_event_id === parent);
  if (!kids.length) return "";
  return `<ul class="sw-tree">${kids.map((e) => `<li>
    <span class="sw-ev"><b>${esc(EVT[e.type] || e.type)}</b> <span class="muted">por ${esc(agentName(e.source))} · ${fmt(e.created_at)}</span></span>
    ${e.dispatch.length ? `<span class="sw-disp">${e.dispatch.map((d) => { const [t, c] = DSTATUS[d.status] || [d.status, "baixa"]; return `<span class="tag ${c}">${esc(agentName(d.agent))}: ${esc(t)}${d.findings ? ` · ${plural(d.findings, "achado", "achados")}` : ""}${d.blocked ? ` · ${plural(d.blocked, "bloqueado", "bloqueados")}` : ""}</span>`; }).join(" ")}</span>` : ""}
    ${tree(events, e.event_id)}</li>`).join("")}</ul>`;
}
