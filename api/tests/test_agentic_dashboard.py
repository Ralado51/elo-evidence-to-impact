"""Dashboard: validação de practice, agregação por dia e por objeto, fuso, janela vazia, rota e seed."""
import importlib.util
import pathlib
from datetime import date, datetime, timedelta, timezone

import pytest

from elo.agentic.agents import companion, dashboard
from elo.agentic.errors import AgenticError
from test_agentic_insight import _data
from test_agentic_wearable import _paired

H = lambda t: {"Authorization": f"Bearer {t}"}
TODAY = date(2026, 12, 9)
PRACTICE = {"activity_id": "mesa", "activity_name": "Organizar a mesa", "sets": 2, "reps": 6, "source": "camera",
            "object": "colher", "object_other": None}


def _utc(days_ago: int, hour_sp: int = 15) -> str:
    d = TODAY - timedelta(days=days_ago)
    return datetime(d.year, d.month, d.day, hour_sp + 3, tzinfo=timezone.utc).isoformat().replace("+00:00", "Z")


def _ck(days_ago, did="sim", pain=None, practice=None, rid=None, at=None, fatigue=None):
    return {"record_id": rid or f"chk_{days_ago}_{did}", "created_at": at or _utc(days_ago),
            "data": {"checkin": {"did_activity": did, "pain": pain, "fatigue": fatigue, "practice": practice}}}


def _pr(sets=2, reps=6, source="camera", obj="colher", other=None):
    return {**PRACTICE, "sets": sets, "reps": reps, "source": source, "object": obj, "object_other": other}


def _build(cks=(), cam=(), watch=(), esc=(), finds=(), presc=None, days=14):
    return dashboard.build(list(cks), list(cam), list(watch), list(esc), list(finds), presc, TODAY, days)


# ---------- 1.1 validação de practice ----------
def test_checkin_without_practice_has_none():
    assert companion.validate_checkin({"did_activity": "sim"})["practice"] is None
    assert companion.validate_checkin({"did_activity": "sim", "practice": None})["practice"] is None
    assert companion.OBJECTS == {"bola": "Bola", "colher": "Colher", "copo": "Copo", "outro": "Outro"}


def test_valid_practice_is_normalized():
    out = companion.validate_checkin({"did_activity": "sim", "practice": {**PRACTICE, "object": "outro", "object_other": "  Pente  "}})
    assert out["practice"] == {"activity_id": "mesa", "activity_name": "Organizar a mesa", "sets": 2, "reps": 6,
                               "source": "camera", "object": "outro", "object_other": "Pente"}
    zero = companion.validate_checkin({"did_activity": "nao", "practice": {**PRACTICE, "sets": 0, "reps": 0, "source": "manual", "object": None}})
    assert zero["practice"]["sets"] == 0 and zero["practice"]["object"] is None


@pytest.mark.parametrize("patch", [
    {"activity_id": ""}, {"activity_id": "x" * 81}, {"activity_id": 3}, {"activity_name": "  "}, {"activity_name": "y" * 121},
    {"sets": -1}, {"sets": 21}, {"sets": True}, {"sets": 1.5}, {"sets": "2"},
    {"reps": -1}, {"reps": 501}, {"reps": False},
    {"source": "voz"}, {"source": None}, {"object": "garfo"}, {"object": "bola", "object_other": "x"},
    {"object": "outro", "object_other": "z" * 41}, {"object": "outro", "object_other": 7},
])
def test_invalid_practice_is_rejected(patch):
    with pytest.raises(AgenticError) as e:
        companion.validate_checkin({"did_activity": "sim", "practice": {**PRACTICE, **patch}})
    assert e.value.code == "BAD_REQUEST" and "practice" in e.value.message


def test_practice_must_be_object():
    with pytest.raises(AgenticError):
        companion.validate_checkin({"did_activity": "sim", "practice": "bola"})


