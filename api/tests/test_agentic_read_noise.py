"""Leituras da terapeuta (GET) não podem sujar a trilha de execuções quando nada mudou desde a última."""
from collections import Counter

from test_agentic_wearable import _paired
from test_v3_prescriptions import _make_seeded_app, _valid_rx_draft

H = lambda t: {"Authorization": f"Bearer {t}"}
BASE = "/api/agentic/v1/participants"
READS = ["wearable/summary", "movement/summary", "progress", "dashboard", "companion", "swarm", "insights"]


def _runs(c, s):
    return c.get(f"{BASE}/{s['p1_id']}/agent-runs", headers=H(s["t1_tok"])).json()["runs"]


def _read_all(c, s, times=5):
    for _ in range(times):
        for path in READS:
            r = c.get(f"{BASE}/{s['p1_id']}/{path}", headers=H(s["t1_tok"]))
            assert r.status_code == 200, (path, r.text)


def test_same_reads_five_times_write_at_most_one_run_per_action(monkeypatch):
    app, c, s, _dev = _paired(monkeypatch)
    _read_all(c, s, times=5)
    n = Counter((r["agent"], r["action"]) for r in _runs(c, s))
    assert n[("wearable_agent", "wearable.summarize")] <= 1, n
    assert n[("movement_agent", "movement.summarize")] <= 1, n
    assert n[("progress_agent", "progress.compare")] <= 1, n
    before = len(_runs(c, s))
    _read_all(c, s, times=3)
    assert len(_runs(c, s)) == before  # nada mudou: nenhuma execução nova, de nenhuma leitura


def test_reads_without_wearable_consent_write_no_run_and_say_so(monkeypatch):
    app, c, s = _make_seeded_app(monkeypatch)  # relógio sem consentimento
    first = c.get(f"{BASE}/{s['p1_id']}/wearable/summary", headers=H(s["t1_tok"])).json()
    assert first["state"] == "sem_consentimento" and first["sessions"] == [] and first["run_id"] is None
    assert "consentimento" in first["unavailable"]
    _read_all(c, s, times=5)
    wearable_runs = [r for r in _runs(c, s) if r["agent"] == "wearable_agent"]
    assert wearable_runs == []  # sem consentimento grava 0
    n = Counter((r["agent"], r["action"]) for r in _runs(c, s))
    assert n[("movement_agent", "movement.summarize")] <= 1 and n[("progress_agent", "progress.compare")] <= 1, n


def test_new_data_or_consent_change_writes_exactly_one_new_run(monkeypatch):
    app, c, s = _make_seeded_app(monkeypatch)
    url = f"{BASE}/{s['p1_id']}/wearable/summary"
    c.get(url, headers=H(s["t1_tok"]))
    assert not [r for r in _runs(c, s) if r["agent"] == "wearable_agent"]
    assert c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "wearable", "action": "granted"}).status_code == 200
    for _ in range(4):
        out = c.get(url, headers=H(s["t1_tok"])).json()
        assert "state" not in out
    assert len([r for r in _runs(c, s) if r["action"] == "wearable.summarize"]) == 1


def test_dashboard_prescribed_uses_the_real_v3_prescription_shape(monkeypatch):
    app, c, s = _make_seeded_app(monkeypatch)
    r = c.post("/api/v3/prescriptions", headers=H(s["t1_tok"]),
               json=_valid_rx_draft(s["p1_id"], target_sets=2, target_repetitions=10, sessions_per_week=3))
    assert r.status_code == 201, r.text
    d = c.get(f"{BASE}/{s['p1_id']}/dashboard", headers=H(s["t1_tok"])).json()
    assert d["prescribed"] == {"reps_per_session": 20, "reps_per_day": 20, "sessions_per_week": 3, "source": "prescrição atual"}
    assert d["adherence"]["atual"]["days_planned"] == 3
    assert d["window_7d"] == {"inicio": d["adherence"]["atual"]["inicio"], "fim": d["adherence"]["atual"]["fim"]}
    # a revisão seguinte do mesmo exercício vira a prescrição atual
    r2 = c.post("/api/v3/prescriptions", headers=H(s["t1_tok"]),
                json=_valid_rx_draft(s["p1_id"], target_sets=3, target_repetitions=8, sessions_per_week=4))
    assert r2.status_code == 201 and r2.json()["revision"] == 2, r2.text
    d2 = c.get(f"{BASE}/{s['p1_id']}/dashboard", headers=H(s["t1_tok"])).json()
    assert d2["prescribed"]["reps_per_session"] == 24 and d2["prescribed"]["sessions_per_week"] == 4


def test_swarm_exposes_current_windows_and_brief_records_its_day(monkeypatch):
    from datetime import datetime, timedelta, timezone
    app, c, s, _dev = _paired(monkeypatch)
    c.post("/api/agentic/v1/me/consents", headers=H(s["p1_tok"]), json={"purpose": "companion", "action": "granted"})
    for pain in (1, 2, 3):
        assert c.post("/api/agentic/v1/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": "sim", "pain": pain}).status_code == 200
    v = c.get(f"{BASE}/{s['p1_id']}/swarm", headers=H(s["t1_tok"])).json()
    today = datetime.now(timezone(timedelta(hours=-3))).date()
    assert v["windows"]["atual"] == {"inicio": (today - timedelta(days=6)).isoformat(), "fim": today.isoformat()}
    assert v["windows"]["anterior"]["fim"] == (today - timedelta(days=7)).isoformat()
    assert v["brief"]["data"]["built_for_day"] == today.isoformat()


def test_brief_lines_carry_the_window_of_their_numbers():
    from elo.agentic.agents import specialists
    board = [
        {"topic": "progresso", "agent": "progress_agent", "kind": "observado", "text": "Mais ciclos.", "evidence_refs": ["a"], "created_at": "2026-12-09T15:00:00Z"},
        {"topic": "rotina", "agent": "progress_agent", "kind": "observado", "text": "Registros em 5 dos últimos 14 dias.", "evidence_refs": ["a"], "created_at": "2026-12-09T15:00:00Z"},
    ]
    lines = specialists.brief(board, [])
    prog = next(l for l in lines if l["text"] == "Mais ciclos.")
    assert prog["window"] == {"inicio": "2026-12-03", "fim": "2026-12-09", "anterior_inicio": "2026-11-26", "anterior_fim": "2026-12-02"}
    rot = next(l for l in lines if l["text"].startswith("Registros"))
    assert rot["window"] == {"inicio": "2026-11-26", "fim": "2026-12-09"}


def test_agent_texts_use_correct_plurals():
    from elo.agentic.agents import companion, specialists
    from elo.agentic.textutil import pl
    assert pl(1, "ciclo", "ciclos") == "1 ciclo" and pl(0, "ciclo", "ciclos") == "0 ciclos" and pl(2, "item", "itens") == "2 itens"
    one = companion.reminder_text({"payload": {"target_sets": 1, "target_repetitions": 1, "sessions_per_week": 1, "side": "right"}})["text"]
    assert "1 série de 1 repetição" in one and "1 vez por semana" in one
    many = companion.reminder_text({"payload": {"target_sets": 2, "target_repetitions": 10, "sessions_per_week": 3, "side": "right"}})["text"]
    assert "2 séries de 10 repetições" in many and "3 vezes por semana" in many
    lines = specialists.brief([], [{"data": {"summary": "x", "checkin_ids": ["c"]}}])
    assert lines[0]["text"].startswith("1 encaminhamento aberto;")
