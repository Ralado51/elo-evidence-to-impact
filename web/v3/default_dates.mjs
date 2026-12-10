// Default dates of the therapist forms, derived from "today" in America/Sao_Paulo (no fixed dates in HTML or JS).
// Only the assessment date and the prescription validity start from today; the summary and evolution periods keep their own defaults.
export const TZ = "America/Sao_Paulo";
export const PRESCRIPTION_DAYS = 27; // end = start + 27 days (a 28-day plan, both ends included)

/** "YYYY-MM-DD" of an instant in the given zone. */
export function todayCivil(now = new Date(), tz = TZ) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Civil-date arithmetic, no time zone involved ("2026-12-09" + 27 → "2027-01-05"). */
export function addCivilDays(key, delta) {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + delta * 86400000).toISOString().slice(0, 10);
}

/** { assessmentDate, prescriptionFrom, prescriptionTo } for the given instant. */
export function defaultFormDates(now = new Date(), tz = TZ) {
  const today = todayCivil(now, tz);
  return { assessmentDate: today, prescriptionFrom: today, prescriptionTo: addCivilDays(today, PRESCRIPTION_DAYS) };
}

/** Writes the defaults into the form inputs as value AND defaultValue, so form.reset() restores them (instead of blanking). */
export function applyDefaultFormDates(doc = document, now = new Date()) {
  const d = defaultFormDates(now);
  const set = (id, value) => {
    const input = doc.getElementById(id);
    if (!input) return;
    input.defaultValue = value;
    input.value = value;
  };
  set("assessment-date", d.assessmentDate);
  set("rx-valid-from", d.prescriptionFrom);
  set("rx-valid-to", d.prescriptionTo);
  return d;
}