# ---------- 1.2 agregação ----------
def test_empty_window_has_all_days_and_nulls():
    out = _build()
    assert len(out["days"]) == 14 and out["period"] == {"inicio": "2026-11-26", "fim": "2026-12-09"}
    assert [d["date"] for d in out["days"]] == sorted(d["date"] for d in out["days"])
    assert all(not d["has_data"] and d["did_activity"] is None and d["watch_active_seconds"] is None for d in out["days"])
    assert out["prescribed"] == {"reps_per_session": None, "reps_per_day": None, "sessions_per_week": None, "source": None}
    assert out["by_object"] == [] and out["totals_7d"] == {"reps": 0, "days_practiced": 0, "pain_max": None}
    assert out["adherence"]["atual"] == {"inicio": "2026-12-03", "fim": "2026-12-09", "days_practiced": 0, "days_planned": None}
    assert out["method"] == "dashboard@1.0.0" and len(out["limitations"]) >= 3
    assert len(_build(days=7)["days"]) == 7


def test_day_aggregation_and_best_did():
    cks = [_ck(0, "nao", 6, _pr(0, 0, "manual", None), rid="a", fatigue="leve"),
           _ck(0, "sim", 3, _pr(2, 6, "camera", "colher"), rid="b", fatigue="intenso"),
           _ck(0, "parcial", None, _pr(1, 10, "manual", "outro", "Pente"), rid="c")]
    d = _build(cks)["days"][-1]
    assert d["practice"] == {"camera_reps": 12, "manual_reps": 10, "simulated_reps": 0, "simulated_records": 0, "records": 3, "objects": ["Colher", "Pente"]}
    assert d["did_activity"] == "sim" and d["pain_max"] == 6 and d["fatigue_max"] == "intenso"
    assert d["checkin_ids"] == ["a", "b", "c"] and d["has_data"]


def test_by_object_orders_by_records_and_puts_no_object_last():
    cks = [_ck(5, practice=_pr(2, 7, "camera", "colher"), rid="1"), _ck(3, practice=_pr(2, 8, "manual", "colher"), rid="2"),
           _ck(2, practice=_pr(2, 5, "manual", None), rid="3"), _ck(1, practice=_pr(2, 12, "manual", "bola"), rid="4"),
           _ck(1, practice=_pr(2, 10, "manual", "bola"), rid="5"), _ck(1, practice=_pr(2, 8, "manual", "bola"), rid="6"),
           _ck(0, "nao", practice=_pr(0, 0, "manual", "bola"), rid="7")]  # 0 repetição não entra na média
    bo = _build(cks)["by_object"]
    assert [b["object"] for b in bo] == ["bola", "colher", "sem_objeto"]
    bola, colher, sem = bo
    assert (bola["records"], bola["days"], bola["reps_total"], bola["reps_mean"]) == (3, 1, 60, 20.0)
    assert (colher["records"], colher["days"], colher["reps_total"], colher["camera_records"], colher["reps_mean"]) == (2, 2, 30, 1, 15.0)
    assert sem["label"] == "Sem objeto informado" and sem["checkin_ids"] == ["3"]


def test_timezone_boundary_uses_sao_paulo_day():
    # 01:30Z do dia 9 = 22:30 do dia 8 em São Paulo
    ck = _ck(0, practice=_pr(1, 5, "manual", "bola"), at="2026-12-09T01:30:00Z", rid="x")
    days = {d["date"]: d for d in _build([ck])["days"]}
    assert days["2026-12-08"]["practice"]["manual_reps"] == 5 and days["2026-12-09"]["practice"]["manual_reps"] == 0
    # fora da janela de 14 dias: ignorado
    old = _ck(0, practice=_pr(1, 5, "manual", "bola"), at="2026-11-20T15:00:00Z")
    assert _build([old])["by_object"] == []


