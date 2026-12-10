/**
 * Elo v3 — "Minha rotina": pure, DOM-free logic for the patient's day-to-day flow.
 *
 * Everything here is deterministic and unit-tested (web/tests/rotina.test.mjs).
 * Copy is plain pt-BR and strictly descriptive: it never says that someone improved,
 * worsened, or "did not do" something (see checkinNote).
 */

export const TZ = "America/Sao_Paulo";
export const COUNTER_RESULT_KEY = "elo_counter_result";
export const COUNTER_MAX_AGE_MS = 2 * 60 * 60 * 1000;
export const COMMENT_MAX = 280;
export const NOTE_MAX = 280;
export const DEFAULT_MAX_QUANTITY = 99;
export const DISCOMFORT_STOP_THRESHOLD = 7;
export const STORE_PREFIX = "elo:rotina:v1:";
export const KEEP_DAYS = 14;
export const OBJECT_OTHER_MAX = 40;
export const LAST_OBJECT_PREFIX = "elo:rotina:objeto:v1:";
export const OBJECT_CHOICES = Object.freeze([
  { value: "bola", label: "Bola" },
  { value: "colher", label: "Colher" },
  { value: "copo", label: "Copo" },
  { value: "outro", label: "Outro" },
]);

export const DISCOMFORT_ANCHORS = Object.freeze({ 0: "sem dor", 5: "moderada", 10: "a pior" });
export const SOURCE_LABELS = Object.freeze({
  camera: "contadas pela câmera, no seu aparelho",
  manual: "informadas por você",
  simulation: "dados simulados, sem câmera",
});
/** Origin of the numbers: "camera" (real camera), "simulation" (demonstration counter, no camera), "manual". */
export const ORIGINS = Object.freeze(["camera", "simulation", "manual"]);
export const normalizeOrigin = (source) => (source === "camera" || source === "simulation" ? source : "manual");

/**
 * User-facing origin text, same wording on the "concluir" screen, the "pronto" screen and the day history.
 * camera → "Contado pela câmera"; camera edited by hand → "Contagem revisada por você";
 * simulation → "Dados simulados (sem câmera): N repetições"; manual → "Informado por você".
 */
export function originText(source, { edited = false, reps = 0 } = {}) {
  const origin = normalizeOrigin(source);
  if (origin === "camera") return edited ? "Contagem revisada por você" : "Contado pela câmera";
  if (origin === "simulation") {
    const n = Math.max(toInt(reps), 0);
    return `Dados simulados (sem câmera): ${n} ${n === 1 ? "repetição" : "repetições"}`;
  }
  return "Informado por você";
}
export const STOP_MESSAGE = "Pare a atividade agora e descanse. Sua terapeuta será avisada.";

const toInt = (v) => {
  const n = Math.round(Number(v));
  if (Number.isNaN(n)) return 0;
  return Math.max(Math.min(n, Number.MAX_SAFE_INTEGER), -Number.MAX_SAFE_INTEGER);
};
const posInt = (v) => {
  const n = toInt(v);
  return n > 0 ? n : null;
};

// ---------- prescription → activities ----------

/** Projected prescription (projectPrescriptionForDisplay) → list of activities. Empty when there is no plan. */
export function activitiesFromPrescription(projected) {
  if (!projected || typeof projected !== "object") return [];
  const exerciseId = String(projected.exerciseId || "").trim();
  const prescriptionId = String(projected.prescriptionId || "").trim();
  if (!exerciseId && !prescriptionId) return [];
  const perWeek = posInt(projected.sessionsPerWeek);
  return [
    {
      id: exerciseId || "atividade",
      name: String(projected.exerciseName || exerciseId || "Atividade").trim() || "Atividade",
      sets: posInt(projected.targetSets),
      reps: posInt(projected.targetRepetitions),
      frequency: perWeek ? (perWeek === 1 ? "1 vez por semana" : `${perWeek} vezes por semana`) : "",
      movement: String(projected.movementLabel || ""),
      instructions: String(projected.instructionsPtBr || ""),
    },
  ];
}

