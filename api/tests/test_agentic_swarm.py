"""Enxame: eventos com cadeia de causa, quadro com evidência, freios e bancada com pacientes sintéticos."""
from datetime import datetime, timedelta, timezone

from elo.agentic import swarm as swarm_mod
from elo.agentic.agents import specialists
from test_agentic_wearable import _paired, _win

H = lambda t: {"Authorization": f"Bearer {t}"}
B = "/api/agentic/v1"


def _companion(c, s):
    c.post(f"{B}/me/consents", headers=H(s["p1_tok"]), json={"purpose": "companion", "action": "granted"})


def _checkin(c, s, pain, did="sim"):
    r = c.post(f"{B}/me/checkins", headers=H(s["p1_tok"]), json={"did_activity": did, "pain": pain})
    assert r.status_code == 200, r.text
    return r.json()


def _view(c, s):
    r = c.get(f"{B}/participants/{s['p1_id']}/swarm", headers=H(s["t1_tok"]))
    assert r.status_code == 200, r.text
    return r.json()


def _batch(c, dev, sid, n=12, **kw):
    t0 = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(minutes=3)
    r = c.post(f"{B}/wearable/batches", headers=H(dev), json={"device_session_id": sid, "windows": [_win(t0 + timedelta(seconds=5 * i), **kw) for i in range(n)]})
    assert r.status_code == 200, r.text


# ---------- bancada: pacientes sintéticos ----------

def test_persona_dor_em_subida_aciona_sentinela_e_preparo(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)
    for p in (1, 2, 3):  # cada check-in sozinho é tranquilo; a sequência não
        _checkin(c, s, p)
    v = _view(c, s)
    evs = {e["type"]: e for e in v["events"]}
    assert "escalation.opened" in evs and "brief.updated" in evs
    opened = evs["escalation.opened"]
    root = c.get(f"{B}/participants/{s['p1_id']}/swarm/chains/{opened['root_event_id']}", headers=H(s["t1_tok"])).json()["events"]
    assert [e["type"] for e in root][:2] == ["checkin.received", "escalation.opened"]
    assert root[0]["source"] == "patient_companion" and root[1]["source"] == "safety_sentinel" and root[1]["depth"] == 1
    # encaminhamento visível para a terapeuta, urgência baixa, origem rastreável
    comp = c.get(f"{B}/participants/{s['p1_id']}/companion", headers=H(s["t1_tok"])).json()
    sent = [e for e in comp["escalations"] if e["data"].get("source") == "safety_sentinel"]
    assert len(sent) == 1 and sent[0]["data"]["urgency"] == "baixa" and sent[0]["state"] == "aberto"
    assert sent[0]["data"]["flags"] == ["dor_relatada_em_subida"] and "(1, 2, 3)" in sent[0]["data"]["summary"]
    # o Companion sozinho não encaminhou nada (dores baixas)
    assert all(e["data"].get("source") == "safety_sentinel" for e in comp["escalations"])
    # próximo check-in que continua o padrão não duplica o encaminhamento
    _checkin(c, s, 3)
    comp = c.get(f"{B}/participants/{s['p1_id']}/companion", headers=H(s["t1_tok"])).json()
    assert len([e for e in comp["escalations"] if e["data"].get("source") == "safety_sentinel"]) == 1
    # quadro: achado do sentinela com evidência; preparo de sessão com o encaminhamento
    board = _view(c, s)["board"]
    alert = [f for f in board if f["agent"] == "safety_sentinel"]
    assert alert and alert[0]["evidence_refs"] and alert[0]["topic"] == "alerta"
    brief = _view(c, s)["brief"]
    assert brief and any("encaminhamento" in l["text"] for l in brief["data"]["lines"])


