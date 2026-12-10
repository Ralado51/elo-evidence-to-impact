// Página do participante para autorizar e parear o Galaxy Watch (camada agentic, /api/agentic/v1).
const KEY = "elo_v3_participant_session";
const $ = (id) => document.getElementById(id);
let session = null;
try { session = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { session = null; }

async function api(method, path, body) {
  const r = await fetch(`/api/agentic/v1${path}`, {
    method,
    headers: { "Authorization": `Bearer ${session.token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data?.error?.message || `Erro ${r.status}`), { status: r.status });
  return data;
}

const fmtTime = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const participantId = () => session?.principal?.id || session?.participant_id || session?.id;

async function refreshConsent() {
  const { purposes } = await api("GET", "/me/consents");
  const w = purposes.find((p) => p.purpose === "wearable");
  $("purpose").textContent = w.description;
  $("consentState").textContent = w.active ? "autorizado" : "não autorizado";
  $("grant").hidden = !!w.active;
  $("revoke").hidden = !w.active;
  $("pairCard").hidden = !w.active;
  $("consentCard").classList.toggle("compact", !!w.active);
  if (w.active) await refreshDevices();
}

async function refreshDevices() {
  const { devices } = await api("GET", "/me/wearable/devices");
  const tb = $("devices");
  tb.replaceChildren();
  const active = devices.filter((d) => !d.revoked_at);
  if (!active.length) { tb.innerHTML = '<tr><td class="muted">Nenhum</td></tr>'; return; }
  for (const d of active) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${d.device_model.replace(/[<>&]/g, "")}</td><td class="muted">desde ${fmtTime(d.paired_at)}</td><td></td>`;
    const b = document.createElement("button");
    b.className = "secondary"; b.textContent = "Desconectar";
    b.onclick = async () => { await api("POST", `/me/wearable/devices/${encodeURIComponent(d.device_id)}/revoke`); refreshDevices(); };
    tr.lastChild.append(b);
    tb.append(tr);
  }
}

async function refreshLive() {
  const pid = participantId();
  if (!pid) return;
  try {
    const { windows, limitations } = await api("GET", `/participants/${encodeURIComponent(pid)}/wearable/live?seconds=90`);
    $("limits").textContent = limitations[0] || "";
    const tb = $("live");
    if (!windows.length) { tb.innerHTML = '<tr><td colspan="4" class="muted">Sem dados ainda.</td></tr>'; return; }
    tb.replaceChildren(...windows.slice(-12).reverse().map((w) => {
      const tr = document.createElement("tr");
      const motion = w.accel.rms_dyn == null ? "sem dado" : `${w.accel.rms_dyn.toFixed(2)} m/s² · ${w.accel.peaks} picos de aceleração`;
      const hr = w.hr.mean == null ? "sem dado" : `${Math.round(w.hr.mean)} bpm`;
      const q = w.quality_flags.length ? w.quality_flags.join(", ") : "ok";
      tr.innerHTML = `<td data-l="Horário">${fmtTime(w.window_start)}</td><td data-l="Punho">${motion}</td><td data-l="FC">${hr}</td><td data-l="Qualidade"><span class="tag">${q}</span></td>`;
      return tr;
    }));
  } catch { /* leitura ao vivo é melhor-esforço */ }
}

$("grant").onclick = async () => { await api("POST", "/me/consents", { purpose: "wearable", action: "granted" }); refreshConsent(); };
$("revoke").onclick = async () => {
  if (!confirm("Revogar a autorização desconecta o relógio e interrompe novas coletas. Continuar?")) return;
  await api("POST", "/me/consents", { purpose: "wearable", action: "revoked" });
  $("code").textContent = "— — —"; $("codeExp").textContent = "";
  refreshConsent();
};
$("newCode").onclick = async () => {
  try {
    const { code, expires_at } = await api("POST", "/me/wearable/pairing-code");
    $("code").textContent = `${code.slice(0, 3)} ${code.slice(3)}`;
    $("codeExp").textContent = `Válido até ${fmtTime(expires_at)}, uma única vez.`;
  } catch (e) { $("codeExp").textContent = e.message; }
};

if (!session?.token) {
  $("nologin").hidden = false;
} else {
  $("app").hidden = false;
  refreshConsent().catch((e) => {
    if (e.status === 401) { $("app").hidden = true; $("nologin").hidden = false; }
  });
  refreshLive();
  setInterval(refreshLive, 3000);
  setInterval(() => { if (!$("pairCard").hidden) refreshDevices().catch(() => {}); }, 10000);
}
