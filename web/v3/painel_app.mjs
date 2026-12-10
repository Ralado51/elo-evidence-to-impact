/**
 * Elo v3 — therapist dashboard controller ("painel").
 * Reads only /api/v3 (contract client for most calls, plain fetch for the two read/verify
 * routes the typed client does not wrap). Never writes clinical data and never derives a
 * clinical number: every figure on screen comes from an approved fact or the verifier.
 */

import { participantLabels } from "./participant_label.mjs";
import { readSession as readSharedSession, writeSession as writeSharedSession, resolveActivePid, writeActivePid, syncPidLinks } from "./therapist_session.mjs";
import { announce } from "./a11y.mjs";
import { eloIcon } from "./ds/icons.mjs";
import { createV3Client } from "./api_client.mjs";
import { createContextStore } from "./context_store.mjs";
import { createFeedback } from "./feedback.mjs";
import { loadCatalogs, legacyFindings } from "./domain_fields.mjs";
import { describeApiError } from "./therapist_model.mjs";
import { initSectionNav, showSection, refreshSections } from "./section_nav.mjs";
import { PAINEL_GROUPS } from "./nav_groups.mjs";
import { initI18n, t, tm, bindText, label as enumLabel, formatDateTime, formatDateTimeBrt } from "./i18n.mjs";
import { renderErrorTechnical } from "./ui_messages.mjs";
import {
  ASSISTANCE_LEVELS,
  executionLabel,
  assistanceSeries,
  chartGeometry,
  computeKpis,
  describeVerifyFailure,
  exaggeratedLevel,
  exaggeratedSentence,
  headline,
  proposalFromFact,
} from "./painel_model.mjs";

const RECENTS_KEY = "elo_v3_painel_recents";
const SVG_NS = "http://www.w3.org/2000/svg";

const $ = (id) => document.getElementById(id);
const state = { session: null, client: null, patient: null };

// One therapist session for portal, Entre sessões and Painel (therapist_session.mjs).
const readSession = () => readSharedSession();
const saveSession = (s) => writeSharedSession(s);

function readRecents() {
  try {
    const list = JSON.parse(window.localStorage.getItem(RECENTS_KEY) || "[]");
    return Array.isArray(list) ? list.filter((r) => r && typeof r.id === "string") : [];
  } catch {
    return [];
  }
}

