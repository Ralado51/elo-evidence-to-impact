/**
 * Elo v3 — painel da paciente e visão da clínica: lógica pura (sem DOM).
 *
 * Tudo aqui é determinístico e testado em web/tests/dashboard_model.test.mjs.
 * O texto é sempre descritivo: mostra o que foi registrado, nunca avalia ("melhorou", "piorou").
 */

export const PAUSE_THRESHOLD = 7;
export const NO_RECORD_CHIP_DAYS = 3;
export const MAX_CONCURRENT = 4;
export const DID_TEXT = Object.freeze({ sim: "fez", parcial: "fez em parte", nao: "não fez" });
export const AGENT_LABELS = Object.freeze({
  safety_sentinel: "Sentinela de segurança",
  patient_companion: "Encaminhamento do acompanhamento",
});
export const ALERT_STATE_TEXT = Object.freeze({ aberto: "aberto", revisado: "revisado", registrado: "registrado" });
export const OBJECT_HELP = "Comparação descritiva. Menos repetições com um objeto pode ser a graduação combinada com a terapeuta.";
export const OBJECT_EMPTY = "Ainda sem objeto informado. A paciente escolhe o objeto ao concluir a atividade em Minha rotina.";

const WEEKDAYS_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const WEEKDAYS_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const WEEKDAY_INITIAL = ["D", "S", "T", "Q", "Q", "S", "S"];

const dowOf = (iso) => {
  const [y, m, d] = String(iso).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const dec = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));

// ---------- datas ----------

/** "2026-12-12" → "12/12" */
export const dayMonth = (iso) => String(iso).slice(5).split("-").reverse().join("/");
export const weekdayLong = (iso) => WEEKDAYS_LONG[dowOf(iso)];
export const weekdayShort = (iso) => WEEKDAYS_SHORT[dowOf(iso)];
export const weekdayInitial = (iso) => WEEKDAY_INITIAL[dowOf(iso)];

// ---------- escalas ----------

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

/** Escala y única de 0 até um teto "redondo"; 3 a 5 linhas de grade (incluindo o zero). */
export function niceScale(maxValue, minTop = 4) {
  const top = Math.max(Number(maxValue) || 0, minTop);
  const step = STEPS.find((s) => top / s <= 4) ?? Math.ceil(top / 4);
  const max = Math.ceil(top / step) * step;
  const ticks = [];
  for (let v = 0; v <= max; v += step) ticks.push(v);
  return { max, step, ticks };
}

/** Posição vertical (SVG): 0 → base, max → topo. */
export function yFor(value, max, top, bottom) {
  const v = Math.min(Math.max(value, 0), max);
  return bottom - (v / max) * (bottom - top);
}

/** Rótulos do eixo x a cada `step` dias, contando a partir de hoje (o último dia sempre é rotulado). */
export function labelStep(colWidth) {
  if (colWidth * 2 >= 56) return 2;
  if (colWidth * 3 >= 56) return 3;
  return 4;
}
export function labelIndexes(n, step) {
  const out = [];
  for (let i = 0; i < n; i += 1) if ((n - 1 - i) % step === 0) out.push(i);
  return out;
}

/** Larguras (x, w) de cada coluna dentro de [left, right]. */
export function columns(n, left, right) {
  const w = (right - left) / n;
  return Array.from({ length: n }, (_, i) => ({ x: left + i * w, w, cx: left + (i + 0.5) * w }));
}

// ---------- dias ----------

/** Repetições simuladas (demonstração, sem câmera): nunca entram em totalReps, nas barras nem nos totais. */
export const simulatedReps = (day) => day?.practice?.simulated_reps || 0;
export const camSessionsText = (c) => `Sessões do modo completo: ${c.count}, ${plural(c.cycles_accepted, "ciclo aceito", "ciclos aceitos")}`;

export const totalReps = (day) => (day?.practice?.camera_reps || 0) + (day?.practice?.manual_reps || 0);

