import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVE_PID_KEY, SESSION_KEY, pickDefaultPatient, readActivePid, readSession, resolveActivePid, withPid, writeActivePid, writeSession,
} from "../v3/therapist_session.mjs";

const mem = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
};
const NOW = Date.parse("2026-12-10T12:00:00Z");

test("one session key: written by one page, read by the others", () => {
  const st = mem();
  assert.equal(readSession(st, NOW), null);
  writeSession({ token: "t1", principal: { id: "th_1" } }, st);
  assert.equal(readSession(st, NOW).token, "t1");
  assert.ok(st._m.has(SESSION_KEY));
  writeSession(null, st);
  assert.equal(readSession(st, NOW), null);
});

test("session: malformed, tokenless and expired values are not sessions; a legacy key is migrated", () => {
  assert.equal(readSession(mem({ [SESSION_KEY]: "{oops" }), NOW), null);
  assert.equal(readSession(mem({ [SESSION_KEY]: JSON.stringify({ token: "" }) }), NOW), null);
  assert.equal(readSession(mem({ [SESSION_KEY]: JSON.stringify({ token: "t", expires_at: "2026-12-10T11:00:00Z" }) }), NOW), null);
  const legacy = mem({ elo_therapist_session: JSON.stringify({ token: "old" }) });
  assert.equal(readSession(legacy, NOW).token, "old");
  assert.ok(legacy._m.has(SESSION_KEY) && !legacy._m.has("elo_therapist_session"));
});

test("active patient: ?pid= wins and is stored; otherwise the stored one; legacy keys are read", () => {
  const st = mem();
  assert.equal(resolveActivePid("", st), "");
  writeActivePid("p_aaaa1111", st);
  assert.equal(resolveActivePid("", st), "p_aaaa1111");
  assert.equal(resolveActivePid("?pid=p_bbbb2222", st), "p_bbbb2222");
  assert.equal(st.getItem(ACTIVE_PID_KEY), "p_bbbb2222");
  assert.equal(readActivePid(mem({ elo_ag_who: "p_old00001" })), "p_old00001");
  assert.equal(readActivePid(mem({ elo_v3_therapist_ctx: JSON.stringify({ participantId: "p_ctx00001" }) })), "p_ctx00001");
  assert.equal(resolveActivePid("?pid=<script>", mem()), "");
});

test("withPid adds or replaces ?pid and keeps the hash", () => {
  assert.equal(withPid("entre-sessoes.html", "p_1"), "entre-sessoes.html?pid=p_1");
  assert.equal(withPid("therapist.html#sec-participant", "p_1"), "therapist.html?pid=p_1#sec-participant");
  assert.equal(withPid("painel.html?pid=p_old&x=1", "p_1"), "painel.html?pid=p_1&x=1");
  assert.equal(withPid("painel.html", ""), "painel.html");
});

test("pickDefaultPatient: open alert first, then most recent data; never 'no data' when another has data", () => {
  const rows = [
    { id: "a", unavailable: false, hasData: false, alert: false, since: Infinity },
    { id: "b", unavailable: false, hasData: true, alert: false, since: 3 },
    { id: "c", unavailable: false, hasData: true, alert: false, since: 0 },
    { id: "d", unavailable: true, hasData: false, alert: false, since: -1 },
  ];
  assert.equal(pickDefaultPatient(rows), "c");
  assert.equal(pickDefaultPatient([...rows, { id: "e", unavailable: false, hasData: true, alert: true, since: 5 }]), "e");
  assert.equal(pickDefaultPatient([rows[0], rows[3]]), "a");
  assert.equal(pickDefaultPatient([]), "");
});