/** "2 séries × 10 repetições" (never empty). */
export function paramsText(activity) {
  const sets = posInt(activity?.sets);
  const reps = posInt(activity?.reps);
  const s = (n) => `${n} ${n === 1 ? "série" : "séries"}`;
  const r = (n) => `${n} ${n === 1 ? "repetição" : "repetições"}`;
  if (sets && reps) return `${s(sets)} × ${r(reps)}`;
  if (reps) return r(reps);
  if (sets) return s(sets);
  return "Quantidades não informadas";
}

/** Numbered demonstration steps (descriptive, no clinical claims). */
export function demoSteps(activity) {
  const handMovement = /m[ãa]o|hand/i.test(`${activity?.movement || ""} ${activity?.name || ""}`);
  const table = /mesa/i.test(activity?.name || "");
  const steps = [table ? "Sente-se diante de uma mesa com alguns objetos leves do dia a dia." : "Sente-se de forma confortável e apoie o braço."];
  if (table) {
    steps.push("Com a mão combinada com sua terapeuta, abra a mão, pegue um objeto e solte-o no lugar escolhido.");
    steps.push("Cada pegar e soltar é uma repetição. A câmera conta o abrir e fechar da mão.");
  } else if (handMovement) {
    steps.push("Abra a mão devagar, esticando os dedos até onde for confortável.");
    steps.push("Feche a mão devagar, como se segurasse um objeto leve.");
  } else {
    steps.push("Faça o movimento combinado devagar, no seu ritmo.");
  }
  const sets = posInt(activity?.sets);
  const reps = posInt(activity?.reps);
  steps.push(
    sets && reps
      ? `Repita ${reps} vezes para completar uma série. Faça ${sets} ${sets === 1 ? "série" : "séries"}, descansando entre elas.`
      : "Repita no seu ritmo, descansando quando precisar."
  );
  steps.push("Se sentir dor ou desconforto forte, pare e descanse.");
  return steps;
}

// ---------- quantities ----------

/** Integer in [0, 2×prescribed]; without a prescribed value the range is [0, 99]. */
export function clampQuantity(value, prescribed) {
  const p = posInt(prescribed);
  const max = p ? p * 2 : DEFAULT_MAX_QUANTITY;
  const n = toInt(value);
  return Math.min(Math.max(n, 0), max);
}

export function maxQuantity(prescribed) {
  const p = posInt(prescribed);
  return p ? p * 2 : DEFAULT_MAX_QUANTITY;
}

/** "sim" | "parcial" | "nao", comparing total repetitions (sets × reps) with the prescription. */
export function didActivity(doneSets, doneReps, prescribedSets, prescribedReps) {
  const done = Math.max(toInt(doneSets), 0) * Math.max(toInt(doneReps), 0);
  if (done <= 0) return "nao";
  const ps = posInt(prescribedSets);
  const pr = posInt(prescribedReps);
  if (!ps && !pr) return "sim";
  return done >= (ps || 1) * (pr || 1) ? "sim" : "parcial";
}

/** Contract value for the report-only execution field. */
export function executionFor(did) {
  return did === "sim" ? "complete" : did === "parcial" ? "partial" : "none";
}

// ---------- dates (America/Sao_Paulo civil days) ----------