/** Barras empilhadas: câmera na base, anotado em cima. Dia sem registro de prática não tem barra. */
export function repsBars(days) {
  return days.map((d) => {
    const camera = d.practice?.camera_reps || 0;
    const manual = d.practice?.manual_reps || 0;
    return { date: d.date, camera, manual, total: camera + manual, drawn: camera + manual > 0, zeroMark: d.did_activity === "nao" && camera + manual === 0 && (d.checkin_ids || []).length > 0 };
  });
}

/**
 * Segmentos de uma barra (de baixo para cima), com vão de `gap` px entre eles.
 * `h(v)` converte repetições em altura (px). O último segmento (topo) é o que recebe o canto arredondado.
 */
export function barSegments(bar, base, h, gap = 2) {
  const parts = [];
  if (bar.camera > 0) parts.push({ kind: "camera", value: bar.camera });
  if (bar.manual > 0) parts.push({ kind: "manual", value: bar.manual });
  let y = base;
  return parts.map((p, i) => {
    const full = Math.max(h(p.value), 1);
    const g = i > 0 ? gap : 0;
    const height = Math.max(full - g, 1);
    y -= g + height;
    return { ...p, y, height, top: i === parts.length - 1 };
  });
}

/** Linha de desconforto: trechos de dias consecutivos com valor; dia sem check-in QUEBRA a linha. */
export function painRuns(days) {
  const runs = [];
  let cur = null;
  days.forEach((d, i) => {
    if (d.pain_max === null || d.pain_max === undefined) { cur = null; return; }
    if (!cur) { cur = []; runs.push(cur); }
    cur.push({ i, date: d.date, value: d.pain_max });
  });
  return runs;
}

export const alertAgentLabel = (a) => AGENT_LABELS[a?.agent] || AGENT_LABELS.patient_companion;
export const alertStateText = (a) => ALERT_STATE_TEXT[a?.state] || String(a?.state || "");

export const objectsText = (day) => {
  const o = day?.practice?.objects || [];
  return o.length ? `${o.length === 1 ? "objeto" : "objetos"} ${o.join(", ")}` : "";
};

/** Frases curtas e descritivas de um dia (base do aria-label, do tooltip e da tabela). */
export function dayParts(day) {
  const parts = [];
  const p = day.practice || {};
  const total = totalReps(day);
  // Fontes separadas e rotuladas: a câmera de "Minha rotina", o que a paciente anotou, a simulação e as sessões do modo completo.
  if ((p.records || 0) > 0) {
    if (total === 0) parts.push("0 repetições");
    if (p.camera_reps) parts.push(`Câmera (Minha rotina): ${plural(p.camera_reps, "repetição", "repetições")}`);
    if (p.manual_reps) parts.push(`Anotadas por você: ${plural(p.manual_reps, "repetição", "repetições")}`);
  }
  if (simulatedReps(day) > 0) parts.push(`Simuladas (sem câmera, fora dos totais): ${plural(simulatedReps(day), "repetição", "repetições")}`);
  if (day.camera_sessions?.count) parts.push(camSessionsText(day.camera_sessions));
  if (day.did_activity) parts.push(DID_TEXT[day.did_activity]);
  if (day.pain_max !== null && day.pain_max !== undefined) parts.push(`desconforto ${day.pain_max}`);
  const obj = objectsText(day);
  if (obj) parts.push(obj);
  if (day.watch_active_seconds !== null && day.watch_active_seconds !== undefined) parts.push(`relógio: ${dec(Math.round(day.watch_active_seconds / 6) / 10)} min de movimento do punho`);
  if (day.alerts?.length) parts.push(plural(day.alerts.length, "alerta", "alertas"));
  return parts;
}

export function dayAria(day) {
  const head = `${dayMonth(day.date)}, ${weekdayLong(day.date)}`;
  const parts = dayParts(day);
  return `${head}: ${parts.length ? parts.join(", ") : "sem registro"}`;
}

export function dayTitle(day) {
  return `${dayMonth(day.date)}, ${weekdayLong(day.date)}`;
}