def test_persona_sem_atividade_relatada_tres_vezes(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)
    for _ in range(3):
        _checkin(c, s, 1, did="nao")
    comp = c.get(f"{B}/participants/{s['p1_id']}/companion", headers=H(s["t1_tok"])).json()
    sent = [e for e in comp["escalations"] if e["data"].get("source") == "safety_sentinel"]
    assert len(sent) == 1 and sent[0]["data"]["flags"] == ["sem_atividade_relatada"]


def test_persona_estavel_nao_gera_alerta(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)
    for p in (2, 1, 2):
        _checkin(c, s, p)
    v = _view(c, s)
    assert not [e for e in v["events"] if e["type"] == "escalation.opened"]
    disp = {d["agent"]: d["status"] for e in v["events"] if e["type"] == "checkin.received" for d in e["dispatch"]}
    assert disp["safety_sentinel"] == "executou"


def test_persona_relogio_com_falhas_vira_limitacao_no_quadro(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _batch(c, dev, "sess-frouxo", n=10, hr=400)  # FC implausível em todas as janelas
    v = _view(c, s)
    types = [e["type"] for e in v["events"]]
    assert "wearable.batch_received" in types and "wearable.session_summarized" in types and "quality.issue" in types
    q = [f for f in v["board"] if f["agent"] == "data_quality_agent"]
    assert q and all(f["kind"] == "limitacao" for f in q) and all(f["evidence_refs"] for f in q)
    assert any("frequência cardíaca" in f["text"] for f in q)
    # rastreio: relógio → wearable → qualidade → preparo
    root = next(e for e in v["events"] if e["type"] == "wearable.batch_received")["root_event_id"]
    chain = c.get(f"{B}/participants/{s['p1_id']}/swarm/chains/{root}", headers=H(s["t1_tok"])).json()["events"]
    assert chain[0]["source"] == "relógio" and max(e["depth"] for e in chain) >= 2
    assert all(e["depth"] <= swarm_mod.MAX_DEPTH for e in chain)


# ---------- crítico ----------

def test_critico_anota_rascunho_sem_apagar_frases(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)
    _batch(c, dev, "sess-c", n=10, hr=400)
    for _ in range(3):
        _checkin(c, s, 1)
    d = c.post(f"{B}/participants/{s['p1_id']}/insights/draft", headers=H(s["t1_tok"])).json()
    crit = d["data"]["critic"]
    assert crit["method"].startswith("critic_agent@")
    texts = " ".join(x["text"] for x in crit["conflicts"])
    assert "relatam a atividade feita" in texts  # 3 relatos x 1 sessão do relógio
    assert d["data"]["statements"], "o crítico não remove frases"
    assert d["state"] == "rascunho"
    ev = [e for e in _view(c, s)["events"] if e["type"] == "insight.criticized"]
    assert ev and ev[0]["source"] == "critic_agent"


# ---------- freios ----------

def test_botao_de_desligar_e_permissoes(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)
    url = f"{B}/swarm/agents/safety_sentinel/switch"
    assert c.post(url, headers=H(s["p1_tok"]), json={"enabled": False}).status_code == 403
    assert c.post(f"{B}/swarm/agents/inexistente/switch", headers=H(s["t1_tok"]), json={"enabled": False}).status_code == 404
    assert c.post(url, headers=H(s["t1_tok"]), json={"enabled": "nao"}).status_code == 400
    assert c.post(url, headers=H(s["t1_tok"]), json={"enabled": False}).json()["enabled"] is False
    for p in (1, 2, 3):
        _checkin(c, s, p)
    v = _view(c, s)
    assert not [e for e in v["events"] if e["type"] == "escalation.opened"]
    assert {d["status"] for e in v["events"] if e["type"] == "checkin.received" for d in e["dispatch"] if d["agent"] == "safety_sentinel"} == {"desligado"}
    assert next(a for a in v["agents"] if a["agent"] == "safety_sentinel")["enabled"] is False
    # visão do enxame é só da terapeuta vinculada
    assert c.get(f"{B}/participants/{s['p1_id']}/swarm", headers=H(s["p1_tok"])).status_code == 404
    assert c.get(f"{B}/participants/{s['p1_id']}/swarm", headers=H(s["t2_tok"])).status_code == 404


def test_orcamento_e_profundidade(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)
    monkeypatch.setitem(swarm_mod.MANIFEST["progress_agent"], "budget_per_hour", 1)
    monkeypatch.setitem(swarm_mod.MANIFEST["progress_agent"], "cooldown_s", 0)
    _checkin(c, s, 1)
    _checkin(c, s, 2)
    st = [d["status"] for e in reversed(_view(c, s)["events"]) if e["type"] == "checkin.received" for d in e["dispatch"] if d["agent"] == "progress_agent"]
    assert st == ["executou", "orcamento_esgotado"]
    sw = app.state.agentic.swarm
    deep = sw._store_event(s["p1_id"], "progress.updated", {}, "progress_agent", {"event_id": "evt_x", "root_event_id": "evt_x", "depth": swarm_mod.MAX_DEPTH - 1})
    assert deep["depth"] == swarm_mod.MAX_DEPTH
    sw._dispatch(deep, "o_x")
    assert [d["status"] for d in sw.get_event(deep["event_id"])["dispatch"]] == ["profundidade_maxima"]


def test_agente_nao_acorda_a_si_mesmo_e_so_emite_o_declarado(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    sw = app.state.agentic.swarm
    ev = sw._store_event(s["p1_id"], "quality.issue", {}, "session_prep_agent", None)
    sw._dispatch(ev, "o_x")
    d = sw.get_event(ev["event_id"])["dispatch"]
    assert [x["status"] for x in d if x["agent"] == "session_prep_agent"] == ["ignorado_proprio_evento"]


def test_achado_com_alegacao_clinica_e_bloqueado_e_nao_vai_ao_quadro(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)

    def bad(*a, **k):
        return [{"kind": "observado", "topic": "rotina", "text": "A paciente apresentou melhora funcional na rotina.", "evidence_refs": []},
                {"kind": "observado", "topic": "rotina", "text": "Registros frequentes.", "evidence_refs": ["inventada"]}]
    monkeypatch.setattr(specialists, "adherence", bad)
    _checkin(c, s, 1)
    v = _view(c, s)
    assert not [f for f in v["board"] if f["topic"] == "rotina"]
    assert [f for f in v["board"] if f["agent"] == "progress_agent" and f["topic"] == "progresso"], "o resto do Progress segue no quadro"
    run = next(r for r in c.get(f"{B}/participants/{s['p1_id']}/agent-runs", headers=H(s["t1_tok"])).json()["runs"] if r["agent"] == "progress_agent" and r["trigger"].startswith("event:"))
    reasons = " ".join(x for b in run["output"]["blocked_claims"] for x in b["blocked_reasons"])
    assert "melhora" in reasons and "inexistente" in reasons


def test_manifesto_e_politica_coerentes(monkeypatch):
    from elo.agentic.safety import ACTIONS, AGENT_GRANTS
    for agent, spec in swarm_mod.MANIFEST.items():
        assert spec["action"] in AGENT_GRANTS[agent], agent
        assert ACTIONS[spec["action"]]["level"] == spec["level"], agent
        assert spec["level"] != "N3"
    app, c, s, dev = _paired(monkeypatch)
    m = c.get(f"{B}/swarm/manifest", headers=H(s["t1_tok"])).json()
    assert len(m["agents"]) == 7 and len(m["direct"]) == 2 and "um só portão" in m["rule"]


def test_rotina_faz_parte_do_progress(monkeypatch):
    app, c, s, dev = _paired(monkeypatch)
    _companion(c, s)
    _checkin(c, s, 1)
    v = _view(c, s)
    assert "adherence_agent" not in {a["agent"] for a in v["agents"]}
    rot = [f for f in v["board"] if f["topic"] == "rotina"]
    assert rot and {f["agent"] for f in rot} == {"progress_agent"} and rot[0]["evidence_refs"]
