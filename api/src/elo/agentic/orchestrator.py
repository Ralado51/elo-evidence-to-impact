"""Agent Orchestrator: seleciona o agente, aplica a política e registra a trilha."""
from __future__ import annotations

import hashlib
import json
from typing import Any, Callable

from .safety import EvidenceSafetyEngine
from .store import AgenticStore, iso, new_id, now_utc


class Orchestrator:
    def __init__(self, store: AgenticStore, safety: EvidenceSafetyEngine) -> None:
        self.store = store
        self.safety = safety

    def run(
        self,
        *,
        agent: str,
        agent_version: str,
        action: str,
        participant_id: str | None,
        trigger: str,
        inputs: dict[str, Any],
        fn: Callable[[], Any],
    ) -> dict[str, Any]:
        verdict = self.safety.authorize_action(agent, action, participant_id)
        run_id = new_id("run")
        digest = hashlib.sha256(json.dumps(inputs, sort_keys=True, default=str).encode()).hexdigest()[:16]
        self.store.start_run({
            "run_id": run_id, "participant_id": participant_id, "agent": agent, "agent_version": agent_version,
            "action": action, "level": verdict.level, "trigger": trigger,
            "inputs": {"summary": inputs, "sha256_16": digest}, "safety": verdict.as_dict(),
            "status": "running" if verdict.allowed else "denied", "started_at": iso(now_utc()),
        })
        if not verdict.allowed:
            self.store.finish_run(run_id, "denied", None, verdict.as_dict())
            return {"run_id": run_id, "status": "denied", "safety": verdict.as_dict(), "output": None}
        try:
            output = fn()
        except Exception as exc:  # falha visível e registrada, nunca silenciosa
            self.store.finish_run(run_id, "failed", {"error": type(exc).__name__, "message": str(exc)[:300]}, verdict.as_dict())
            raise
        self.store.finish_run(run_id, "succeeded", output, verdict.as_dict())
        return {"run_id": run_id, "status": "succeeded", "safety": verdict.as_dict(), "output": output}
