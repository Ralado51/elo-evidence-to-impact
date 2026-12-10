"""Enxame de agentes: barramento de eventos, quadro compartilhado e freios.

Muitos agentes, um só portão:
- cada agente declara num MANIFESTO os eventos que escuta, o que produz, a ação que executa,
  o nível de autonomia (N0–N2) e o orçamento; N3 continua sendo da terapeuta;
- os agentes não conversam entre si: publicam ACHADOS tipados, com evidência, num QUADRO
  (blackboard) e emitem EVENTOS que acordam outros agentes;
- todo achado passa pelo Evidence & Safety Engine antes de ir ao quadro;
- todo evento carrega a cadeia de causa (raiz, pai, profundidade): é o rastreio em grafo;
- freios: profundidade máxima, nenhum agente acorda a si mesmo, orçamento por hora,
  intervalo mínimo entre execuções e botão de desligar por agente e organização.
O despacho é síncrono e em largura (sem recursão): suficiente para a demo e um piloto.
"""
from __future__ import annotations

import json
from collections import deque
from datetime import timedelta
from typing import Any, Callable

from .store import iso, new_id, now_utc, parse_iso

MAX_DEPTH = 4

SCHEMA = """
CREATE TABLE IF NOT EXISTS ag_events (
  event_id TEXT PRIMARY KEY, participant_id TEXT NOT NULL, type TEXT NOT NULL,
  payload TEXT NOT NULL, source TEXT NOT NULL, cause_event_id TEXT, root_event_id TEXT NOT NULL,
  depth INTEGER NOT NULL, dispatch TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ag_ev_p ON ag_events (participant_id, created_at);
CREATE INDEX IF NOT EXISTS ag_ev_root ON ag_events (root_event_id);
CREATE TABLE IF NOT EXISTS ag_findings (
  finding_id TEXT PRIMARY KEY, participant_id TEXT NOT NULL, agent TEXT NOT NULL, topic TEXT NOT NULL,
  kind TEXT NOT NULL, text TEXT NOT NULL, evidence_refs TEXT NOT NULL, event_id TEXT, run_id TEXT,
  superseded INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ag_fd_p ON ag_findings (participant_id, superseded, created_at);
CREATE TABLE IF NOT EXISTS ag_agent_switches (
  org_id TEXT NOT NULL, agent TEXT NOT NULL, enabled INTEGER NOT NULL, changed_by TEXT, changed_at TEXT NOT NULL,
  PRIMARY KEY (org_id, agent)
);
"""

# Manifesto: o contrato de cada agente com o enxame.
MANIFEST: dict[str, dict[str, Any]] = {
    "wearable_agent": {
        "title": "Wearable", "icon": "agent.wearable", "level": "N0", "action": "wearable.summarize",
        "listens": ["wearable.batch_received"], "emits": ["wearable.session_summarized"],
        "budget_per_hour": 120, "cooldown_s": 45,
        "does": "Resume a sessão do relógio (cobertura, movimento do punho, frequência cardíaca).",
    },
    "movement_agent": {
        "title": "Movement", "icon": "agent.movement", "level": "N0", "action": "movement.summarize",
        "listens": ["camera.sessions_changed"], "emits": [],
        "budget_per_hour": 60, "cooldown_s": 0,
        "does": "Resume as sessões de câmera gravadas no núcleo v3.",
    },
    "data_quality_agent": {
        "title": "Qualidade de dados", "icon": "device.scan", "level": "N0", "action": "quality.assess",
        "listens": ["wearable.session_summarized", "camera.sessions_changed"], "emits": ["quality.issue"],
        "budget_per_hour": 60, "cooldown_s": 30,
        "does": "Aponta dado ruim (relógio fora do punho, FC falhando, lacunas, câmera com poucos quadros úteis) antes que alguém conclua algo dele.",
    },
    "progress_agent": {
        "title": "Progress", "icon": "agent.progress", "level": "N1", "action": "progress.compare",
        "listens": ["wearable.session_summarized", "checkin.received", "camera.sessions_changed"], "emits": ["progress.updated"],
        "budget_per_hour": 30, "cooldown_s": 60,
        "does": "Compara esta semana com a anterior (só contagens e relato) e descreve a rotina: em quantos dias e em que período do dia há registros.",
    },
    "safety_sentinel": {
        "title": "Sentinela", "icon": "safety.alert", "level": "N2", "action": "sentinel.escalate",
        "listens": ["checkin.received"], "emits": ["escalation.opened"],
        "budget_per_hour": 20, "cooldown_s": 0,
        "does": "Olha a sequência de check-ins, não um só: dor relatada subindo, 3 relatos seguidos sem a atividade ou cansaço recorrente. Abre encaminhamento para a terapeuta.",
    },
    "critic_agent": {
        "title": "Crítico", "icon": "evidence.lookup", "level": "N1", "action": "critic.review",
        "listens": ["insight.drafted"], "emits": ["insight.criticized"],
        "budget_per_hour": 30, "cooldown_s": 0,
        "does": "Procura evidência contrária no rascunho do Insight e transforma conflitos em perguntas para a terapeuta. Nunca apaga frases.",
    },
    "session_prep_agent": {
        "title": "Preparo de sessão", "icon": "nav.plan", "level": "N1", "action": "prep.brief",
        "listens": ["progress.updated", "quality.issue", "escalation.opened", "insight.criticized"], "emits": ["brief.updated"],
        "budget_per_hour": 30, "cooldown_s": 20,
        "does": "Junta os achados do quadro num resumo de um minuto para abrir antes do atendimento.",
    },
}
# Agentes acionados fora do barramento (pedido direto), listados para a visão do enxame.
DIRECT_AGENTS = {
    "patient_companion": {"title": "Companion", "icon": "agent.companion", "level": "N2", "action": "companion.checkin",
                          "listens": ["(pedido da paciente)"], "emits": ["checkin.received"],
                          "does": "Responde o check-in, pausa a atividade e encaminha quando há sinal de alerta."},
    "clinical_insight_agent": {"title": "Clinical Insight", "icon": "agent.insight", "level": "N1", "action": "insight.draft",
                               "listens": ["(pedido da terapeuta)"], "emits": ["insight.drafted"],
                               "does": "Prepara o rascunho da síntese entre sessões."},
}

