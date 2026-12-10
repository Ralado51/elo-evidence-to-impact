// Patient Companion do participante (/api/agentic/v1).
const KEY = "elo_v3_participant_session";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let session = null;
try { session = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { session = null; }

async function api(method, path, body) {
  const r = await fetch(`/api/agentic/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${session.token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data?.error?.message || `Erro ${r.status}`), { status: r.status });
  return data;
}
const fmt = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const DID = { sim: "fez", parcial: "fez em parte", nao: "não fez" };

async function load() {
  const d = await api("GET", "/me/companion");
  const active = !!d.consent.active;
  $("consentState").textContent = active ? "autorizado" : "não autorizado";
  $("grant").hidden = active; $("revoke").hidden = !active; $("form").hidden = !active;
  $("consentCard").classList.toggle("compact", active);
  $("reminder").textContent = d.reminder.text;
  const tb = $("history");
  if (!d.checkins.length) { tb.innerHTML = '<tr><td class="muted">Nenhum ainda.</td></tr>'; return; }
  tb.innerHTML = d.checkins.map((c) => {
    const ci = c.data.checkin;
    const pain = ci.pain == null ? "dor não informada" : `dor ${ci.pain}/10`;
    return `<tr><td>${fmt(c.created_at)}</td><td>${DID[ci.did_activity]} · ${pain}</td><td class="muted">${esc(c.data.reply)}</td></tr>`;
  }).join("");
}

$("grant").onclick = async () => { await api("POST", "/me/consents", { purpose: "companion", action: "granted" }); load(); };
$("revoke").onclick = async () => { await api("POST", "/me/consents", { purpose: "companion", action: "revoked" }); load(); };
$("form").onsubmit = async (ev) => {
  ev.preventDefault();
  const did = document.querySelector('input[name="did"]:checked')?.value;
  if (!did) return;
  const body = {
    did_activity: did,
    pain: (() => { const v = document.querySelector('input[name="pain"]:checked')?.value ?? ""; return v === "" ? null : Number(v); })(),
    fatigue: document.querySelector('input[name="fatigue"]:checked')?.value || null,
    needed_help: $("help").checked,
    note: $("note").value.trim() || null,
  };
  $("send").disabled = true;
  try {
    const r = await api("POST", "/me/checkins", body);
    const card = $("replyCard");
    card.hidden = false;
    card.className = "card " + (r.urgency === "emergencia" || r.urgency === "alta" ? "danger" : r.escalated ? "warn" : "ok");
    $("replyTitle").textContent = r.paused ? "Pare a atividade" : "Registro feito";
    $("reply").textContent = r.reply;
    $("replyMeta").textContent = (r.escalated ? "Sua terapeuta foi avisada. " : "") +
      (r.reply_origin === "llm" ? "Texto redigido por IA e conferido por regras de segurança." : "Texto gerado por regras de segurança.");
    $("form").reset();
    card.scrollIntoView({ block: "start", behavior: "smooth" });
    await load();
  } catch (e) {
    alert(e.message);
  } finally {
    $("send").disabled = false;
  }
};

if (!session?.token) { $("nologin").hidden = false; }
else {
  $("app").hidden = false;
  load().catch((e) => { if (e.status === 401 || e.status === 403) { $("app").hidden = true; $("nologin").hidden = false; } });
}
