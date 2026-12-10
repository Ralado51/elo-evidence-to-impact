import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCompletion, buildPractice, checkinNote, consumeCounterResult, initialQuantities, isCameraEdited, normalizeOrigin, originText, readCounterResult,
  COUNTER_RESULT_KEY,
} from "../v3/rotina_model.mjs";
import { handoffPayload } from "../s2/contador_model.mjs";

const NOW = Date.parse("2026-12-10T15:00:00Z");
const handoff = (source, reps = 5) => JSON.stringify({ reps, at: "2026-12-10T14:59:00Z", ...(source ? { source } : {}) });

// ---------- hand-off carries an explicit origin ----------
test("contador hand-off: a real camera run is 'camera'; the demonstration run is 'simulation'; anything else is never 'camera'", () => {
  assert.equal(handoffPayload(5, "camera", new Date(NOW)).source, "camera");
  assert.equal(handoffPayload(5, "demo", new Date(NOW)).source, "simulation");
  assert.equal(handoffPayload(5, null, new Date(NOW)).source, "simulation");
  assert.equal(handoffPayload(5, undefined, new Date(NOW)).source, "simulation");
  assert.deepEqual(Object.keys(handoffPayload(5, "demo", new Date(NOW))).sort(), ["at", "reps", "source"]);
});

test("readCounterResult keeps the origin and rejects the old generic marker and unknown origins", () => {
  assert.deepEqual(readCounterResult(handoff("camera"), NOW), { reps: 5, at: "2026-12-10T14:59:00Z", source: "camera" });
  assert.equal(readCounterResult(handoff("simulation"), NOW).source, "simulation");
  assert.equal(readCounterResult(handoff("contador"), NOW), null, "old marker does not say where the numbers came from");
  assert.equal(readCounterResult(handoff(null), NOW), null);
  assert.equal(readCounterResult(handoff("manual"), NOW), null);
});

test("consumeCounterResult reads once and carries the simulation origin through", () => {
  const store = new Map([[COUNTER_RESULT_KEY, handoff("simulation")]]);
  const storage = { getItem: (k) => store.get(k) ?? null, removeItem: (k) => store.delete(k) };
  assert.equal(consumeCounterResult(storage, NOW).source, "simulation");
  assert.equal(consumeCounterResult(storage, NOW), null);
});

// ---------- quantities start from the hand-off with the right origin ----------
test("initialQuantities: simulation stays 'simulation', camera stays 'camera', none is 'manual'", () => {
  const a = { sets: 2, reps: 10 };
  assert.deepEqual(initialQuantities(a, 5, "simulation"), { sets: 1, reps: 5, source: "simulation" });
  assert.deepEqual(initialQuantities(a, 5, "camera"), { sets: 1, reps: 5, source: "camera" });
  assert.equal(initialQuantities(a, 5).source, "camera"); // legacy callers: a number from the hand-off defaults to camera only when the caller says nothing
  assert.deepEqual(initialQuantities(a, null), { sets: 2, reps: 10, source: "manual" });
});

// ---------- texts per origin ----------
test("originText: one wording per origin", () => {
  assert.equal(originText("camera"), "Contado pela câmera");
  assert.equal(originText("camera", { edited: true }), "Contagem revisada por você");
  assert.equal(originText("simulation", { reps: 5 }), "Dados simulados (sem câmera): 5 repetições");
  assert.equal(originText("simulation", { reps: 1 }), "Dados simulados (sem câmera): 1 repetição");
  assert.equal(originText("manual"), "Informado por você");
  assert.equal(originText("qualquer coisa"), "Informado por você");
  assert.ok(!/câmera/i.test(originText("simulation", { reps: 5 }).replace("sem câmera", "")), "a simulation text never claims the camera counted");
});

test("isCameraEdited: only a camera count changed by hand", () => {
  const init = { sets: 1, reps: 5 };
  assert.equal(isCameraEdited("camera", init, 1, 5), false);
  assert.equal(isCameraEdited("camera", init, 1, 6), true);
  assert.equal(isCameraEdited("camera", init, 2, 5), true);
  assert.equal(isCameraEdited("simulation", init, 1, 9), false);
  assert.equal(isCameraEdited("manual", init, 1, 9), false);
});

// ---------- completion record, practice and note ----------
test("buildCompletion keeps simulation apart from camera and manual, and flags an edited camera count", () => {
  const base = { id: "r1", activityId: "mesa", at: "2026-12-10T15:00:00Z", sets: 1, reps: 5, did: "parcial" };
  assert.equal(buildCompletion({ ...base, source: "simulation" }).source, "simulation");
  assert.equal(buildCompletion({ ...base, source: "camera" }).source, "camera");
  assert.equal(buildCompletion({ ...base, source: "camera" }).edited, false);
  assert.equal(buildCompletion({ ...base, source: "camera", edited: true }).edited, true);
  assert.equal(buildCompletion({ ...base, source: "simulation", edited: true }).edited, false);
  assert.equal(buildCompletion({ ...base }).source, "manual");
  assert.equal(buildCompletion({ ...base, source: "xyz" }).source, "manual");
});

test("buildPractice: simulation is sent as 'simulation'; edited camera stays 'camera' with edited:true", () => {
  const base = { activityId: "mesa", activityName: "Organizar a mesa", sets: 1, reps: 5 };
  assert.equal(buildPractice({ ...base, source: "simulation" }).source, "simulation");
  assert.ok(!("edited" in buildPractice({ ...base, source: "simulation", edited: true })));
  const plain = buildPractice({ ...base, source: "camera" });
  assert.equal(plain.source, "camera");
  assert.ok(!("edited" in plain));
  const edited = buildPractice({ ...base, source: "camera", edited: true });
  assert.equal(edited.source, "camera");
  assert.equal(edited.edited, true);
  assert.equal(buildPractice({ ...base, source: "manual" }).source, "manual");
  assert.ok(!("edited" in buildPractice({ ...base, source: "manual", edited: true })));
});

test("checkinNote states the origin without calling a simulation 'camera'", () => {
  const base = { activityName: "Organizar a mesa", sets: 1, reps: 5, prescribedSets: 2, prescribedReps: 10 };
  assert.match(checkinNote({ ...base, source: "camera" }), /contadas pela câmera/);
  assert.match(checkinNote({ ...base, source: "camera", edited: true }), /revisadas pela própria pessoa/);
  const sim = checkinNote({ ...base, source: "simulation" });
  assert.match(sim, /Dados simulados, sem câmera/);
  assert.ok(!/contadas pela câmera/.test(sim));
  assert.match(checkinNote({ ...base, source: "manual" }), /informadas pela própria pessoa/);
});

test("normalizeOrigin", () => {
  assert.deepEqual(["camera", "simulation", "manual", "x", null].map(normalizeOrigin), ["camera", "simulation", "manual", "manual", "manual"]);
});
