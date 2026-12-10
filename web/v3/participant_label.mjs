/**
 * Elo v3 — one label rule for every participant list (therapist list, "Entre sessões" selector and cards,
 * painel "Abertos recentemente"). Pure, no DOM.
 *
 * Two or more participants with the same alias get a short stable suffix taken from the end of their id
 * ("· código …c72"). With `hasData`, a participant known to have no data also gets "· sem dados".
 * A participant with a unique alias keeps the plain alias (plus "· sem dados" only when asked and known).
 */
const idOf = (p) => String(p?.participant_id ?? p?.entity_id ?? p?.id ?? "");
const aliasOf = (p) => String(p?.alias ?? "").trim();
const keyOf = (p) => aliasOf(p).toLocaleLowerCase("pt-BR");
export const NO_DATA_TEXT = "sem dados";
export const MIN_SUFFIX = 3;
export const MAX_SUFFIX = 6;

/** Shortest id tail (3 to 6 chars) that tells apart every participant of the group; deterministic for a given group. */
function tailLength(ids) {
  for (let n = MIN_SUFFIX; n <= MAX_SUFFIX; n += 1) {
    if (new Set(ids.map((id) => id.slice(-n))).size === ids.length) return n;
  }
  return MAX_SUFFIX;
}

/**
 * @param {Array<object>} participants items with participant_id (or entity_id/id) and alias
 * @param {{ hasData?: (id: string) => boolean | null | undefined, fallbackAlias?: string }} [opts]
 *   hasData: false => "sem dados"; true/null/undefined => nothing (unknown is never labelled).
 * @returns {Map<string, string>} id -> label
 */
export function participantLabels(participants, { hasData, fallbackAlias = "Participante" } = {}) {
  const list = Array.isArray(participants) ? participants : [];
  const groups = new Map();
  for (const p of list) {
    const k = keyOf(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(idOf(p));
  }
  const out = new Map();
  for (const p of list) {
    const id = idOf(p);
    const group = groups.get(keyOf(p));
    const parts = [aliasOf(p) || fallbackAlias];
    if (group.length > 1 && id) parts.push(`código …${id.slice(-tailLength(group))}`);
    if (typeof hasData === "function" && hasData(id) === false) parts.push(NO_DATA_TEXT);
    out.set(id, parts.join(" · "));
  }
  return out;
}

/** Label of one participant within its list. */
export function participantLabel(participant, participants, opts) {
  return participantLabels(participants, opts).get(idOf(participant)) ?? (aliasOf(participant) || opts?.fallbackAlias || "Participante");
}