function rememberPatient(id, alias) {
  try {
    const next = [{ id, alias }, ...readRecents().filter((r) => r.id !== id)].slice(0, 5);
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

// ARQ-04 / CMP-10: one store per page; the dashboard had no guard against late responses.
const ctxStore = createContextStore();

// ARQ-04 / CMP-03: shared feedback (the painel has an error banner only).
const feedback = createFeedback({
  errorBanner: $("error-banner"), errorBannerText: $("error-banner-text"), successBanner: null, successBannerText: null,
  bindText, renderErrorTechnical, announce,
});
ctxStore.onReset((reason) => feedback.onContextChange(reason));

function showError(error) {
  const info = describeApiError(error);
  feedback.showError(error?.code || "ERROR", info.msg, info.technical, { scope: error?.code === "UNAUTHENTICATED" ? "global" : "participant" });
}

function clearError() {
  feedback.clearError();
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "text") node.textContent = v;
    else if (k === "class") node.className = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
}

async function rawFetch(method, path, body, signal) {
  const res = await fetch(path, {
    ...(signal ? { signal } : {}),
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${state.session.token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

function setSignedIn(signedIn) {
  $("sec-entrar").hidden = signedIn;
  $("painel-conteudo").hidden = !signedIn;
  $("nav-entrar").hidden = signedIn;
  for (const a of document.querySelectorAll(".nav-auth")) a.hidden = !signedIn;
  setCaseNav(signedIn && !$("paciente").hidden);
  $("btn-signout").hidden = !signedIn;
  refreshSections(); // o menu em abas reaplica a seção visível (entrar x paciente)
}

function setCaseNav(visible) {
  for (const a of document.querySelectorAll(".nav-case")) a.hidden = !visible;
}

function renderRecents() {
  const list = readRecents();
  $("recents").hidden = list.length === 0;
  const ul = $("recents-list");
  ul.replaceChildren();
  const shown = participantLabels(list.map((r) => ({ participant_id: r.id, alias: r.alias })), { fallbackAlias: t("pn.js.participant") });
  for (const r of list) {
    const btn = el("button", { type: "button", class: "btn btn-secondary target", text: shown.get(r.id) || r.alias || t("pn.js.participant") });
    btn.addEventListener("click", () => openPatient(r.id));
    ul.append(el("li", {}, [btn]));
  }
}

/* ---------- rendering ---------- */

function renderKpis(kpis) {
  const ul = $("kpi-list");
  ul.replaceChildren();
  const level = (l) => (l ? ASSISTANCE_LEVELS[l].label : "—");
  const items = [
    [String(kpis.sessions), t("pn.js.kpi_sessions")],
    [t("pn.js.of", { a: kpis.completed, b: kpis.executionTotal }), t("pn.js.kpi_complete")],
    [level(kpis.firstLevel), t("pn.js.kpi_first")],
    [level(kpis.latestLevel), t("pn.js.kpi_last")],
  ];
  for (const [value, text] of items) {
    ul.append(
      el("li", { class: "kpi" }, [el("span", { class: "kpi-value", text: value }), el("span", { class: "kpi-label", text })])
    );
  }
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function renderChart(host, { chain, transitions }) {
  if (chain.length === 0) {
    host.append(el("p", { class: "elo-muted", text: t("pn.js.no_chart") }));
    return "";
  }
  const g = chartGeometry(chain);
  const root = svg("svg", { viewBox: `0 0 ${g.width} ${g.height}`, "aria-hidden": "true", focusable: "false" });
  for (const lvl of ["full", "some", "none"]) {
    const y = g.yByLevel[lvl];
    root.append(svg("line", { class: "grid-line", x1: g.padLeft, x2: g.width - g.padRight, y1: y, y2: y }));
    const ax = svg("text", { class: "axis-label", x: g.padLeft - 12, y: y + 5, "text-anchor": "end" });
    ax.textContent = ASSISTANCE_LEVELS[lvl].label;
    root.append(ax);
  }
  for (const { from, to } of transitions) {
    const a = g.points[from - 1];
    const b = g.points[to - 1];
    root.append(svg("line", { class: "series-line", x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
  }
  for (const p of g.points) {
    const shape = p.level === "none" ? "rect" : "circle";
    const common = { class: `pt pt-${p.level}` };
    const node =
      shape === "rect"
        ? svg("rect", { ...common, x: p.x - 9, y: p.y - 9, width: 18, height: 18, rx: 3 })
        : svg("circle", { ...common, cx: p.x, cy: p.y, r: p.level === "full" ? 10 : 9 });
    root.append(node);
    const tx = svg("text", { class: "tick-label", x: p.x, y: g.height - 28, "text-anchor": "middle" });
    tx.textContent = t("pn.js.session_n", { n: p.index });
    root.append(tx);
    const ex = svg("text", { class: "tick-label", x: p.x, y: g.height - 10, "text-anchor": "middle" });
    ex.textContent = executionLabel(chain[p.index - 1].execution);
    root.append(ex);
  }
  host.append(root);
  const levelsText = chain
    .map((c, i) => t("pn.js.chart_item", { n: i + 1, level: ASSISTANCE_LEVELS[c.level].label.toLowerCase() }) + " · " + executionLabel(c.execution))
    .join("; ");
  return t("pn.js.chart_desc", { items: levelsText });
}

function renderTransitions(ul, transitions) {
  for (const tr of transitions) {
    // ícone só indica a DIREÇÃO da ajuda relatada; o texto continua dizendo o quê (não é avaliação clínica)
    const icon = tr.direction === "less_help_reported" ? "report.less_help" : tr.direction === "more_help_reported" ? "report.more_help" : "report.same_help";
    const text = enumLabel("transition", tr.direction).toLowerCase();
    const cls = tr.direction === "less_help_reported" ? "chip chip-good" : tr.direction === "more_help_reported" ? "chip chip-warn" : "chip chip-same";
    ul.append(el("li", { class: cls }, [eloIcon(icon, { size: "xs" }), t("pn.js.transition", { from: tr.from, to: tr.to, text })].filter(Boolean)));
  }
}

function renderSessions(ol, chain) {
  chain.forEach((c, i) => {
    const exec = executionLabel(c.execution);
    ol.append(
      el("li", { class: "session-row" }, [
        el("span", { class: "session-n", text: t("pn.js.session_n", { n: i + 1 }) }),
        el("span", { class: "chip", text: exec }),
        el("span", { class: `chip ${c.level === "none" ? "chip-good" : c.level === "full" ? "chip-warn" : "chip-same"}`, text: ASSISTANCE_LEVELS[c.level].label }),
      ])
    );
  });
  if (chain.length === 0) ol.append(el("li", { class: "elo-muted", text: t("pn.js.no_sessions") }));
}

function renderAssistance(series) {
  const chart = $("evolution-chart");
  const transitionList = $("transition-list");
  const sessionList = $("session-list");
  chart.replaceChildren();
  transitionList.replaceChildren();
  sessionList.replaceChildren();
  const descriptions = [];
  if (series.length === 0) {
    descriptions.push(renderChart(chart, { chain: [], transitions: [] }));
    renderSessions(sessionList, []);
  }
  for (const [index, group] of series.entries()) {
    const name = t("pn.js.series_n", { n: index + 1 });
    const note = group.splitKeys.length
      ? t("pn.js.series_split_keys", { keys: group.splitKeys.join(", ") })
      : "";
    const title = [name, note].filter(Boolean).join(" · ");
    chart.append(el("p", { text: title }));
    descriptions.push(title + " " + renderChart(chart, group));
    const transitions = el("ul", { "aria-label": title });
    renderTransitions(transitions, group.transitions);
    if (transitions.childElementCount) transitionList.append(el("li", {}, [el("p", { text: name }), transitions]));
    const sessions = el("ol", { "aria-label": title });
    renderSessions(sessions, group.chain);
    sessionList.append(el("li", {}, [el("p", { text: name }), sessions]));
  }
  $("evolution-chart-desc").textContent = descriptions.join(" ");
}

function renderApproved(facts, approvedIds) {
  const ul = $("approved-list");
  ul.replaceChildren();
  const rows = facts.filter((f) => approvedIds.has(f.fact_id) && f.rendered?.text_ptbr);
  const preferred = rows.filter((f) => f.type === "F04" || f.type === "F03");
  for (const f of preferred) {
    const lim = (f.rendered.limitations_ptbr || []).map((txt) => el("li", { text: txt }));
    ul.append(
      el("li", { class: "approved-item", "data-fact-type": f.type }, [
        el("p", { text: f.rendered.text_ptbr, "data-clinical-text": "" }),
        el("ul", { "data-clinical-text": "" }, lim),
      ])
    );
  }
  if (preferred.length === 0) ul.append(el("li", { class: "elo-muted", text: t("pn.js.no_evidence") }));
}

function renderTimeline(items) {
  const ol = $("timeline-list");
  ol.replaceChildren();
  for (const it of items) {
    const when = formatDateTimeBrt(it.occurred_at);
    ol.append(
      el("li", {}, [
        el("span", { class: "when", text: when }),
        el("span", { text: enumLabel("timeline", it.kind) }),
      ])
    );
  }
}

function fillVerifySelect(chain, facts) {
  const sel = $("verify-session");
  sel.replaceChildren();
  chain.forEach((c, i) => {
    const fact = facts.find((f) => f.fact_id === c.factId);
    if (!fact) return;
    sel.append(el("option", { value: c.factId, text: t("pn.js.verify_option", { n: i + 1, level: ASSISTANCE_LEVELS[c.level].label.toLowerCase() }) }));
  });
  const has = sel.options.length > 0;
  $("btn-verify-true").disabled = !has;
  $("btn-verify-false").disabled = !has;
}

async function runVerify(kind) {
  const factId = $("verify-session").value;
  const idx = state.patient.chain.findIndex((c) => c.factId === factId);
  const fact = state.patient.facts.find((f) => f.fact_id === factId);
  if (!fact || idx < 0) return;
  const exaggerated = kind === "exaggerated";
  const realLevel = state.patient.chain[idx].level;
  const level = exaggerated ? exaggeratedLevel(realLevel) : null;
  const proposal = proposalFromFact(fact, level);
  const claim = exaggerated ? exaggeratedSentence(idx + 1, level) : fact.rendered.text_ptbr;
  const ticket = ctxStore.capture();
  const res = await rawFetch("POST", "/api/v3/facts/verify", proposal);
  if (!ticket.isCurrent()) return; // verification result of a previous patient must not be shown on the current one
  const out = $("verify-output");
  out.hidden = false;
  $("verify-claim").textContent = claim;
  if (exaggerated) $("verify-claim").removeAttribute("data-clinical-text");
  else $("verify-claim").setAttribute("data-clinical-text", "");
  const verdict = $("verify-verdict");
  verdict.replaceChildren();
  if (res.status === 200 && res.data?.valid) {
    verdict.dataset.verdict = "accepted";
    verdict.append(el("span", { class: "ds-icon-label" }, [eloIcon("status.success", { size: "sm" }), t("pn.js.accepted")].filter(Boolean)), el("p", { text: t("pn.js.accepted_why") }));
    announce(tm("pn.js.accepted_ann"));
  } else if (res.status === 200) {
    verdict.dataset.verdict = "blocked";
    const code = res.data?.code || "REJECTED";
    verdict.append(
      el("span", { class: "ds-icon-label" }, [eloIcon("safety.blocked", { size: "sm" }), document.createTextNode(t("pn.js.blocked") + " — "), el("span", { class: "code", title: t("err.tech_summary"), text: code })].filter(Boolean)),
      el("p", { text: describeVerifyFailure(code) })
    );
    announce(tm("pn.js.blocked_ann"), { politeness: "assertive" });
  } else {
    showError({ code: res.data?.error?.code || "HTTP_ERROR", status: res.status });
  }
}

let goalRules = null; // versioned goal rules for the legacy marker; absent => nothing is marked (never guessed)
loadCatalogs().then((c) => { goalRules = c.goalRules; if (state.patient) renderPatientView(); }).catch(() => {});

function renderPatientView() {
  const pt = state.patient;
  if (!pt) return;
  $("patient-name").textContent = pt.alias;
  const originText = pt.origin ? enumLabel("origin", pt.origin) : "";
  $("patient-meta").textContent = t("pn.js.meta", { side: pt.side ? enumLabel("side", pt.side) : "—", origin: originText });
  const goalLegacy = pt.goal && goalRules && legacyFindings(goalRules, pt.goal.target).length > 0;
  $("patient-goal").textContent = pt.goal ? t("pn.js.goal", { text: pt.goal.goal_text }) + (goalLegacy ? ` · ${t("shared.legacy_badge")}` : "") : t("pn.js.no_goal");
  $("patient-goal").title = goalLegacy ? t("shared.legacy_hint") : "";
  $("patient-goal").toggleAttribute("data-legacy", !!goalLegacy);
  const p = pt.rx;
  $("patient-rx").textContent = p
    ? t("pn.js.rx", { sets: p.target_sets, reps: p.target_repetitions, per: p.sessions_per_week, mode: enumLabel("exec_mode", "report_only").toLowerCase() })
    : t("pn.js.no_rx");
  renderKpis(computeKpis(pt.facts, pt.assistance.length === 1 ? pt.assistance[0].chain : []));
  $("evolution-headline").textContent = headline(pt.assistance);
  renderAssistance(pt.assistance);
  renderApproved(pt.facts, pt.approvedIds);
  fillVerifySelect(pt.chain, pt.facts);
  renderTimeline(pt.timeline);
}

/* ---------- data loading ---------- */

async function openPatient(participantId) {
  clearError();
  const id = String(participantId || "").trim();
  if (!/^p_[A-Za-z0-9-]{8,64}$/.test(id)) {
    showError({ code: "INVALID_ID", status: 0 });
    return;
  }
  $("participant-id").value = id;
  ctxStore.switchTo({ principalId: state.session?.principal?.id ?? null, role: "therapist", participantId: id });
  const op = ctxStore.begin("open");
  try {
    const c = state.client;
    const [ent, goals, rx, facts, series, timeline] = await Promise.all([
      rawFetch("GET", `/api/v3/entities/${encodeURIComponent(id)}/versions`, undefined, op.signal),
      c.listGoals(id, { signal: op.signal }),
      c.getCurrentPrescription(id, { signal: op.signal }).catch((e) => { if (e && e.code === "ABORTED") throw e; return { data: null }; }),
      c.listFacts(id, {}, { signal: op.signal }),
      c.getEvolutionSeries(id, {}, { signal: op.signal }),
      c.getTimeline(id, { signal: op.signal }),
    ]);
    if (!op.isCurrent()) return; // the last requested patient wins; a late response never repaints
    if (ent.status !== 200) throw { code: ent.data?.error?.code || "HTTP_ERROR", status: ent.status };
    const latest = ent.data[ent.data.length - 1];
    const alias = latest?.payload?.alias || t("pn.js.participant");
    const factList = facts.data?.facts || [];
    const { series: assistance, approvedIds } = await assistanceSeries(series.data, factList);
    if (!op.isCurrent()) return;
    const chain = assistance.flatMap((group) => group.chain).filter((item) => approvedIds.has(item.factId));

    const goal = (goals.data || [])[goals.data.length - 1]?.payload;
    state.patient = { id, alias, side: latest?.payload?.side || "", origin: latest?.data_origin || "", goal: goal || null, rx: rx.data?.payload || null, timeline: timeline.data?.items || [], facts: factList, chain, assistance, approvedIds };
    renderPatientView();
    $("verify-output").hidden = true;
    $("paciente").hidden = false;
    setCaseNav(true);
    writeActivePid(id); // shared with the portal and Entre sessões
    syncPidLinks(document, id);
    showSection("sec-resumo"); // etapa seguinte do fluxo: o menu mostra só a seção escolhida
    rememberPatient(id, alias);
    renderRecents();
    announce(tm("pn.js.loaded", { alias }));
  } catch (error) {
    op.fail(error, showError);
  } finally {
    op.done();
  }
}

async function onSignin(event) {
  event.preventDefault();
  clearError();
  const authOp = ctxStore.begin("auth", { level: "principal" }); // PN-01: obsolete sign-in responses never install a session
  try {
    const res = await state.client.loginTherapist($("signin-username").value.trim(), $("signin-password").value);
    if (!authOp.isCurrent()) return;
    authOp.done();
    state.session = { token: res.data.token, principal: res.data.principal, expires_at: res.data.expires_at };
    ctxStore.switchTo({ principalId: res.data.principal.id, role: "therapist", participantId: null });
    saveSession(state.session);
    $("signin-password").value = "";
    afterSignin();
    showSection("sec-paciente");
  } catch (error) {
    authOp.fail(error, showError);
  } finally {
    authOp.done();
  }
}

function afterSignin() {
  setSignedIn(true);
  renderRecents();
  announce(tm("pn.js.signed_in"));
  // ?participant= (old) or ?pid= / the shared active patient: the same patient as in the portal and Entre sessões.
  const explicit = new URLSearchParams(window.location.search).get("participant");
  const shared = explicit ? "" : resolveActivePid(window.location.search);
  if (explicit) openPatient(explicit);
  else if (/^p_[A-Za-z0-9-]{8,64}$/.test(shared)) openPatient(shared);
}

// FIX-43: logout empties every patient-bound surface (not only hides it) and the participant identification.
function clearPatientSurfaces() {
  for (const id of ["patient-name", "patient-meta", "patient-goal", "patient-rx", "evolution-headline", "evolution-chart-desc", "verify-claim", "verify-verdict"]) {
    const n = $(id);
    if (n) n.textContent = "";
  }
  const goal = $("patient-goal");
  if (goal) { goal.removeAttribute("title"); goal.removeAttribute("data-legacy"); }
  for (const id of ["kpi-list", "approved-list", "evolution-chart", "session-list", "timeline-list", "transition-list", "verify-session", "recents-list"]) {
    const n = $(id);
    if (n) n.replaceChildren();
  }
  const out = $("verify-output");
  if (out) out.hidden = true;
  const recents = $("recents");
  if (recents) recents.hidden = true;
  const pid = $("participant-id");
  if (pid) pid.value = "";
  const pw = $("signin-password");
  if (pw) pw.value = "";
  clearError();
}

function signOut() {
  ctxStore.reset("logout"); // logout is a context boundary
  state.session = null;
  state.patient = null;
  writeSharedSession(null);
  clearPatientSurfaces();
  $("paciente").hidden = true;
  setSignedIn(false);
  announce(tm("pn.js.signed_out"));
}

function init() {
  initI18n();
  document.addEventListener("elo:lang", () => {
    renderRecents();
    renderPatientView();
    if (state.patient && !$("verify-output").hidden) $("verify-output").hidden = true;
  });
  initSectionNav({ nav: "#painel-nav", isLoggedIn: () => !!state.session?.token, signinId: "sec-entrar", workId: "sec-paciente", groups: PAINEL_GROUPS, translate: (k, p) => t(k, p), ariaKey: "tab.aria.painel", ariaFallback: "Abas do painel" });
  state.client = createV3Client({ getToken: () => state.session?.token || null });
  $("form-signin").addEventListener("submit", onSignin);
  $("form-open").addEventListener("submit", (e) => {
    e.preventDefault();
    openPatient($("participant-id").value);
  });
  $("btn-signout").addEventListener("click", signOut);
  syncPidLinks(document, resolveActivePid(window.location.search));
  $("btn-verify-true").addEventListener("click", () => runVerify("faithful"));
  $("btn-verify-false").addEventListener("click", () => runVerify("exaggerated"));
  const stored = readSession();
  if (stored?.token) {
    state.session = stored;
    afterSignin();
  } else {
    setSignedIn(false);
  }
}

init();