// ---------- números do topo ----------

/** "03/12 a 09/12" */
export const windowText = (inicio, fim) => `${dayMonth(inicio)} a ${dayMonth(fim)}`;

/** Janela dos números do topo: sempre os 7 dias terminando hoje (a mesma "semana atual" do Progress e da aderência). */
export function tilesWindow(data) {
  const w = data?.window_7d || data?.adherence?.atual;
  return w?.inicio && w?.fim ? { inicio: w.inicio, fim: w.fim } : null;
}
export function tilesWindowTitle(data) {
  const w = tilesWindow(data);
  return w ? `Últimos 7 dias (${windowText(w.inicio, w.fim)})` : "Últimos 7 dias";
}
/** Janela dos gráficos: todos os dias do painel. */
export function chartsWindowTitle(data) {
  const days = data?.days || [];
  const a = data?.period?.inicio || days[0]?.date;
  const b = data?.period?.fim || days[days.length - 1]?.date;
  return a && b ? `Últimos ${days.length} dias (${windowText(a, b)})` : `Últimos ${days.length} dias`;
}

/** Meta por sessão (séries × repetições da prescrição atual); só serve de referência num dia praticado. */
export const repsPerSession = (data) => data?.prescribed?.reps_per_session ?? data?.prescribed?.reps_per_day ?? null;
export const repsReferenceText = (data) => (repsPerSession(data) ? `meta por sessão: ${repsPerSession(data)}` : "");

export function statTiles(data) {
  const planned = data?.adherence?.atual?.days_planned;
  const days = data?.totals_7d?.days_practiced ?? 0;
  const pain = data?.totals_7d?.pain_max;
  return [
    { key: "days", label: planned ? `Dias com prática · combinado: ${plural(planned, "sessão", "sessões")} por semana` : "Dias com prática", value: plural(days, "dia", "dias") },
    { key: "reps", label: "Repetições", value: String(data?.totals_7d?.reps ?? 0) },
    { key: "pain", label: "Desconforto mais alto", value: pain === null || pain === undefined ? "—" : `${pain} de 10` },
  ];
}

// ---------- por objeto ----------

export function objectRowText(o) {
  const cam = o.camera_records ? `${o.camera_records} pela câmera` : "nenhum pela câmera";
  return `média ${dec(o.reps_mean)} · ${plural(o.records, "registro", "registros")} em ${plural(o.days, "dia", "dias")} · ${cam}`;
}
export function objectBars(byObject) {
  const max = Math.max(1, ...(byObject || []).map((o) => o.reps_mean));
  return (byObject || []).map((o) => ({ ...o, pct: Math.round((o.reps_mean / max) * 1000) / 10, text: objectRowText(o) }));
}

// ---------- ponto de atenção ----------

/**
 * O que pede atenção, em texto simples: encaminhamentos ABERTOS e achados do sentinela (já sem duplicar o par achado + encaminhamento).
 * Encaminhamento já revisado é histórico, não atenção. Abertos primeiro, depois o mais recente.
 */
export function attentionItems(data, limit = 4) {
  const seen = new Set();
  const out = [];
  for (const d of [...(data?.days || [])].reverse()) {
    for (const a of d.alerts || []) {
      if (seen.has(a.id)) continue;
      const open = a.state === "aberto";
      if (!open && a.kind !== "finding") continue;
      seen.add(a.id);
      out.push({ id: a.id, text: String(a.text || "").trim(), open, kind: a.kind, state: open ? "aberto" : "registrado", stateText: open ? "Encaminhamento aberto" : "Registrado pelo sentinela", date: d.date });
    }
  }
  out.sort((x, y) => (Number(y.open) - Number(x.open)) || (x.date < y.date ? 1 : x.date > y.date ? -1 : 0));
  return out.slice(0, limit);
}

// ---------- relógio ----------

export const watchMinutes = (day) => (day.watch_active_seconds === null || day.watch_active_seconds === undefined ? null : Math.round(day.watch_active_seconds / 6) / 10);
export const hasWatch = (days) => (days || []).some((d) => d.watch_active_seconds !== null && d.watch_active_seconds !== undefined);