def test_camera_watch_prescription_alerts_and_adherence():
    cam = [{"started_at": _utc(1), "cycles_accepted": 8, "cycles_rejected": 2, "evidence_refs": ["e1", "e2"]},
           {"started_at": _utc(1, 18), "cycles_accepted": 0, "cycles_rejected": 3, "evidence_refs": ["e3"]},
           {"started_at": _utc(9), "cycles_accepted": 5, "cycles_rejected": 0, "evidence_refs": ["e4"]}]
    watch = [{"start": _utc(1), "wrist_motion": {"active_seconds": 120}}, {"start": _utc(1, 19), "wrist_motion": {"active_seconds": 30}}]
    esc = [{"record_id": "esc1", "created_at": _utc(2), "state": "aberto", "data": {"summary": "Dor 8.", "urgency": "alta"}},
           {"record_id": "esc2", "created_at": _utc(3), "state": "aberto",
            "data": {"summary": "Dor subiu.", "urgency": "baixa", "source": "safety_sentinel", "checkin_ids": ["c9"]}}]
    finds = [{"finding_id": "f1", "agent": "safety_sentinel", "created_at": _utc(3), "text": "Dor subiu.", "evidence_refs": ["c9"]},
             {"finding_id": "f2", "agent": "safety_sentinel", "created_at": _utc(4), "text": "Cansaço recorrente.", "evidence_refs": ["c1"]},
             {"finding_id": "f3", "agent": "progress_agent", "created_at": _utc(4), "text": "outro", "evidence_refs": []}]
    presc = {"payload": {"target_sets": 2, "target_repetitions": 7, "sessions_per_week": 5}}
    out = _build([_ck(2, practice=_pr(2, 7, "manual", "bola"), rid="p")], cam, watch, esc, finds, presc)
    days = {d["date"]: d for d in out["days"]}
    d1 = days["2026-12-08"]
    assert d1["camera_sessions"] == {"count": 2, "cycles_accepted": 8, "cycles_rejected": 5, "refs": ["e1", "e2", "e3"]}
    assert d1["watch_active_seconds"] == 150 and days["2026-12-07"]["watch_active_seconds"] is None
    assert [a["id"] for a in days["2026-12-07"]["alerts"]] == ["esc1"] and days["2026-12-07"]["alerts"][0]["kind"] == "escalation"
    assert [a["id"] for a in days["2026-12-06"]["alerts"]] == ["esc2"]  # achado do mesmo fato não duplica
    assert [(a["id"], a["kind"], a["agent"]) for a in days["2026-12-05"]["alerts"]] == [("f2", "finding", "safety_sentinel")]
    assert out["prescribed"] == {"reps_per_session": 14, "reps_per_day": 14, "sessions_per_week": 5, "source": "prescrição atual"}
    # atual 03..09: prática no 7 (relato) e no 8 (câmera); anterior 26/11..02/12: câmera no dia 9 atrás... = 30/11
    assert out["adherence"]["atual"] == {"inicio": "2026-12-03", "fim": "2026-12-09", "days_practiced": 2, "days_planned": 5}
    assert out["adherence"]["anterior"]["days_practiced"] == 1
    assert out["totals_7d"] == {"reps": 14, "days_practiced": 2, "pain_max": None}


def test_adherence_previous_week_present_even_with_7_day_window():
    out = _build([_ck(8, practice=_pr(1, 5, "manual", "bola"))], days=7)
    assert len(out["days"]) == 7 and out["adherence"]["anterior"]["days_practiced"] == 1


# ---------- 1.3 rota ----------
def test_dashboard_route_access_and_shape(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _data(c, s, dev)
    c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "sim", "pain": 2, "practice": PRACTICE})
    url = f"/api/agentic/v1/participants/{s['p1_id']}/dashboard"
    r = c.get(url, headers=H(s["t1_tok"]))
    assert r.status_code == 200, r.text
    d = r.json()
    assert len(d["days"]) == 14 and d["method"] == "dashboard@1.0.0"
    today = d["days"][-1]
    assert today["practice"]["camera_reps"] == 12 and today["practice"]["objects"] == ["Colher"]
    assert today["watch_active_seconds"] is not None and today["pain_max"] == 8 and today["alerts"]
    assert [b["object"] for b in d["by_object"]] == ["colher"]
    assert len(c.get(url + "?days=3", headers=H(s["t1_tok"])).json()["days"]) == 7
    assert len(c.get(url + "?days=99", headers=H(s["t1_tok"])).json()["days"]) == 28
    assert c.get(url, headers=H(s["p1_tok"])).status_code == 404  # participante não lê o painel clínico
    assert c.get(url, headers=H(s["t2_tok"])).status_code == 404  # terapeuta sem vínculo
    assert c.get(url).status_code in (401, 403)
    bad = c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "sim", "practice": {**PRACTICE, "sets": 99}})
    assert bad.status_code == 400


