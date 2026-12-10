"""Patient Companion: check-in, pausa por dor, emergência, encaminhamento e revisão."""
import json

from test_v3_prescriptions import _make_seeded_app

H = lambda t: {"Authorization": f"Bearer {t}"}


def _setup(monkeypatch):
    app, c, s = _make_seeded_app(monkeypatch)
    c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "companion", "action": "granted"})
    return app, c, s


def test_checkin_requires_companion_consent(monkeypatch):
    app, c, s = _make_seeded_app(monkeypatch)
    r = c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "sim"})
    assert r.status_code == 409


def test_normal_checkin_does_not_escalate_and_silence_is_not_judged(monkeypatch):
    app, c, s = _setup(monkeypatch)
    r = c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "nao", "pain": 1})
    b = r.json()
    assert r.status_code == 200 and not b["escalated"] and not b["paused"]
    assert "motivo" in b["reply"] and b["reply_origin"] == "regras"


def test_high_pain_pauses_and_escalates_then_therapist_reviews(monkeypatch):
    app, c, s = _setup(monkeypatch)
    b = c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "parcial", "pain": 8}).json()
    assert b["paused"] and b["escalated"] and b["urgency"] == "alta" and "8" in b["reply"]
    view = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/companion", headers=H(s["t1_tok"])).json()
    esc = view["escalations"][0]
    assert esc["state"] == "aberto" and "dor 8/10" in esc["data"]["summary"]
    assert c.get(f"/api/agentic/v1/participants/{s['p1_id']}/companion", headers=H(s["t2_tok"])).status_code == 404
    done = c.post(f"/api/agentic/v1/participants/{s['p1_id']}/escalations/{esc['record_id']}/ack",
                  headers=H(s["t1_tok"]), json={"note": "Liguei para o paciente."}).json()
    assert done["state"] == "revisado" and done["data"]["reviewed_by"]
    runs = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/agent-runs", headers=H(s["t1_tok"])).json()["runs"]
    comp_run = next(r for r in runs if r["agent"] == "patient_companion")  # o enxame registra outras execuções depois
    assert comp_run["level"] == "N2"


def test_emergency_note_points_to_192(monkeypatch):
    app, c, s = _setup(monkeypatch)
    b = c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]),
               json={"did_activity": "parcial", "pain": 2, "note": "senti dor no peito e falta de ar"}).json()
    assert b["urgency"] == "emergencia" and "192" in b["reply"] and b["paused"]


def test_pain_increase_escalates_medium(monkeypatch):
    app, c, s = _setup(monkeypatch)
    c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "sim", "pain": 1})
    b = c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "sim", "pain": 5}).json()
    assert b["escalated"] and b["urgency"] == "media" and not b["paused"]


def test_llm_rewrite_is_kept_only_if_safe():
    from elo.agentic.agents.companion import llm_rewrite
    from elo.agentic.safety import EvidenceSafetyEngine

    class Fake:
        def __init__(self, msg): self.msg = msg
        def complete_json(self, system, user): return json.dumps({"message": self.msg})

    base = "Você indicou dor 8 de 10. Pare a atividade e não retome hoje."
    ok, origin = llm_rewrite(Fake("Entendo. Você indicou dor 8 de 10: pare a atividade e não retome hoje."), base, EvidenceSafetyEngine.check_text)
    assert origin == "llm"
    _, origin = llm_rewrite(Fake("Tudo bem, descanse."), base, EvidenceSafetyEngine.check_text)
    assert origin.startswith("regras")  # perdeu o número e a instrução de parar
    _, origin = llm_rewrite(Fake("Dor 8 de 10. Pare. Isso é um diagnóstico de tendinite."), base, EvidenceSafetyEngine.check_text)
    assert origin.startswith("regras")
