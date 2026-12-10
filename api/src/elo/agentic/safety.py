"""Evidence & Safety Engine: governança determinística e independente dos agentes.

Autonomia é concedida por TIPO DE AÇÃO (visão v0.1, seção 7), não por agente:
  N0 observar e organizar · N1 analisar e preparar (rascunho)
  N2 ação operacional delimitada (pré-autorizada) · N3 decisão clínica (NUNCA agente)
Os nomes N0–N3 evitam colisão com "regras A2" do código e A01/A02 da auditoria.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any

from .errors import AgenticError

N0, N1, N2, N3 = "N0", "N1", "N2", "N3"

ACTIONS: dict[str, dict[str, Any]] = {
    "wearable.normalize": {"level": N0, "consent": "wearable"},
    "wearable.summarize": {"level": N0, "consent": "wearable"},
    "movement.summarize": {"level": N0, "consent": None},
    "progress.compare": {"level": N1, "consent": None},
    "insight.draft": {"level": N1, "consent": None},
    # enxame
    "quality.assess": {"level": N0, "consent": None},
    "critic.review": {"level": N1, "consent": None},
    "prep.brief": {"level": N1, "consent": None},
    "sentinel.escalate": {"level": N2, "consent": None},  # encaminhar para a terapeuta é regra de segurança
    "companion.reminder": {"level": N2, "consent": "companion"},
    "companion.checkin": {"level": N2, "consent": "companion"},
    "companion.pause_activity": {"level": N2, "consent": None},  # regra de segurança: sempre pode pausar
    "companion.escalate": {"level": N2, "consent": None},
    # N3: existem só para serem negadas e registradas
    "plan.change": {"level": N3, "consent": None},
    "clinical.diagnose": {"level": N3, "consent": None},
    "insight.publish": {"level": N3, "consent": None},  # publicação exige a terapeuta
}

AGENT_GRANTS: dict[str, set[str]] = {
    "wearable_agent": {"wearable.normalize", "wearable.summarize"},
    "movement_agent": {"movement.summarize"},
    "progress_agent": {"progress.compare"},
    "clinical_insight_agent": {"insight.draft"},
    "patient_companion": {"companion.reminder", "companion.checkin", "companion.pause_activity", "companion.escalate"},
    "data_quality_agent": {"quality.assess"},
    "critic_agent": {"critic.review"},
    "session_prep_agent": {"prep.brief"},
    "safety_sentinel": {"sentinel.escalate"},
}

# Afirmações que nenhum agente pode emitir (regra de interpretação, seção 5 e 9).
BLOCKED_CLAIM_PATTERNS: list[tuple[str, str]] = [
    (r"\bdiagn[oó]stic", "diagnóstico é decisão clínica (N3)"),
    (r"\bprogn[oó]stic", "prognóstico é decisão clínica (N3)"),
    (r"\b(melhor(a|ou|ia)|pior(a|ou|ia))\b.{0,40}\b(cl[ií]nic|funcional|recupera)", "melhora/piora clínica exige método validado"),
    (r"\b(recuperad[oa]|curad[oa]|reabilitad[oa])\b", "conclusão de recuperação não é permitida"),
    (r"\bindepend[eê]ncia funcional\b", "independência funcional não é observável pelos sensores"),
    (r"\b(aumente|reduza|altere|suspenda)\b.{0,30}\b(dose|s[eé]ries|repeti|frequ[eê]ncia)", "alterar dose ou frequência é prescrição (N3)"),
    (r"\b(n[aã]o (fez|realizou|executou))\b", "não observado não significa não realizado"),
    (r"\bdedos?\b.{0,40}\b(rel[oó]gio|smartwatch|wearable)|\b(rel[oó]gio|smartwatch|wearable)\b.{0,40}\bdedos?\b", "o relógio não mede movimento dos dedos"),
]


@dataclass
class SafetyVerdict:
    allowed: bool
    level: str
    reasons: list[str] = field(default_factory=list)
    blocked_claims: list[dict[str, str]] = field(default_factory=list)

    def as_dict(self) -> dict[str, Any]:
        return {"allowed": self.allowed, "level": self.level, "reasons": self.reasons, "blocked_claims": self.blocked_claims}


class EvidenceSafetyEngine:
    def __init__(self, store) -> None:
        self.store = store

    def authorize_action(self, agent: str, action: str, participant_id: str | None) -> SafetyVerdict:
        spec = ACTIONS.get(action)
        if spec is None:
            return SafetyVerdict(False, "?", [f"ação desconhecida: {action}"])
        level = spec["level"]
        if level == N3:
            return SafetyVerdict(False, level, ["N3: decisão clínica permanece com a terapeuta"])
        if action not in AGENT_GRANTS.get(agent, set()):
            return SafetyVerdict(False, level, [f"{agent} não tem permissão para {action}"])
        purpose = spec["consent"]
        if purpose and participant_id and not self.store.has_consent(participant_id, purpose):
            return SafetyVerdict(False, level, [f"consentimento '{purpose}' ausente ou revogado"])
        return SafetyVerdict(True, level, ["permitido pela política"])

    def require(self, agent: str, action: str, participant_id: str | None) -> SafetyVerdict:
        v = self.authorize_action(agent, action, participant_id)
        if not v.allowed:
            code = "CONSENT_REQUIRED" if any("consentimento" in r for r in v.reasons) else "ACTION_NOT_PERMITTED"
            raise AgenticError(code, "; ".join(v.reasons), {"agent": agent, "action": action, "level": v.level})
        return v

    @staticmethod
    def check_text(text: str) -> list[dict[str, str]]:
        found = []
        low = text.lower()
        for pattern, reason in BLOCKED_CLAIM_PATTERNS:
            m = re.search(pattern, low)
            if m:
                found.append({"excerpt": text[max(0, m.start() - 20): m.end() + 20].strip(), "reason": reason})
        return found

    def check_statements(self, statements: list[dict[str, Any]], evidence_ids: set[str]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
        """Separa afirmações aceitas e bloqueadas.

        Bloqueia se: (a) contém afirmação proibida; (b) não cita evidência; (c) cita
        evidência que não existe no conjunto fornecido ao agente.
        """
        ok, blocked = [], []
        for st in statements:
            text = str(st.get("text", ""))
            refs = [r for r in st.get("evidence_refs", []) if isinstance(r, str)]
            reasons = [b["reason"] for b in self.check_text(text)]
            if not refs and not (st.get("system") and st.get("kind") == "desconhecido"):
                reasons.append("afirmação sem referência de evidência")
            missing = [r for r in refs if r not in evidence_ids]
            if missing:
                reasons.append(f"evidência inexistente: {', '.join(missing[:3])}")
            (blocked if reasons else ok).append({**st, **({"blocked_reasons": reasons} if reasons else {})})
        return ok, blocked