# ---------- 1.4 seed ----------
def test_seed_generates_by_object_with_ball_and_spoon(monkeypatch):
    spec = importlib.util.spec_from_file_location("seed_hist", pathlib.Path(__file__).parents[1] / "scripts" / "seed_agentic_history.py")
    seed = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(seed)
    app, c, s, dev = _paired(monkeypatch)
    store = app.state.agentic.store
    seed.seed(store.db, s["p1_id"])
    d = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/dashboard", headers=H(s["t1_tok"])).json()
    by = {b["object"]: b for b in d["by_object"]}
    assert set(by) == {"bola", "colher"} and by["colher"]["camera_records"] == 3 and by["bola"]["records"] == 5
    revised = [a for day in d["days"] for a in day["alerts"] if a["state"] == "revisado"]
    assert len(revised) == 1 and revised[0]["id"].startswith("seed_") and revised[0]["urgency"] == "media"
    assert any(day["watch_active_seconds"] for day in d["days"])
    recs = store.records(s["p1_id"], "checkin", limit=50)
    assert {r["data"]["checkin"]["fatigue"] for r in recs} <= {"leve", "moderado", "intenso"}
    seed.remove(store.db, s["p1_id"])
    assert not [r for r in store.records(s["p1_id"], "escalation") if r["record_id"].startswith("seed_")]
    d2 = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/dashboard", headers=H(s["t1_tok"])).json()
    assert d2["by_object"] == []


def test_seed_supports_two_participants_and_remove_is_scoped(monkeypatch):
    spec = importlib.util.spec_from_file_location("seed_hist2", pathlib.Path(__file__).parents[1] / "scripts" / "seed_agentic_history.py")
    seed = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(seed)
    app, c, s, dev = _paired(monkeypatch)
    store = app.state.agentic.store
    c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "companion", "action": "granted"})
    other = "p_outra_demo"
    store.record_consent(other, "org_x", "companion", "granted")
    seed.seed(store.db, s["p1_id"])
    seed.seed(store.db, other)  # antes colidia em ids e no aparelho sintético
    seed.remove(store.db, other)
    assert store.records(other, "checkin") == []
    assert len(store.records(s["p1_id"], "checkin", limit=50)) >= 9


# ---------- UX-01: origem "simulation" e campo "edited" ----------
def test_simulation_source_is_accepted_and_kept():
    out = companion.validate_checkin({"did_activity": "sim", "practice": {**PRACTICE, "source": "simulation"}})
    assert out["practice"]["source"] == "simulation" and "edited" not in out["practice"]


def test_edited_flag_is_optional_boolean_and_only_for_camera():
    ok = companion.validate_checkin({"did_activity": "sim", "practice": {**PRACTICE, "edited": True}})
    assert ok["practice"]["source"] == "camera" and ok["practice"]["edited"] is True
    off = companion.validate_checkin({"did_activity": "sim", "practice": {**PRACTICE, "edited": False}})
    assert off["practice"]["edited"] is False
    for bad in ({"edited": "sim"}, {"edited": 1}, {"edited": True, "source": "manual"}, {"edited": True, "source": "simulation"}):
        with pytest.raises(AgenticError) as e:
            companion.validate_checkin({"did_activity": "sim", "practice": {**PRACTICE, **bad}})
        assert e.value.code == "BAD_REQUEST" and "practice" in e.value.message


def test_simulation_is_neither_camera_nor_manual_and_stays_out_of_totals_and_objects():
    cks = [
        _ck(0, practice=_pr(2, 6, "camera"), rid="a"),
        _ck(0, practice=_pr(1, 5, "simulation"), rid="b", at=_utc(0, 16)),
        _ck(1, practice=_pr(2, 10, "simulation"), rid="c"),
    ]
    out = _build(cks)
    today = out["days"][-1]["practice"]
    assert today["camera_reps"] == 12 and today["manual_reps"] == 0
    assert today["simulated_reps"] == 5 and today["simulated_records"] == 1 and today["records"] == 1
    yesterday = out["days"][-2]
    assert yesterday["practice"]["simulated_reps"] == 20
    assert yesterday["practice"]["camera_reps"] == 0 and yesterday["practice"]["manual_reps"] == 0
    assert yesterday["has_data"] is True  # o registro existe e fica visível como "simuladas"
    assert out["totals_7d"]["reps"] == 12
    assert [b["object"] for b in out["by_object"]] == ["colher"] and out["by_object"][0]["reps_total"] == 12


def test_simulation_alone_does_not_count_as_practiced_day():
    out = _build([_ck(0, did="sim", practice=_pr(1, 5, "simulation"))])
    assert out["totals_7d"] == {"reps": 0, "days_practiced": 0, "pain_max": None}
    assert out["by_object"] == []
    assert out["days"][-1]["did_activity"] is None
