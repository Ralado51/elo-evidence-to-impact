"""Camada agentic: consentimento, pareamento do relógio, ingestão, resumo e política."""
from datetime import datetime, timedelta, timezone

from test_v3_prescriptions import _make_seeded_app

H = lambda t: {"Authorization": f"Bearer {t}"}


def _win(start: datetime, rms=1.2, hr=88.0, n=250, peaks=3):
    return {
        "window_start": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "window_end": (start + timedelta(seconds=5)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "accel": {"n": n, "hz": 50, "rms_dyn": rms, "max_dyn": rms * 3, "peaks": peaks},
        "hr": {"n": 5, "mean": hr, "min": hr - 2, "max": hr + 2},
        "on_wrist": True,
        "activity_label": "abrir_fechar_mao",
    }


def _paired(monkeypatch):
    app, c, s = _make_seeded_app(monkeypatch)
    assert c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "wearable", "action": "granted"}).status_code == 200
    code = c.post("/api/agentic/v1/me/wearable/pairing-code", headers=H(s["p1_tok"])).json()["code"]
    r = c.post("/api/agentic/v1/wearable/pair", json={"code": code, "device_model": "Galaxy Watch7", "platform": "wear_os"})
    assert r.status_code == 200, r.text
    return app, c, s, r.json()["device_token"]


def test_pairing_requires_consent_and_code_is_single_use(monkeypatch):
    app, c, s = _make_seeded_app(monkeypatch)
    r = c.post("/api/agentic/v1/me/wearable/pairing-code", headers=H(s["p1_tok"]))
    assert r.status_code == 409 and r.json()["error"]["code"] == "CONSENT_REQUIRED"
    c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "wearable", "action": "granted"})
    code = c.post("/api/agentic/v1/me/wearable/pairing-code", headers=H(s["p1_tok"])).json()["code"]
    assert c.post("/api/agentic/v1/wearable/pair", json={"code": code}).status_code == 200
    assert c.post("/api/agentic/v1/wearable/pair", json={"code": code}).status_code == 401
    # terapeuta não gera código do participante
    assert c.post("/api/agentic/v1/me/wearable/pairing-code", headers=H(s["t1_tok"])).status_code == 403


def test_ingest_is_idempotent_and_summary_is_descriptive(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    t0 = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(minutes=5)
    windows = [_win(t0 + timedelta(seconds=5 * i)) for i in range(12)]
    windows.append(_win(t0 + timedelta(seconds=120), hr=400))  # FC implausível + lacuna
    body = {"device_session_id": "sess-0001", "windows": windows}
    r1 = c.post("/api/agentic/v1/wearable/batches", headers=H(dev), json=body)
    assert r1.json() == {**r1.json(), "accepted": 13, "duplicates": 0}
    r2 = c.post("/api/agentic/v1/wearable/batches", headers=H(dev), json=body)
    assert r2.json()["accepted"] == 0 and r2.json()["duplicates"] == 13
    sm = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/wearable/summary", headers=H(s["t1_tok"]))
    assert sm.status_code == 200, sm.text
    sess = sm.json()["sessions"][0]
    assert sess["heart_rate"]["windows_with_data"] == 12  # implausível descartada, não corrigida
    assert "hr_implausible" in sess["quality_flags"] and sess["gaps"]
    assert any("dedos" in l for l in sm.json()["limitations"])
    runs = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/agent-runs", headers=H(s["t1_tok"])).json()["runs"]
    wr = next(r for r in runs if r["agent"] == "wearable_agent")  # o enxame também registra quem reagiu ao lote
    assert wr["status"] == "succeeded" and wr["level"] == "N0"


def test_scope_other_therapist_and_participant_cannot_read(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    for tok in (s["t2_tok"], s["t3_tok"], s["p2_tok"]):
        assert c.get(f"/api/agentic/v1/participants/{s['p1_id']}/wearable/live", headers=H(tok)).status_code == 404
    assert c.get(f"/api/agentic/v1/participants/{s['p1_id']}/wearable/live", headers=H(s["p1_tok"])).status_code == 200
    assert c.get(f"/api/agentic/v1/participants/{s['p1_id']}/agent-runs", headers=H(s["p1_tok"])).status_code == 404


def test_consent_revocation_stops_collection(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "wearable", "action": "revoked"})
    t0 = datetime.now(timezone.utc).replace(microsecond=0)
    r = c.post("/api/agentic/v1/wearable/batches", headers=H(dev), json={"device_session_id": "sess-0002", "windows": [_win(t0)]})
    assert r.status_code == 401  # dispositivo revogado junto com o consentimento


def test_bad_windows_are_rejected(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    t0 = datetime.now(timezone.utc).replace(microsecond=0)
    bad = _win(t0)
    bad["window_end"] = bad["window_start"]
    r = c.post("/api/agentic/v1/wearable/batches", headers=H(dev), json={"device_session_id": "sess-0003", "windows": [bad]})
    assert r.status_code == 400
    r = c.post("/api/agentic/v1/wearable/batches", headers=H("x" * 30), json={"device_session_id": "sess-0003", "windows": [_win(t0)]})
    assert r.status_code == 401


def test_safety_engine_policy():
    from elo.agentic.safety import EvidenceSafetyEngine
    from elo.agentic.store import AgenticStore

    eng = EvidenceSafetyEngine(AgenticStore())
    assert not eng.authorize_action("clinical_insight_agent", "plan.change", "p").allowed
    assert not eng.authorize_action("wearable_agent", "companion.checkin", "p").allowed
    assert not eng.authorize_action("patient_companion", "companion.checkin", "p").allowed  # sem consentimento
    assert eng.authorize_action("patient_companion", "companion.pause_activity", "p").allowed
    ok, blocked = eng.check_statements(
        [
            {"text": "O paciente apresentou melhora funcional clara.", "evidence_refs": ["e1"]},
            {"text": "O relógio mostrou que os dedos abriram bem.", "evidence_refs": ["e1"]},
            {"text": "Foram registradas 12 janelas com movimento do punho.", "evidence_refs": ["e1"]},
            {"text": "Sem referência.", "evidence_refs": []},
            {"text": "Ciclos detectados.", "evidence_refs": ["inventada"]},
        ],
        {"e1"},
    )
    assert [o["text"] for o in ok] == ["Foram registradas 12 janelas com movimento do punho."]
    assert len(blocked) == 4


def test_summary_reuses_run_when_inputs_unchanged(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    t0 = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(minutes=2)
    c.post("/api/agentic/v1/wearable/batches", headers=H(dev), json={"device_session_id": "sess-r1", "windows": [_win(t0)]})
    url = f"/api/agentic/v1/participants/{s['p1_id']}/wearable/summary"
    a, b = c.get(url, headers=H(s["t1_tok"])).json(), c.get(url, headers=H(s["t1_tok"])).json()
    assert a["run_id"] == b["run_id"] and b.get("reused")
    c.post("/api/agentic/v1/wearable/batches", headers=H(dev), json={"device_session_id": "sess-r1", "windows": [_win(t0 + timedelta(seconds=5))]})
    assert c.get(url, headers=H(s["t1_tok"])).json()["run_id"] != a["run_id"]
