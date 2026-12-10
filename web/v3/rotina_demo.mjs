/**
 * "Minha rotina" demonstration mode (?demo=1): 100% local, synthetic, no API call and nothing written
 * to the server. Pure helpers only; the page wiring lives in rotina.mjs.
 */
import { projectPrescriptionForDisplay } from "./participant_model.mjs";
import { activitiesFromPrescription } from "./rotina_model.mjs";

/** Own storage key (sessionStorage), never shared with the real participant's "elo:rotina:v1:<id>" records. */
export const DEMO_STORE_KEY = "elo:rotina:demo";
export const DEMO_PARTICIPANT_ID = "demo-participante-sintetico";
export const DEMO_STRIP_TEXT = "Demonstração: nada é enviado nem guardado no servidor.";
export const DEMO_CHECKIN_TEXT = "Na demonstração, o relato não é enviado.";
export const DEMO_SYNC_TEXT = "Na demonstração, o registro não é enviado.";
export const DEMO_BASE_URL = "/v3/rotina.html?demo=1";

export const DEMO_RX_EVENT = Object.freeze({
  data_origin: "synthetic_fixture",
  payload: Object.freeze({
    prescription_id: "rx_demo_sintetico", revision: 1, exercise_id: "organizar-a-mesa", permitted_movement: "hand_open_close",
    side: "right", target_sets: 2, target_repetitions: 10, sessions_per_week: 3, valid_from: "2026-12-01",
    instructions_ptbr: "Vá no seu ritmo e descanse entre as séries.",
  }),
});

export const DEMO_GOALS = Object.freeze([
  Object.freeze({
    goal_id: "g_demo_sintetica", goal_text: "Abrir e fechar a mão para guardar objetos leves sem pausa.", status: "active",
    target: Object.freeze({ kind: "repetitions", value: 10, unit: "reps" }),
  }),
]);

export const DEMO_SECOND_ACTIVITY = Object.freeze({
  id: "abrir-fechar-bola", name: "Abrir e fechar a mão com a bola", sets: 2, reps: 10, frequency: "3 vezes por semana",
  movement: "Abrir e fechar a mão", instructions: "",
});

/** Fixed synthetic plan: "Organizar a mesa" (right side, 2 × 10, 3 times a week) plus one simple second activity. */
export function buildDemoPlan() {
  const projected = projectPrescriptionForDisplay(DEMO_RX_EVENT);
  const activities = [...activitiesFromPrescription(projected), { ...DEMO_SECOND_ACTIVITY }];
  return { projected, activities, goals: DEMO_GOALS.map((g) => ({ ...g, target: { ...g.target } })) };
}

/** True only for ?demo=1. */
export function isDemoSearch(search) {
  try {
    return new URLSearchParams(String(search || "")).get("demo") === "1";
  } catch {
    return false;
  }
}

/** Synthetic session object: never persisted, never sent anywhere. */
export function demoSession() {
  return { token: "", demo: true, principal: { id: DEMO_PARTICIPANT_ID, org_id: "demo" } };
}

/** Counter URL from an activity: keeps the demo mode in the hand-off. */
export function counterUrl(demo) {
  return demo ? "/s2/contador.html?return=rotina&demo=1" : "/s2/contador.html?return=rotina";
}

/** Where the counter sends the person back to. */
export function rotinaReturnUrl(demo) {
  return demo ? DEMO_BASE_URL : "/v3/rotina.html";
}

/** Safe read of the demo completions list from sessionStorage-like storage. */
export function readDemoStore(storage, parse) {
  try {
    return parse(storage?.getItem(DEMO_STORE_KEY));
  } catch {
    return [];
  }
}

/** "Resultado do contador aplicado: 2 séries de 10." */
export function counterAppliedText(sets, reps) {
  const s = Number(sets), r = Number(reps);
  return `Resultado do contador aplicado: ${s} ${s === 1 ? "série" : "séries"} de ${r}.`;
}
