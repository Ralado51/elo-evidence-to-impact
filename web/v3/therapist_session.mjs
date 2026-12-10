/**
 * Elo v3 — one therapist session and one "active patient" shared by therapist.html, entre-sessoes.html and painel.html.
 *
 * Pure helpers (storage is injected, default = window.sessionStorage) so web/tests/therapist_session.test.mjs can cover them.
 * - SESSION_KEY: the single place where the therapist token lives. Signing in on any of the three pages is valid on the others
 *   in the same tab/window. Legacy session keys are still read (and migrated) so an old tab does not lose its login.
 * - ACTIVE_PID_KEY: the selected patient. `?pid=` in the URL has priority and is written to the key. Older keys
 *   ("elo_ag_who" from Entre sessões, the portal's "elo_v3_therapist_ctx") are read as a fallback.
 */
export const SESSION_KEY = "elo_v3_therapist_session";
export const LEGACY_SESSION_KEYS = Object.freeze(["elo_therapist_session"]);
export const ACTIVE_PID_KEY = "elo:therapist:active_pid";
export const LEGACY_PID_KEYS = Object.freeze(["elo_ag_who"]);
export const CONTEXT_KEY = "elo_v3_therapist_ctx";

const defaultStorage = () => {
  try { return typeof window !== "undefined" ? window.sessionStorage : null; } catch { return null; }
};
const parse = (raw) => { try { return JSON.parse(raw); } catch { return null; } };

function validSession(s, nowMs) {
  if (!s || typeof s !== "object" || typeof s.token !== "string" || !s.token) return false;
  if (s.expires_at) {
    const t = Date.parse(s.expires_at);
    if (Number.isFinite(t) && t <= nowMs) return false;
  }
  return true;
}

/** The therapist session of this tab, or null (missing, malformed or expired). Migrates a legacy key to SESSION_KEY. */
export function readSession(storage = defaultStorage(), nowMs = Date.now()) {
  if (!storage) return null;
  try {
    const own = parse(storage.getItem(SESSION_KEY));
    if (validSession(own, nowMs)) return own;
    for (const k of LEGACY_SESSION_KEYS) {
      const old = parse(storage.getItem(k));
      if (validSession(old, nowMs)) {
        storage.setItem(SESSION_KEY, JSON.stringify(old));
        storage.removeItem(k);
        return old;
      }
    }
  } catch { /* storage unavailable */ }
  return null;
}

export function writeSession(session, storage = defaultStorage()) {
  if (!storage) return;
  try {
    if (session) storage.setItem(SESSION_KEY, JSON.stringify(session));
    else {
      storage.removeItem(SESSION_KEY);
      for (const k of LEGACY_SESSION_KEYS) storage.removeItem(k);
    }
  } catch { /* storage unavailable */ }
}

const cleanPid = (v) => (typeof v === "string" && /^[A-Za-z0-9_.:-]{1,120}$/.test(v.trim()) ? v.trim() : "");

/** Stored active patient id ("" when none). Falls back to the legacy keys and to the portal's context. */
export function readActivePid(storage = defaultStorage()) {
  if (!storage) return "";
  try {
    const own = cleanPid(storage.getItem(ACTIVE_PID_KEY) || "");
    if (own) return own;
    for (const k of LEGACY_PID_KEYS) {
      const old = cleanPid(storage.getItem(k) || "");
      if (old) return old;
    }
    const ctx = parse(storage.getItem(CONTEXT_KEY));
    return cleanPid(ctx?.participantId || "");
  } catch {
    return "";
  }
}

export function writeActivePid(pid, storage = defaultStorage()) {
  if (!storage) return;
  const id = cleanPid(pid || "");
  try {
    if (id) storage.setItem(ACTIVE_PID_KEY, id);
    else storage.removeItem(ACTIVE_PID_KEY);
    for (const k of LEGACY_PID_KEYS) storage.removeItem(k);
  } catch { /* storage unavailable */ }
}

/** `?pid=` wins (and is stored); otherwise the stored one. */
export function resolveActivePid(search = "", storage = defaultStorage()) {
  let fromUrl = "";
  try { fromUrl = cleanPid(new URLSearchParams(String(search || "")).get("pid") || ""); } catch { fromUrl = ""; }
  if (fromUrl) { writeActivePid(fromUrl, storage); return fromUrl; }
  return readActivePid(storage);
}

/** "entre-sessoes.html#x" + pid → "entre-sessoes.html?pid=p_1#x" (replaces an existing pid; no pid → unchanged). */
export function withPid(href, pid) {
  const id = cleanPid(pid || "");
  const raw = String(href || "");
  if (!id) return raw;
  const hashAt = raw.indexOf("#");
  const hash = hashAt >= 0 ? raw.slice(hashAt) : "";
  const base = hashAt >= 0 ? raw.slice(0, hashAt) : raw;
  const qAt = base.indexOf("?");
  const path = qAt >= 0 ? base.slice(0, qAt) : base;
  const params = new URLSearchParams(qAt >= 0 ? base.slice(qAt + 1) : "");
  params.set("pid", id);
  return `${path}?${params.toString()}${hash}`;
}

/** Updates every `[data-pid-link]` anchor under `root` so it carries the current patient. The original href is kept in data-href0. */
export function syncPidLinks(root, pid) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll("a[data-pid-link]").forEach((a) => {
    if (!a.dataset.href0) a.dataset.href0 = a.getAttribute("href") || "";
    a.setAttribute("href", withPid(a.dataset.href0, pid));
  });
}

/**
 * Which patient to open when none was chosen (rows = clinicRow results): open alert first, then the most recent data.
 * Never an unavailable or "no data" patient when some patient has data; otherwise the first available one.
 */
export function pickDefaultPatient(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const withData = list.filter((r) => !r.unavailable && r.hasData);
  withData.sort((a, b) => (Number(b.alert) - Number(a.alert)) || (a.since - b.since));
  return withData[0]?.id || list.find((r) => !r.unavailable)?.id || list[0]?.id || "";
}
