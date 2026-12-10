"""Progress Agent: comparação descritiva entre a semana atual e a anterior (N1)."""
from datetime import date, datetime, timedelta, timezone

from elo.agentic.agents import progress
from elo.agentic.safety import EvidenceSafetyEngine
from test_agentic_insight import _data
from test_agentic_wearable import _paired

H = lambda t: {"Authorization": f"Bearer {t}"}
TODAY = date(2026, 12, 9)


def _at(days_ago: int, hour: int = 15) -> str:
    d = TODAY - timedelta(days=days_ago)
    # 15h em São Paulo = 18h UTC
    return datetime(d.year, d.month, d.day, hour + 3, tzinfo=timezone.utc).isoformat().replace("+00:00", "Z")


def _cam(days_ago, cycles, sid):
    return {"stream_id": sid, "started_at": _at(days_ago), "cycles_accepted": cycles, "evidence_refs": [f"evt_{sid}"]}


def _ck(days_ago, did, pain, rid):
    return {"record_id": rid, "created_at": _at(days_ago), "data": {"checkin": {"did_activity": did, "pain": pain, "fatigue": None}}}


def _ws(days_ago, active, sid):
    return {"start": _at(days_ago), "wrist_motion": {"active_seconds": active}, "evidence_refs": [f"win_{sid}"]}


def test_periods_are_two_blocks_of_seven_days():
    p = progress.periods(TODAY)
    assert p["atual"] == (date(2026, 12, 3), TODAY)
    assert p["anterior"] == (date(2026, 11, 26), date(2026, 12, 2))


def test_compare_describes_differences_with_evidence_from_both_weeks():
    mov = {"sessions": [_cam(0, 12, "a"), _cam(2, 10, "b"), _cam(5, 8, "c"), _cam(8, 6, "d"), _cam(10, 9, "e"), _cam(30, 99, "velha")]}
    wear = {"sessions": [_ws(1, 120, "w1"), _ws(9, 60, "w2")]}
    cks = [_ck(0, "sim", 2, "chk_1"), _ck(3, "parcial", 3, "chk_2"), _ck(9, "nao", 6, "chk_3"), _ck(11, "sim", 5, "chk_4")]
    out = progress.compare(mov, wear, cks, TODAY)
    m = {x["metric"]: x for x in out["metrics"]}
    assert m["camera_cycles"]["atual"] == 30 and m["camera_cycles"]["anterior"] == 15 and m["camera_cycles"]["direction"] == "maior"
    assert m["camera_days"]["atual"] == 3 and m["camera_days"]["anterior"] == 2
    assert m["watch_active_seconds"]["delta"] == 60
    assert m["checkins_did"]["atual"] == 2 and m["checkins_did"]["anterior"] == 1
    assert m["pain_reported_mean"]["atual"] == 2.5 and m["pain_reported_mean"]["direction"] == "menor"
    # sessão de 30 dias atrás fica fora dos dois períodos
    assert "evt_velha" not in {r for x in out["metrics"] for k in ("atual", "anterior") for r in x["evidence_refs"][k]}
    texts = [s["text"] for s in out["statements"]]
    assert "Ciclos aceitos pela câmera: 30 nesta semana e 15 na anterior (+15)." in texts
    assert any(t.startswith("Dor relatada, média dos check-ins (0 a 10): 2,5 nesta semana e 5,5 na anterior (−3,0)") for t in texts)
    # cada afirmação cita evidência das duas semanas e passa no Safety Engine
    known = {"evt_a", "evt_b", "evt_c", "evt_d", "evt_e", "win_w1", "win_w2", "chk_1", "chk_2", "chk_3", "chk_4"}
    ok, blocked = EvidenceSafetyEngine(None).check_statements(out["statements"], known)
    assert blocked == [] and len(ok) == len(out["statements"])
    # descritivo: nenhuma palavra de interpretação clínica
    joined = " ".join(texts).lower()
    for w in ("melhor", "pior", "evolu", "progrediu", "recupera"):
        assert w not in joined


def test_compare_without_previous_week_is_unknown_not_zero():
    mov = {"sessions": [_cam(1, 10, "a")]}
    out = progress.compare(mov, {"sessions": []}, [], TODAY)
    assert out["metrics"] == []
    kinds = {s["kind"] for s in out["statements"]}
    assert kinds == {"desconhecido"}
    assert any("não há base para comparar" in s["text"] for s in out["statements"])


def test_progress_endpoint_access_reuse_and_trail(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _data(c, s, dev)
    url = f"/api/agentic/v1/participants/{s['p1_id']}/progress"
    r = c.get(url, headers=H(s["t1_tok"]))
    assert r.status_code == 200
    d = r.json()
    assert d["method"] == "progress_agent@1.0.0" and set(d["periods"]) == {"atual", "anterior"}
    # só há dados desta semana: nada é comparado, tudo fica explícito como desconhecido
    assert d["metrics"] == [] and d["blocked_claims"] == []
    assert all(st["kind"] == "desconhecido" for st in d["statements"])
    assert d["limitations"]
    # mesmos dados → reaproveita a execução
    again = c.get(url, headers=H(s["t1_tok"])).json()
    assert again.get("reused") is True and again["run_id"] == d["run_id"]
    # participante e terapeuta sem vínculo não acessam
    assert c.get(url, headers=H(s["p1_tok"])).status_code == 404
    assert c.get(url, headers=H(s["t2_tok"])).status_code == 404
    runs = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/agent-runs", headers=H(s["t1_tok"])).json()["runs"]
    pr = [x for x in runs if x["agent"] == "progress_agent" and x["trigger"].startswith("read:")]  # as do enxame têm trigger event:
    assert len(pr) == 1 and pr[0]["action"] == "progress.compare" and pr[0]["level"] == "N1"


def test_synthetic_history_seed_enables_weekly_comparison(monkeypatch):
    import importlib.util, pathlib
    spec = importlib.util.spec_from_file_location("seed_hist", pathlib.Path(__file__).parents[1] / "scripts" / "seed_agentic_history.py")
    seed = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(seed)
    app, c, s, dev = _paired(monkeypatch)
    _data(c, s, dev)
    store = app.state.agentic.store
    ck, win = seed.seed(store.db, s["p1_id"])
    assert ck == 9 and win > 0
    d = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/progress", headers=H(s["t1_tok"])).json()
    m = {x["metric"]: x for x in d["metrics"]}
    assert {"checkins", "checkins_did", "pain_reported_mean", "watch_sessions", "watch_active_seconds"} <= set(m)
    assert d["blocked_claims"] == [] and all(st["evidence_refs"] for st in d["statements"] if st["kind"] != "desconhecido")
    # remover deixa só os dados reais da demo
    seed.remove(store.db, s["p1_id"])
    d2 = c.get(f"/api/agentic/v1/participants/{s['p1_id']}/progress", headers=H(s["t1_tok"])).json()
    assert d2["metrics"] == []