Handler = Callable[[dict[str, Any], dict[str, Any]], dict[str, Any]]


class Swarm:
    def __init__(self, store, safety, orch) -> None:
        self.store, self.safety, self.orch = store, safety, orch
        self.handlers: dict[str, tuple[str, Handler]] = {}  # agent -> (version, handler)
        with store.lock:
            store.db.executescript(SCHEMA)
            store.db.commit()

    def register(self, agent: str, version: str, handler: Handler) -> None:
        assert agent in MANIFEST, agent
        self.handlers[agent] = (version, handler)

    # ---------- botão de desligar ----------
    def enabled(self, org_id: str, agent: str) -> bool:
        with self.store.lock:
            row = self.store.db.execute("SELECT enabled FROM ag_agent_switches WHERE org_id=? AND agent=?", (org_id, agent)).fetchone()
        return True if row is None else bool(row["enabled"])

    def set_enabled(self, org_id: str, agent: str, enabled: bool, by: str) -> None:
        with self.store.lock:
            self.store.db.execute("INSERT OR REPLACE INTO ag_agent_switches (org_id, agent, enabled, changed_by, changed_at) VALUES (?,?,?,?,?)",
                                  (org_id, agent, int(enabled), by, iso(now_utc())))
            self.store.db.commit()

    # ---------- orçamento ----------
    def _recent_runs(self, pid: str, agent: str, seconds: int) -> list[dict[str, Any]]:
        since = iso(now_utc() - timedelta(seconds=seconds))
        with self.store.lock:
            rows = self.store.db.execute(
                "SELECT run_id, started_at, status FROM ag_runs WHERE participant_id=? AND agent=? AND started_at>=? ORDER BY started_at DESC",
                (pid, agent, since)).fetchall()
        return [dict(r) for r in rows]

    # ---------- eventos ----------
    def emit(self, pid: str, org_id: str, type_: str, payload: dict[str, Any], source: str, cause: dict[str, Any] | None = None) -> dict[str, Any]:
        first = self._store_event(pid, type_, payload, source, cause)
        queue = deque([first])
        while queue:
            ev = queue.popleft()
            for nxt in self._dispatch(ev, org_id):
                queue.append(nxt)
        return first

    def _store_event(self, pid, type_, payload, source, cause) -> dict[str, Any]:
        ev = {"event_id": new_id("evt"), "participant_id": pid, "type": type_, "payload": payload, "source": source,
              "cause_event_id": cause["event_id"] if cause else None,
              "root_event_id": cause["root_event_id"] if cause else None,
              "depth": (cause["depth"] + 1) if cause else 0, "dispatch": [], "created_at": iso(now_utc())}
        ev["root_event_id"] = ev["root_event_id"] or ev["event_id"]
        with self.store.lock:
            self.store.db.execute(
                "INSERT INTO ag_events (event_id, participant_id, type, payload, source, cause_event_id, root_event_id, depth, dispatch, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
                (ev["event_id"], pid, type_, json.dumps(payload, sort_keys=True, default=str), source, ev["cause_event_id"],
                 ev["root_event_id"], ev["depth"], "[]", ev["created_at"]))
            self.store.db.commit()
        return ev

    def _dispatch(self, ev: dict[str, Any], org_id: str) -> list[dict[str, Any]]:
        log, follow = [], []
        for agent, spec in MANIFEST.items():
            if ev["type"] not in spec["listens"]:
                continue
            entry = {"agent": agent}
            if agent not in self.handlers:
                entry["status"] = "sem_handler"
            elif ev["source"] == agent:
                entry["status"] = "ignorado_proprio_evento"
            elif ev["depth"] >= MAX_DEPTH:
                entry["status"] = "profundidade_maxima"
            elif not self.enabled(org_id, agent):
                entry["status"] = "desligado"
            elif len(self._recent_runs(ev["participant_id"], agent, 3600)) >= spec["budget_per_hour"]:
                entry["status"] = "orcamento_esgotado"
            elif spec["cooldown_s"] and self._recent_runs(ev["participant_id"], agent, spec["cooldown_s"]):
                entry["status"] = "intervalo_minimo"
            else:
                entry.update(self._run(agent, spec, ev))
                follow += entry.pop("_emits", [])
            log.append(entry)
        with self.store.lock:
            self.store.db.execute("UPDATE ag_events SET dispatch=? WHERE event_id=?", (json.dumps(log, sort_keys=True), ev["event_id"]))
            self.store.db.commit()
        out = []
        for type_, payload in follow:
            out.append(self._store_event(ev["participant_id"], type_, payload, payload.pop("_source"), ev))
        return out

    def _run(self, agent: str, spec: dict[str, Any], ev: dict[str, Any]) -> dict[str, Any]:
        version, handler = self.handlers[agent]
        pid = ev["participant_id"]
        holder: dict[str, Any] = {}

        def work() -> dict[str, Any]:
            res = handler(ev, {"participant_id": pid}) or {}
            known = set(res.get("evidence_ids", []))
            ok, blocked = self.safety.check_statements(res.get("findings", []), known)
            holder["ok"], holder["emits"] = ok, res.get("emits", [])
            return {"findings": ok, "blocked_claims": blocked, "note": res.get("note"), "event_id": ev["event_id"]}

        try:
            run = self.orch.run(agent=agent, agent_version=version, action=spec["action"], participant_id=pid,
                                trigger=f"event:{ev['type']}:{ev['event_id']}", inputs={"event": ev["type"], "event_id": ev["event_id"]}, fn=work)
        except Exception as exc:  # falha de um agente não derruba o enxame nem a rota que emitiu o evento
            return {"status": "falhou", "error": type(exc).__name__}
        if run["status"] != "succeeded":
            return {"status": "negado", "run_id": run["run_id"], "reasons": run["safety"]["reasons"]}
        topics = {f.get("topic", "geral") for f in holder["ok"]}
        self._post_findings(pid, agent, topics, holder["ok"], ev["event_id"], run["run_id"])
        emits = []
        for type_, payload in holder["emits"]:
            if type_ in spec["emits"]:  # um agente só emite o que declarou no manifesto
                emits.append((type_, {**payload, "_source": agent}))
        return {"status": "executou", "run_id": run["run_id"], "findings": len(holder["ok"]),
                "blocked": len(run["output"]["blocked_claims"]), "emitted": [t for t, _ in emits], "_emits": emits}

    # ---------- quadro ----------
    def _post_findings(self, pid, agent, topics, findings, event_id, run_id) -> None:
        ts = iso(now_utc())
        with self.store.lock:
            for t in topics:
                self.store.db.execute("UPDATE ag_findings SET superseded=1 WHERE participant_id=? AND agent=? AND topic=? AND superseded=0", (pid, agent, t))
            for f in findings:
                self.store.db.execute(
                    "INSERT INTO ag_findings (finding_id, participant_id, agent, topic, kind, text, evidence_refs, event_id, run_id, superseded, created_at) VALUES (?,?,?,?,?,?,?,?,?,0,?)",
                    (new_id("fnd"), pid, agent, f.get("topic", "geral"), f["kind"], f["text"], json.dumps(f.get("evidence_refs", [])), event_id, run_id, ts))
            self.store.db.commit()

    def board(self, pid: str) -> list[dict[str, Any]]:
        with self.store.lock:
            rows = self.store.db.execute("SELECT * FROM ag_findings WHERE participant_id=? AND superseded=0 ORDER BY created_at DESC, rowid", (pid,)).fetchall()
        return [{**dict(r), "evidence_refs": json.loads(r["evidence_refs"])} for r in rows]

    def events(self, pid: str, limit: int = 40) -> list[dict[str, Any]]:
        with self.store.lock:
            rows = self.store.db.execute("SELECT * FROM ag_events WHERE participant_id=? ORDER BY created_at DESC, rowid DESC LIMIT ?", (pid, limit)).fetchall()
        return [self._ev(r) for r in rows]

    def chain(self, pid: str, root_event_id: str) -> list[dict[str, Any]]:
        with self.store.lock:
            rows = self.store.db.execute("SELECT * FROM ag_events WHERE participant_id=? AND root_event_id=? ORDER BY depth, created_at, rowid", (pid, root_event_id)).fetchall()
        return [self._ev(r) for r in rows]

    def get_event(self, event_id: str) -> dict[str, Any] | None:
        with self.store.lock:
            r = self.store.db.execute("SELECT * FROM ag_events WHERE event_id=?", (event_id,)).fetchone()
        return self._ev(r) if r else None

    @staticmethod
    def _ev(r) -> dict[str, Any]:
        d = dict(r)
        d["payload"], d["dispatch"] = json.loads(d["payload"]), json.loads(d["dispatch"])
        return d

    def usage(self, pid: str, agent: str) -> dict[str, Any]:
        runs = self._recent_runs(pid, agent, 3600)
        return {"runs_last_hour": len(runs), "last_run_at": runs[0]["started_at"] if runs else None}


def age_seconds(ts: str) -> float:
    return (now_utc() - parse_iso(ts)).total_seconds()
