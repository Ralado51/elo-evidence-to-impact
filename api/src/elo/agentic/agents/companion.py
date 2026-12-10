"""Patient Companion: lembrete, check-in, pausa por dor e encaminhamento à terapeuta.

Regras determinísticas decidem TODAS as ações (pausar, encaminhar, orientar emergência).
O LLM, quando configurado, só pode reescrever o texto de acolhimento; se a reescrita
violar o Safety Engine, o texto determinístico é usado. Silêncio nunca vira descumprimento.
"""
from __future__ import annotations

import json
import re
from typing import Any

from ..errors import AgenticError
from ..jsonutil import loads_loose
from ..textutil import pl

AGENT = "patient_companion"
VERSION = "1.0.0"

DID = {"sim": "realizou", "parcial": "realizou parcialmente", "nao": "não realizou"}
FATIGUE = ["nenhum", "leve", "moderado", "intenso"]
EMERGENCY = re.compile(
    r"dor no peito|aperto no peito|falta de ar|n[aã]o consigo respirar|desmai|"
    r"perdi a for[cç]a|boca torta|formigamento (do|de um) lado|fala enrolada|confus[aã]o mental",
    re.I,
)
PAIN_STOP, PAIN_WATCH = 7, 4
OBJECTS = {"bola": "Bola", "colher": "Colher", "copo": "Copo", "outro": "Outro"}
# "simulation" = contagem da demonstração (sem câmera): é aceita e guardada, mas o painel nunca a soma como prática real.
PRACTICE_SOURCES = ("camera", "manual", "simulation")


def _bounded_int(v: Any, lo: int, hi: int, name: str) -> int:
    if isinstance(v, bool) or not isinstance(v, int) or not lo <= v <= hi:
        raise AgenticError("BAD_REQUEST", f"practice.{name} deve ser inteiro de {lo} a {hi}.")
    return v


def _bounded_text(v: Any, lo: int, hi: int, name: str) -> str:
    if not isinstance(v, str) or not lo <= len(v.strip()) <= hi:
        raise AgenticError("BAD_REQUEST", f"practice.{name} deve ser texto de {lo} a {hi} caracteres.")
    return v.strip()


def validate_practice(raw: Any) -> dict[str, Any] | None:
    """Prática registrada junto do check-in (opcional): atividade, séries x repetições, origem e objeto."""
    if raw is None:
        return None
    if not isinstance(raw, dict):
        raise AgenticError("BAD_REQUEST", "practice deve ser objeto ou ausente.")
    source = raw.get("source")
    if source not in PRACTICE_SOURCES:
        raise AgenticError("BAD_REQUEST", "practice.source deve ser camera, manual ou simulation.")
    obj = raw.get("object")
    if obj is not None and obj not in OBJECTS:
        raise AgenticError("BAD_REQUEST", "practice.object deve ser bola, colher, copo, outro ou nulo.")
    other = raw.get("object_other")
    if other is not None:
        if obj != "outro":
            raise AgenticError("BAD_REQUEST", "practice.object_other só vale quando object é outro.")
        if not isinstance(other, str) or len(other.strip()) > 40:
            raise AgenticError("BAD_REQUEST", "practice.object_other deve ter até 40 caracteres.")
        other = other.strip() or None
    edited = raw.get("edited")
    if edited is not None:
        if not isinstance(edited, bool):
            raise AgenticError("BAD_REQUEST", "practice.edited deve ser booleano ou ausente.")
        if edited and source != "camera":
            raise AgenticError("BAD_REQUEST", "practice.edited só vale quando source é camera.")
    out = {
        "activity_id": _bounded_text(raw.get("activity_id"), 1, 80, "activity_id"),
        "activity_name": _bounded_text(raw.get("activity_name"), 1, 120, "activity_name"),
        "sets": _bounded_int(raw.get("sets"), 0, 20, "sets"),
        "reps": _bounded_int(raw.get("reps"), 0, 500, "reps"),
        "source": source, "object": obj, "object_other": other,
    }
    if edited is not None:
        out["edited"] = edited  # contagem da câmera alterada à mão na tela concluir; a origem segue "camera"
    return out


def validate_checkin(body: dict[str, Any]) -> dict[str, Any]:
    did = body.get("did_activity")
    if did not in DID:
        raise AgenticError("BAD_REQUEST", "did_activity deve ser sim, parcial ou nao.")
    pain = body.get("pain")
    if pain is not None and (isinstance(pain, bool) or not isinstance(pain, int) or not 0 <= pain <= 10):
        raise AgenticError("BAD_REQUEST", "pain deve ser inteiro de 0 a 10, ou ausente.")
    fat = body.get("fatigue")
    if fat is not None and fat not in FATIGUE:
        raise AgenticError("BAD_REQUEST", "fatigue inválido.")
    help_ = body.get("needed_help")
    if help_ is not None and not isinstance(help_, bool):
        raise AgenticError("BAD_REQUEST", "needed_help deve ser booleano.")
    note = str(body.get("note") or "").strip()[:280]
    return {"did_activity": did, "pain": pain, "fatigue": fat, "needed_help": help_, "note": note or None,
            "during_activity": bool(body.get("during_activity")), "practice": validate_practice(body.get("practice"))}