// ---------- tabela ----------

export function tableRows(days) {
  return days.map((d) => ({
    date: `${dayMonth(d.date)} (${weekdayShort(d.date)})`,
    camera: d.practice?.records ? String(d.practice.camera_reps) : "—",
    manual: d.practice?.records ? String(d.practice.manual_reps) : "—",
    simulated: simulatedReps(d) > 0 ? String(simulatedReps(d)) : "—",
    sessions: d.camera_sessions?.count ? camSessionsText(d.camera_sessions).replace("Sessões do modo completo: ", "") : "—",
    did: d.did_activity ? DID_TEXT[d.did_activity] : "sem registro",
    pain: d.pain_max === null || d.pain_max === undefined ? "—" : `${d.pain_max} de 10`,
    object: (d.practice?.objects || []).join(", ") || "—",
    alert: d.alerts?.length ? d.alerts.map((a) => `${alertAgentLabel(a)} (${alertStateText(a)})`).join("; ") : "—",
  }));
}

// ---------- visão da clínica ----------

/** Dias corridos desde o último dia com registro; null quando não há nenhum na janela. */
export function daysSinceRecord(days) {
  for (let i = days.length - 1; i >= 0; i -= 1) if (days[i].has_data) return days.length - 1 - i;
  return null;
}

export function lastRecordText(days) {
  const n = daysSinceRecord(days);
  if (n === null) return "sem registro";
  return n === 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`;
}

export const hasOpenAlert = (days) => days.some((d) => (d.alerts || []).some((a) => a.state === "aberto"));

export function adherenceText(data) {
  const planned = data?.adherence?.atual?.days_planned;
  const n = data?.totals_7d?.days_practiced ?? 0;
  return `${plural(n, "dia", "dias")} com prática (7 dias)${planned ? ` · combinado ${planned}` : ""}`;
}

/** Chips de status (sempre com texto; o ícone é escolhido pela view). */
export function clinicChips(days) {
  const chips = [];
  if (hasOpenAlert(days)) chips.push({ key: "alert", text: "Alerta aberto" });
  const n = daysSinceRecord(days);
  if (n === null) chips.push({ key: "norecord", text: `Sem registro em ${days.length} dias` });
  else if (n >= NO_RECORD_CHIP_DAYS) chips.push({ key: "norecord", text: `Sem registro há ${n} dias` });
  return chips;
}

export function clinicRow(participant, data) {
  const alias = participant.label || participant.alias || participant.participant_id;
  if (!data) return { id: participant.participant_id, alias, unavailable: true, alert: false, since: -1 };
  const days = data.days || [];
  const since = daysSinceRecord(days);
  return {
    id: participant.participant_id, alias, unavailable: false, hasData: since !== null,
    alert: hasOpenAlert(days), since: since === null ? Infinity : since,
    bars: days.map((d) => totalReps(d)),
    adherence: adherenceText(data), last: lastRecordText(days), chips: clinicChips(days),
    summary: `${alias}: ${adherenceText(data)}; último registro ${lastRecordText(days)}${hasOpenAlert(days) ? "; alerta aberto" : ""}.`,
  };
}

/** Alerta aberto primeiro, depois mais dias sem registro, depois apelido. Indisponíveis vão ao fim. */
export function sortClinic(rows) {
  return [...rows].sort((a, b) =>
    (a.unavailable - b.unavailable) ||
    (Number(b.alert) - Number(a.alert)) ||
    (b.since - a.since) ||
    a.alias.localeCompare(b.alias, "pt-BR"));
}

/** Executa `worker` sobre `items` com no máximo `limit` chamadas simultâneas; cada falha vira `null` naquela posição. */
export async function mapLimited(items, limit, worker) {
  const out = new Array(items.length).fill(null);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const i = next++;
      try { out[i] = await worker(items[i], i); } catch { out[i] = null; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return out;
}