/** "YYYY-MM-DD" of an ISO instant (or of an already civil date) in the given time zone; "" when invalid. */
export function localDateKey(input, tz = TZ) {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
  const d = input instanceof Date ? input : new Date(input);
  if (!Number.isFinite(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Civil-date arithmetic ("2026-12-09", -1 → "2026-12-08"). */
export function addDays(dateKey, delta) {
  const [y, m, d] = String(dateKey).split("-").map(Number);
  const ms = Date.UTC(y, m - 1, d) + delta * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** "quarta-feira, 9 de dezembro" */
export function formatTodayPt(todayIso, tz = TZ) {
  const key = localDateKey(todayIso, tz);
  if (!key) return "";
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Short weekday of a civil date ("qua."). */
export function weekdayShortPt(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function greetingFor(nowIso, tz = TZ) {
  const d = new Date(nowIso);
  if (!Number.isFinite(d.getTime())) return "Olá";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(d));
  return hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
}

// ---------- completions (today's records) ----------

const DID = new Set(["sim", "parcial", "nao"]);

/**
 * Local completion record. "No record" and "record with 0 repetitions" are different things:
 * only the latter exists in the list (did === "nao", reps/sets === 0).
 */
export function buildCompletion({ id, activityId, at, sets, reps, discomfort = null, source = "manual", edited = false, did, object = null, objectOther = null, tz = TZ }) {
  const obj = normalizeObject(object, objectOther);
  const origin = normalizeOrigin(source);
  return {
    id: String(id),
    activityId: String(activityId),
    date: localDateKey(at, tz),
    at: String(at),
    did,
    sets: toInt(sets),
    reps: toInt(reps),
    discomfort: discomfort === null || discomfort === undefined ? null : Math.min(Math.max(toInt(discomfort), 0), 10),
    source: origin,
    edited: origin === "camera" && edited === true,
    object: obj.object,
    objectOther: obj.objectOther,
  };
}

/** Optional object chosen at the end of the activity. Unknown values → null; "outro" keeps a trimmed free text (≤ 40). */
export function normalizeObject(object, objectOther = null) {
  const value = OBJECT_CHOICES.some((c) => c.value === object) ? object : null;
  if (!value) return { object: null, objectOther: null };
  if (value !== "outro") return { object: value, objectOther: null };
  const text = String(objectOther ?? "").replace(/\s+/g, " ").trim().slice(0, OBJECT_OTHER_MAX).trim();
  return { object: "outro", objectOther: text || null };
}

/** "Colher" / "Pente" (for "outro" with text) / "Outro"; "" without object. */
export function objectLabel(object, objectOther = null) {
  const o = normalizeObject(object, objectOther);
  if (!o.object) return "";
  if (o.object === "outro") return o.objectOther || "Outro";
  return OBJECT_CHOICES.find((c) => c.value === o.object).label;
}

/**
 * `practice` field of the agentic check-in. Null when the numbers cannot satisfy the API limits
 * (sets 0..20, reps 0..500): the check-in is still sent, just without the practice block.
 */
export function buildPractice({ activityId, activityName, sets, reps, source = "manual", edited = false, object = null, objectOther = null }) {
  const s = Math.max(toInt(sets), 0);
  const r = Math.max(toInt(reps), 0);
  const id = String(activityId || "").trim().slice(0, 80);
  const name = String(activityName || "").trim().slice(0, 120);
  if (!id || !name || s > 20 || r > 500) return null;
  const o = normalizeObject(object, objectOther);
  const origin = normalizeOrigin(source);
  const practice = { activity_id: id, activity_name: name, sets: s, reps: r, source: origin, object: o.object, object_other: o.objectOther };
  if (origin === "camera" && edited === true) practice.edited = true;
  return practice;
}

// ---------- last object used per activity (sibling key, defensive parse) ----------

export function lastObjectStoreKey(participantId) {
  return `${LAST_OBJECT_PREFIX}${participantId}`;
}

/** { [activityId]: { object, objectOther } }; anything malformed is dropped. */
export function parseLastObjects(raw) {
  try {
    const map = JSON.parse(raw || "{}");
    if (!map || typeof map !== "object" || Array.isArray(map)) return {};
    const out = {};
    for (const [k, v] of Object.entries(map)) {
      const n = normalizeObject(v?.object, v?.objectOther);
      if (n.object) out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

export function lastObjectFor(map, activityId) {
  const hit = map && typeof map === "object" ? map[activityId] : null;
  return hit ? normalizeObject(hit.object, hit.objectOther) : { object: null, objectOther: null };
}

/** Immutable update; a null object leaves the previous preference untouched. */
export function rememberObject(map, activityId, object, objectOther = null) {
  const n = normalizeObject(object, objectOther);
  if (!n.object) return { ...(map || {}) };
  return { ...(map || {}), [activityId]: n };
}

function validCompletion(c) {
  return (
    c && typeof c === "object" && typeof c.id === "string" && typeof c.activityId === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(c.date || "") && DID.has(c.did) && Number.isInteger(c.sets) && Number.isInteger(c.reps)
  );
}

/** Parse the stored JSON; anything invalid is dropped (never throws). */
export function parseCompletions(raw) {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list.filter(validCompletion) : [];
  } catch {
    return [];
  }
}

/** Idempotent add: a record with the same id replaces itself instead of duplicating. */
export function addCompletion(list, record) {
  const rest = (Array.isArray(list) ? list : []).filter((c) => c.id !== record.id);
  return [...rest, record];
}

/** Keep only the last KEEP_DAYS civil days. */
export function pruneCompletions(list, todayIso, tz = TZ) {
  const today = localDateKey(todayIso, tz);
  if (!today) return Array.isArray(list) ? list : [];
  const oldest = addDays(today, -(KEEP_DAYS - 1));
  return (Array.isArray(list) ? list : []).filter((c) => c.date >= oldest && c.date <= today);
}

export function completionsStoreKey(participantId) {
  return `${STORE_PREFIX}${participantId}`;
}

export function recordsForToday(activityId, completions, todayIso, tz = TZ) {
  const today = localDateKey(todayIso, tz);
  return (Array.isArray(completions) ? completions : []).filter((c) => c.activityId === activityId && c.date === today);
}

/** "a_fazer" | "feita" | "parcial". A record with 0 repetitions is not "done"; see hasZeroRecordToday. */
export function statusForToday(activityId, completions, todayIso, tz = TZ) {
  const recs = recordsForToday(activityId, completions, todayIso, tz);
  if (recs.some((c) => c.did === "sim")) return "feita";
  if (recs.some((c) => c.did === "parcial")) return "parcial";
  return "a_fazer";
}

/** True when today has a record for the activity and every record says 0 repetitions ("zero repetições", not "zero dados"). */
export function hasZeroRecordToday(activityId, completions, todayIso, tz = TZ) {
  const recs = recordsForToday(activityId, completions, todayIso, tz);
  return recs.length > 0 && recs.every((c) => c.did === "nao");
}

export const STATUS_TEXT = Object.freeze({ a_fazer: "A fazer", feita: "Feita hoje", parcial: "Feita em parte" });

/** Last three civil days (oldest first, today last) and how many of them have any record. */
export function lastThreeDays(completions, todayIso, tz = TZ) {
  const today = localDateKey(todayIso, tz);
  if (!today) return { withRecord: 0, total: 3, days: [] };
  const have = new Set((Array.isArray(completions) ? completions : []).map((c) => c.date));
  const days = [-2, -1, 0].map((delta) => {
    const date = addDays(today, delta);
    return { date, hasRecord: have.has(date), isToday: delta === 0 };
  });
  return { withRecord: days.filter((d) => d.hasRecord).length, total: 3, days };
}

// ---------- agentic check-in ----------

const clip = (text, max) => (text.length > max ? `${text.slice(0, Math.max(max - 3, 0)).trimEnd()}...` : text);

/**
 * Short, descriptive pt-BR note (≤ 280 chars) for the agentic check-in.
 * Never evaluates ("melhorou", "piorou"), never diagnoses; a zero report is worded "relatou não ter feito".
 */
export function checkinNote({ activityName, sets, reps, prescribedSets, prescribedReps, discomfort = null, comment = "", source = "manual", edited = false, object = null, objectOther = null }) {
  const name = clip(String(activityName || "atividade").replace(/\s+/g, " ").trim() || "atividade", 40);
  const ds = Math.max(toInt(sets), 0);
  const dr = Math.max(toInt(reps), 0);
  const ps = posInt(prescribedSets);
  const pr = posInt(prescribedReps);
  const combined = ps && pr ? ` Combinado: ${ps} × ${pr}.` : pr ? ` Combinado: ${pr} repetições.` : "";
  const parts = [];
  if (ds * dr <= 0) {
    parts.push(`Relatou não ter feito a atividade ${name} hoje.${combined}`);
  } else {
    parts.push(`Atividade ${name}: ${ds} ${ds === 1 ? "série" : "séries"} de ${dr} ${dr === 1 ? "repetição" : "repetições"}.${combined}`);
    const origin = normalizeOrigin(source);
    parts.push(
      origin === "camera"
        ? (edited ? "Repetições contadas pela câmera e revisadas pela própria pessoa." : "Repetições contadas pela câmera, no aparelho.")
        : origin === "simulation"
          ? "Dados simulados, sem câmera."
          : "Quantidades informadas pela própria pessoa."
    );
  }
  const objText = objectLabel(object, objectOther);
  if (objText) parts.push(`Objeto: ${objText}.`);
  parts.push(discomfort === null || discomfort === undefined ? "Desconforto não informado." : `Desconforto ${toInt(discomfort)} de 10.`);
  let note = parts.join(" ");
  const text = String(comment || "").replace(/\s+/g, " ").trim();
  if (text) {
    const prefix = " Comentário: ";
    const room = NOTE_MAX - note.length - prefix.length;
    if (room >= 8) note += prefix + clip(text, room);
  }
  return clip(note, NOTE_MAX);
}

export function checkinPain(discomfort) {
  if (discomfort === null || discomfort === undefined || discomfort === "") return null;
  const n = Number(discomfort);
  return Number.isInteger(n) && n >= 0 && n <= 10 ? n : null;
}

export function needsStopNotice(discomfort) {
  return checkinPain(discomfort) !== null && discomfort >= DISCOMFORT_STOP_THRESHOLD;
}

/** True when a camera count was changed by hand (sets/reps differ from what the hand-off produced). Never for other origins. */
export function isCameraEdited(source, initial, sets, reps) {
  return source === "camera" && !!initial && (toInt(sets) !== toInt(initial.sets) || toInt(reps) !== toInt(initial.reps));
}

// ---------- camera hand-off (sessionStorage key elo_counter_result) ----------

/** Parse + validate the contador hand-off. Invalid, malformed, future or older than 2 h → null. */
export function readCounterResult(raw, nowMs = Date.now()) {
  if (typeof raw !== "string" || !raw) return null;
  let obj;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  // `source` is explicit: "camera" | "simulation". The old generic "contador" marker does not say where the
  // numbers came from, so it is rejected instead of being guessed (a simulation must never become "camera").
  if (!obj || typeof obj !== "object" || (obj.source !== "camera" && obj.source !== "simulation")) return null;
  if (!Number.isInteger(obj.reps) || obj.reps < 0 || obj.reps > 999) return null;
  const at = typeof obj.at === "string" ? Date.parse(obj.at) : NaN;
  if (!Number.isFinite(at)) return null;
  const age = nowMs - at;
  if (age > COUNTER_MAX_AGE_MS || age < -5 * 60 * 1000) return null;
  return { reps: obj.reps, at: obj.at, source: obj.source };
}

/** Read once: the key is always removed (even when invalid), and the valid result (or null) is returned. */
export function consumeCounterResult(storage, nowMs = Date.now()) {
  let raw = null;
  try {
    raw = storage?.getItem(COUNTER_RESULT_KEY) ?? null;
  } catch {
    return null;
  }
  try {
    storage?.removeItem(COUNTER_RESULT_KEY);
  } catch {
    // ignore
  }
  return readCounterResult(raw, nowMs);
}

// ---------- ids ----------

/** Id of one "Concluir" intention: stable while the sheet is open, so a resubmit is the same record. */
export function newIntentId(activityId, nowMs = Date.now(), rand = Math.random()) {
  const safe = String(activityId).replace(/[^A-Za-z0-9-]/g, "").slice(0, 24) || "a";
  return `r_${safe}-${nowMs.toString(36)}-${Math.floor(rand * 0xffffff).toString(36)}`;
}

/** Quantities start from the prescription, or from the camera count (one run = one series). */
export function initialQuantities(activity, counterReps = null, counterSource = "camera") {
  if (Number.isInteger(counterReps) && counterReps >= 0) {
    return { sets: clampQuantity(1, activity?.sets), reps: clampQuantity(counterReps, activity?.reps), source: counterSource === "simulation" ? "simulation" : "camera" };
  }
  return { sets: clampQuantity(activity?.sets ?? 1, activity?.sets), reps: clampQuantity(activity?.reps ?? 1, activity?.reps), source: "manual" };
}

// ---------- "Meu plano" (descriptive only; no clinical claims) ----------

/** "2026-12-01" → "01/12/2026" without any timezone shift (pure string handling). Invalid input is returned as stored. */
export function formatDatePt(iso) {
  const raw = String(iso ?? "").trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(raw);
  if (!m) return raw;
  const [, y, mo, d] = m;
  const dt = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (dt.getUTCFullYear() !== Number(y) || dt.getUTCMonth() !== Number(mo) - 1 || dt.getUTCDate() !== Number(d)) return raw;
  return `${d}/${mo}/${y}`;
}

const perWeekText = (n) => { const v = posInt(n); return v ? (v === 1 ? "1 vez por semana" : `${v} vezes por semana`) : ""; };

/** "Organizar a mesa · lado direito · 3 vezes por semana · desde 01/12" (parts omitted when missing). */
export function planSummaryLine(projected) {
  if (!projected || typeof projected !== "object") return "";
  const parts = [];
  const name = String(projected.exerciseName || "").trim();
  if (name) parts.push(name);
  const side = String(projected.sideLabel || "").trim();
  if (side && side !== "Não informado") parts.push(`lado ${side.toLowerCase()}`);
  const week = perWeekText(projected.sessionsPerWeek);
  if (week) parts.push(week);
  const from = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(projected.validFrom || ""));
  if (from) parts.push(`desde ${from[3]}/${from[2]}`);
  return parts.join(" · ");
}

/** Validity sentence: "Válido desde 01/12/2026" / "Válido de 01/12/2026 até 31/12/2026" / "". */
export function validityText(projected) {
  const from = String(projected?.validFrom || "").trim();
  const to = String(projected?.validTo || "").trim();
  if (from && to) return `Válido de ${formatDatePt(from)} até ${formatDatePt(to)}`;
  if (from) return `Válido desde ${formatDatePt(from)}`;
  if (to) return `Válido até ${formatDatePt(to)}`;
  return "";
}

/** Target of a goal: "5 repetições" (value + unit) or the kind label when there is no value. `labels` = { kind(v), unit(v) }. */
export function goalTargetText(goal, labels = {}) {
  const target = goal?.target || {};
  const kind = typeof labels.kind === "function" ? labels.kind : () => "";
  const unit = typeof labels.unit === "function" ? labels.unit : (u) => String(u ?? "");
  if (target.value !== null && target.value !== undefined && target.value !== "") {
    const u = target.unit ? unit(target.unit) : "";
    return `${target.value}${u ? ` ${u}` : ""}`;
  }
  return target.kind ? String(kind(target.kind) || "") : "";
}
