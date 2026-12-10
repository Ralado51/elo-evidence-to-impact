"""Movement Agent (determinístico): resume as sessões de câmera já gravadas no ledger v3.

Só lê eventos existentes. Ciclo aceito = abertura/fechamento detectado pelo pipeline de
câmera validado no MVP; não significa execução clinicamente correta.
"""
from __future__ import annotations

from collections import defaultdict
from typing import Any
from ..textutil import pl

AGENT = "movement_agent"
VERSION = "1.0.0"
LIMITATIONS = [
    "Ciclo aceito indica abertura e fechamento detectados pela câmera, não qualidade clínica do movimento.",
    "Sessões sem câmera (relato) não têm ciclos medidos.",
]


def summarize(events: list[dict[str, Any]], since: str | None = None) -> dict[str, Any]:
    streams: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for e in events:
        if str(e.get("type", "")).startswith(("session.", "cycle.", "report.")):
            streams[e["stream_id"]].append(e)
    sessions = []
    for sid, evs in streams.items():
        evs.sort(key=lambda e: e.get("seq", 0))
        started = next((e for e in evs if e["type"] == "session.started"), None)
        if started is None:
            continue
        when = started.get("occurred_at")
        if since and when and when < since:
            continue
        accepted = [e for e in evs if e["type"] == "cycle.accepted"]
        rejected = [e for e in evs if e["type"] == "cycle.rejected"]
        done = next((e for e in evs if e["type"] == "session.completed"), None)
        cap = next((e for e in evs if e["type"] == "session.capture_summary"), None)
        report = next((e for e in evs if e["type"] == "report.submitted"), None)
        mode = (started.get("payload") or {}).get("source_mode") or started.get("execution_mode")
        target = (done or {}).get("payload", {}).get("target")
        usable = (cap or {}).get("payload", {}).get("usable_fraction")
        refs = [started["event_id"]] + ([done["event_id"]] if done else [])
        s = {
            "stream_id": sid, "started_at": when, "mode": mode,
            "cycles_accepted": len(accepted), "cycles_rejected": len(rejected),
            "target": target, "completed": done is not None,
            "usable_fraction": usable,
            "report": (report or {}).get("payload"),
            "evidence_refs": refs,
        }
        st = []
        if accepted or rejected:
            tgt = f" de um alvo de {target}" if isinstance(target, int) else ""
            st.append({"kind": "observado", "text": f"A câmera aceitou {pl(len(accepted), "ciclo", "ciclos")}{tgt} e rejeitou {len(rejected)}.",
                       "evidence_refs": refs})
        if isinstance(usable, (int, float)):
            st.append({"kind": "observado", "text": f"{round(100 * usable)}% dos quadros foram utilizáveis.", "evidence_refs": refs})
        if not done:
            st.append({"kind": "desconhecido", "text": "A sessão não foi concluída no registro; não se sabe se a atividade continuou fora da câmera.",
                       "evidence_refs": refs})
        if report:
            st.append({"kind": "relatado", "text": "Há relato do paciente associado a esta sessão.", "evidence_refs": [report["event_id"]]})
        s["statements"] = st
        sessions.append(s)
    sessions.sort(key=lambda s: s["started_at"] or "", reverse=True)
    return {"sessions": sessions, "limitations": LIMITATIONS, "source": "camera", "method": f"{AGENT}@{VERSION}"}
