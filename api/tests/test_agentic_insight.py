"""Clinical Insight: rascunho N1 com evidência, bloqueio de afirmações e revisão da terapeuta."""
import json
from datetime import datetime, timedelta, timezone

from test_agentic_wearable import _paired, _win

H = lambda t: {"Authorization": f"Bearer {t}"}


def _data(c, s, dev):
    c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "companion", "action": "granted"})
    t0 = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(minutes=3)
    c.post("/api/agentic/v1/wearable/batches", headers=H(dev), json={"device_session_id": "sess-i1", "windows": [_win(t0 + timedelta(seconds=5 * i)) for i in range(6)]})
    c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "parcial", "pain": 8})
    c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "sim", "pain": 2})


def test_rules_draft_has_evidence_and_review_flow(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _data(c, s, dev)
    url = f"/api/agentic/v1/participants/{s['p1_id']}/insights"
    d = c.post(url + "/draft", headers=H(s["t1_tok"])).json()
    assert d["state"] == "rascunho" and d["data"]["method"]["origin"] == "regras"
    assert set(d["data"]["sources"]) >= {"relógio", "relato do paciente"}
    for st in d["data"]["statements"]:
        assert all(r in d["data"]["evidence"] for r in st["evidence_refs"])
    assert any(st["kind"] == "relatado" and "8" in st["text"] for st in d["data"]["statements"])
    assert d["data"]["blocked_claims"] == []
    # participante não lê rascunho; outra terapeuta não vê
    assert c.get(url, headers=H(s["p1_tok"])).status_code == 404
    assert c.get(url, headers=H(s["t2_tok"])).status_code == 404
    rid = d["record_id"]
    corr = c.post(f"{url}/{rid}/review", headers=H(s["t1_tok"]), json={
        "decision": "correct", "note": "Ajustei o texto.",
        "statements": [{"kind": "relatado", "text": "Paciente relatou dor alta em um dia.", "evidence_refs": [next(x for st in d["data"]["statements"] for x in st["evidence_refs"]), "inventada"]},
                       {"kind": "observado", "text": "Houve melhora funcional clara.", "evidence_refs": []}]}).json()
    assert corr["state"] == "corrigido" and corr["data"]["statements_original"]
    assert "inventada" not in corr["data"]["statements"][0]["evidence_refs"]
    assert corr["data"]["statements"][1]["warnings"]  # terapeuta é avisada, mas a decisão é dela
    assert c.post(f"{url}/{rid}/review", headers=H(s["t1_tok"]), json={"decision": "approve"}).status_code == 409


def test_llm_draft_unsafe_claims_are_blocked_and_visible(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _data(c, s, dev)

    class Fake:
        def complete_json(self, system, user):
            ids = [line.split(":")[0] for line in user.splitlines()[1:]]
            return json.dumps({"statements": [
                {"kind": "relatado", "text": "O paciente relatou dor 8 em um check-in.", "evidence_refs": ids[-1:]},
                {"kind": "observado", "text": "O paciente apresentou melhora funcional importante.", "evidence_refs": ids[:1]},
                {"kind": "observado", "text": "Ciclos registrados na câmera.", "evidence_refs": ["evt_inventado"]},
                {"kind": "observado", "text": "O relógio mostrou que os dedos abriram bem.", "evidence_refs": ids[:1]},
            ], "questions_for_therapist": ["Contatar o paciente?"]})

    app.state.agentic.llm = Fake()
    d = c.post(f"/api/agentic/v1/participants/{s['p1_id']}/insights/draft", headers=H(s["t1_tok"])).json()
    assert d["data"]["method"]["origin"] == "llm"
    assert len(d["data"]["statements"]) == 1 and len(d["data"]["blocked_claims"]) == 3
    reasons = " ".join(r for b in d["data"]["blocked_claims"] for r in b["blocked_reasons"])
    assert "melhora" in reasons and "inexistente" in reasons and "dedos" in reasons


def test_llm_failure_falls_back_to_rules(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _data(c, s, dev)

    class Down:
        def complete_json(self, system, user):
            raise OSError("down")

    app.state.agentic.llm = Down()
    d = c.post(f"/api/agentic/v1/participants/{s['p1_id']}/insights/draft", headers=H(s["t1_tok"])).json()
    assert d["data"]["method"]["origin"].startswith("regras (LLM falhou")
    assert d["data"]["statements"]


def test_safety_check_endpoint(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    r = c.post("/api/agentic/v1/safety/check", headers=H(s["t1_tok"]),
               json={"text": "Paciente está recuperado.", "evidence_refs": ["e1"], "assume_refs_exist": True}).json()
    assert not r["allowed"] and r["reasons"]
    r = c.post("/api/agentic/v1/safety/check", headers=H(s["t1_tok"]),
               json={"text": "Seis janelas com movimento do punho.", "evidence_refs": ["e1"], "assume_refs_exist": True}).json()
    assert r["allowed"]


def test_movement_summary_reuses_run(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    url = f"/api/agentic/v1/participants/{s['p1_id']}/movement/summary"
    a, b = c.get(url, headers=H(s["t1_tok"])).json(), c.get(url, headers=H(s["t1_tok"])).json()
    assert a["run_id"] == b["run_id"] and b.get("reused")
    assert c.get(url, headers=H(s["p1_tok"])).status_code == 404
