import test from "node:test";
import assert from "node:assert/strict";
import { attentionItems, dayParts, repsBars, tableRows, totalReps } from "../v3/dashboard_model.mjs";

const day = (date, over = {}) => ({
  date, practice: { camera_reps: 0, manual_reps: 0, simulated_reps: 0, simulated_records: 0, records: 0, objects: [] }, did_activity: null,
  pain_max: null, fatigue_max: null, checkin_ids: [], camera_sessions: { count: 0, cycles_accepted: 0, cycles_rejected: 0, refs: [] }, watch_active_seconds: null, alerts: [], has_data: false, ...over,
});

test("BUG-005: camera (Minha rotina) and full-mode sessions are separate, labelled lines", () => {
  const d = day("2026-12-09", {
    practice: { camera_reps: 15, manual_reps: 0, simulated_reps: 0, simulated_records: 0, records: 1, objects: [] },
    camera_sessions: { count: 2, cycles_accepted: 0, cycles_rejected: 1, refs: [] },
  });
  const parts = dayParts(d);
  assert.ok(parts.includes("Câmera (Minha rotina): 15 repetições"));
  assert.ok(parts.includes("Sessões do modo completo: 2, 0 ciclos aceitos"));
  assert.ok(!parts.some((p) => /Câmera \(Minha rotina\).*ciclo/.test(p)));
  assert.ok(!parts.some((p) => /^câmera:/.test(p)), "the old merged 'câmera: ...' wording is gone");
});

test("UX-01: simulated repetitions are shown as 'simuladas' and never summed into totals or bars", () => {
  const d = day("2026-12-09", { practice: { camera_reps: 0, manual_reps: 0, simulated_reps: 5, simulated_records: 1, records: 0, objects: [] }, checkin_ids: ["c1"], has_data: true });
  assert.equal(totalReps(d), 0);
  assert.deepEqual(repsBars([d])[0], { date: "2026-12-09", camera: 0, manual: 0, total: 0, drawn: false, zeroMark: false });
  assert.ok(dayParts(d).some((p) => /^Simuladas \(sem câmera, fora dos totais\): 5 repetições$/.test(p)));
  const row = tableRows([d])[0];
  assert.equal(row.simulated, "5");
  assert.equal(row.camera, "—");
  assert.equal(row.manual, "—");
});

test("table rows: sessions of the full mode in their own column", () => {
  const row = tableRows([day("2026-12-09", { camera_sessions: { count: 2, cycles_accepted: 0, cycles_rejected: 0, refs: [] } })])[0];
  assert.equal(row.sessions, "2, 0 ciclos aceitos");
  assert.equal(tableRows([day("2026-12-09")])[0].sessions, "—");
});

test("UX-13: attention = open referrals + sentinel findings; reviewed referrals are history; open first, then newest", () => {
  const data = {
    days: [
      day("2026-12-07", { alerts: [{ id: "e_old", kind: "escalation", agent: "patient_companion", text: "Dor 8 no check-in.", state: "revisado" }] }),
      day("2026-12-08", { alerts: [{ id: "f1", kind: "finding", agent: "safety_sentinel", text: "Desconforto subindo nos 3 últimos relatos: 2, 3 e 4.", state: "registrado" }] }),
      day("2026-12-09", { alerts: [{ id: "e1", kind: "escalation", agent: "safety_sentinel", text: "Dor relatada subiu.", state: "aberto" }, { id: "e1", kind: "escalation", agent: "safety_sentinel", text: "dup", state: "aberto" }] }),
    ],
  };
  const items = attentionItems(data);
  assert.deepEqual(items.map((i) => i.id), ["e1", "f1"]);
  assert.equal(items[0].open, true);
  assert.equal(items[0].stateText, "Encaminhamento aberto");
  assert.equal(items[1].stateText, "Registrado pelo sentinela");
  assert.deepEqual(attentionItems({ days: [day("2026-12-09")] }), []);
  assert.deepEqual(attentionItems(null), []);
});