def decide(ci: dict[str, Any], previous_pain: int | None) -> dict[str, Any]:
    """Decide ações e texto. Retorna {'actions': [...], 'escalation': {...}|None, 'reply': str, 'flags': [...]}."""
    actions: list[str] = ["companion.checkin"]
    flags: list[str] = []
    urgency = None
    reply: list[str] = []
    pain = ci["pain"]

    if ci["note"] and EMERGENCY.search(ci["note"]):
        flags.append("sinal_de_emergencia")
        urgency = "emergencia"
        actions += ["companion.pause_activity", "companion.escalate"]
        reply.append("Pare a atividade agora. O que você descreveu pode ser urgente: ligue 192 (SAMU) "
                     "ou procure um pronto atendimento. Sua terapeuta também foi avisada.")
    elif pain is not None and pain >= PAIN_STOP:
        flags.append("dor_alta")
        urgency = "alta"
        actions += ["companion.pause_activity", "companion.escalate"]
        reply.append(f"Você indicou dor {pain} de 10. Pare a atividade e não retome hoje. "
                     "Sua terapeuta foi avisada e vai orientar o próximo passo.")
    else:
        if pain is not None and previous_pain is not None and pain - previous_pain >= 3:
            flags.append("dor_aumentou")
            urgency = urgency or "media"
        if pain is not None and pain >= PAIN_WATCH:
            flags.append("dor_moderada")
            urgency = urgency or "media"
            reply.append(f"Você indicou dor {pain} de 10. Se a dor aumentar durante a atividade, pare.")
        if ci["fatigue"] == "intenso":
            flags.append("cansaco_intenso")
            urgency = urgency or "media"
            reply.append("Você relatou cansaço intenso. Descanse; sua terapeuta vai ver este registro.")
        if ci["needed_help"]:
            flags.append("precisou_de_ajuda")
            urgency = urgency or "baixa"
        if urgency:
            actions.append("companion.escalate")
    if not reply:
        if ci["did_activity"] == "sim":
            reply.append("Registro feito. Obrigado por contar como foi.")
        elif ci["did_activity"] == "parcial":
            reply.append("Registro feito. Fazer parte também conta; sua terapeuta vai ver o que você relatou.")
        else:
            reply.append("Registro feito. Se quiser, conte o motivo; isso ajuda sua terapeuta a ajustar o plano.")
    escalation = None
    if urgency:
        escalation = {"urgency": urgency, "flags": flags,
                      "summary": _summary(ci), "requires": "revisão da terapeuta"}
    return {"actions": actions, "flags": flags, "escalation": escalation, "reply": " ".join(reply)}


def _summary(ci: dict[str, Any]) -> str:
    parts = [f"Paciente relatou que {DID[ci['did_activity']]} a atividade"]
    if ci["pain"] is not None:
        parts.append(f"dor {ci['pain']}/10")
    if ci["fatigue"]:
        parts.append(f"cansaço {ci['fatigue']}")
    if ci["needed_help"]:
        parts.append("precisou de ajuda")
    s = ", ".join(parts) + "."
    if ci["note"]:
        s += f' Nota do paciente: "{ci["note"]}"'
    return s


def reminder_text(prescription: dict[str, Any] | None) -> dict[str, Any]:
    if not prescription:
        return {"has_plan": False, "text": "Sua terapeuta ainda não publicou um plano. Quando publicar, ele aparece aqui."}
    p = prescription.get("payload", prescription)
    side = {"left": "esquerdo", "right": "direito", "bilateral": "os dois lados"}.get(p.get("side"), p.get("side"))
    txt = (f"Atividade de hoje: {pl(p.get('target_sets') or 0, 'série', 'séries')} de {pl(p.get('target_repetitions') or 0, 'repetição', 'repetições')}, "
           f"lado {side}. Frequência: {pl(p.get('sessions_per_week') or 0, 'vez', 'vezes')} por semana.")
    if p.get("instructions_ptbr"):
        txt += f" Orientação da terapeuta: {p['instructions_ptbr']}"
    return {"has_plan": True, "text": txt, "prescription_id": p.get("prescription_id"), "revision": p.get("revision")}


def llm_rewrite(llm, reply: str, check_text) -> tuple[str, str]:
    """Reescreve com tom acolhedor, se houver LLM. Retorna (texto, origem)."""
    if llm is None:
        return reply, "regras"
    system = (
        "Você reescreve mensagens curtas para um paciente em reabilitação, em português do Brasil, com tom "
        "acolhedor e no máximo 2 frases. Mantenha TODAS as instruções de segurança e todos os números. "
        "Não acrescente diagnóstico, conselho clínico, exercício novo nem promessa. "
        'Responda apenas JSON: {"message": "..."}'
    )
    try:
        raw = llm.complete_json(system, f"Mensagem: {reply}")
        out = loads_loose(raw).get("message")
    except Exception:
        return reply, "regras (LLM indisponível)"
    if not isinstance(out, str) or not out.strip() or len(out) > 600:
        return reply, "regras"
    out = out.strip()
    # números e instruções de segurança precisam sobreviver à reescrita
    for token in re.findall(r"\d+", reply):
        if token not in out:
            return reply, "regras (reescrita descartada)"
    for must in ("192", "pare", "samu", "pronto atendimento"):
        if must in reply.lower() and must not in out.lower():
            return reply, "regras (reescrita descartada)"
    if check_text(out):
        return reply, "regras (reescrita bloqueada pelo Safety)"
    return out, "llm"
