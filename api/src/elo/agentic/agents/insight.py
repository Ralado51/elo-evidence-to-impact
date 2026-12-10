"""Clinical Insight Agent (N1): prepara RASCUNHO de síntese entre sessões para a terapeuta.

Contrato do insight (visão v0.1, seção 9): período, fontes, afirmações tipadas com
referências de evidência, desconhecidos, limitações, afirmações bloqueadas, método e versão.
O rascunho nunca é publicado ao paciente sem revisão da terapeuta (N3 é humano).
Com LLM: o modelo PROPÕE afirmações a partir do catálogo de evidências; cada uma passa
pelo Safety Engine e as rejeitadas ficam visíveis como "bloqueadas". Sem LLM: regras.
"""
from __future__ import annotations

import json
from typing import Any

from ..jsonutil import loads_loose
from ..textutil import pl, word

AGENT = "clinical_insight_agent"
VERSION = "1.0.0"
KINDS = {"observado", "medido", "relatado", "desconhecido", "limitacao"}
DID = {"sim": "fez", "parcial": "fez em parte", "nao": "não fez"}


def build_evidence(movement: dict, wearable: dict, checkins: list[dict], escalations: list[dict], prescription: dict | None) -> dict[str, Any]:
    """Catálogo de evidências: id → descrição curta. É o único universo citável."""
    cat: dict[str, str] = {}
    for s in movement["sessions"]:
        for st in s["statements"]:
            for r in st["evidence_refs"]:
                cat.setdefault(r, f"câmera {s['started_at']}: {st['text']}")
    for s in wearable["sessions"]:
        for st in s["statements"]:
            for r in st["evidence_refs"]:
                cat.setdefault(r, f"relógio {s['start']}: {st['text']}")
    for c in checkins:
        ci = c["data"]["checkin"]
        pain = "dor não informada" if ci["pain"] is None else f"dor {ci['pain']}/10"
        cat[c["record_id"]] = f"check-in {c['created_at']}: {DID[ci['did_activity']]}, {pain}, cansaço {ci['fatigue'] or 'não informado'}"
    for e in escalations:
        cat[e["record_id"]] = f"encaminhamento {e['created_at']} ({e['data']['urgency']}, {e['state']})"
    if prescription:
        p = prescription.get("payload", prescription)
        if p.get("prescription_id"):
            cat[p["prescription_id"]] = (f"prescrição rev {p.get('revision')}: {p.get('target_sets')}x{p.get('target_repetitions')}, "
                                         f"{p.get('sessions_per_week')}x/semana")
    return cat


def draft_rules(movement: dict, wearable: dict, checkins: list[dict], escalations: list[dict], prescription: dict | None) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    ms = movement["sessions"]
    if ms:
        acc = sum(s["cycles_accepted"] for s in ms)
        refs = [r for s in ms for r in s["evidence_refs"][:1]]
        out.append({"kind": "observado", "text": f"{pl(len(ms), "sessão", "sessões")} de câmera no período, com {pl(acc, "ciclo aceito", "ciclos aceitos")} no total.", "evidence_refs": refs})
        incompletas = [s for s in ms if not s["completed"]]
        if incompletas:
            out.append({"kind": "desconhecido", "text": f"{pl(len(incompletas), "sessão", "sessões")} de câmera sem conclusão registrada; não se sabe se a atividade continuou fora da câmera.",
                        "evidence_refs": [s["evidence_refs"][0] for s in incompletas]})
    else:
        out.append({"kind": "desconhecido", "text": "Nenhuma sessão de câmera no período. Ausência de sessão não significa que a atividade não foi feita.", "evidence_refs": [], "system": True})
    ws = wearable["sessions"]
    if ws:
        secs = sum(s["wrist_motion"]["active_seconds"] for s in ws)
        refs = [s["evidence_refs"][0] for s in ws]
        out.append({"kind": "observado", "text": f"{pl(len(ws), "sessão", "sessões")} do relógio, somando {secs} s de movimento do punho acima do limiar.", "evidence_refs": refs})
        hr = [s["heart_rate"]["mean"] for s in ws if s["heart_rate"]["mean"] is not None]
        if hr:
            faixa = f"de {hr[0]} bpm" if min(hr) == max(hr) else f"entre {min(hr)} e {max(hr)} bpm"
            out.append({"kind": "medido", "text": f"Frequência cardíaca média por sessão {faixa}.", "evidence_refs": refs})
        poor = [s for s in ws if s["quality"] != "boa"]
        if poor:
            out.append({"kind": "limitacao", "text": f"{pl(len(poor), "sessão", "sessões")} do relógio com qualidade parcial ou insuficiente.", "evidence_refs": [s["evidence_refs"][0] for s in poor]})
    if checkins:
        n = len(checkins)
        cnt = {k: sum(1 for c in checkins if c["data"]["checkin"]["did_activity"] == k) for k in DID}
        refs = [c["record_id"] for c in checkins]
        out.append({"kind": "relatado", "text": f"Em {pl(n, "check-in", "check-ins")}, o paciente relatou ter feito a atividade {pl(cnt['sim'], "vez", "vezes")}, em parte {cnt['parcial']} e relatou não ter feito {cnt['nao']}.",
                    "evidence_refs": refs})
        pains = [(c["data"]["checkin"]["pain"], c["record_id"]) for c in checkins if c["data"]["checkin"]["pain"] is not None]
        if pains:
            last = pains[0]  # registros vêm do mais recente
            out.append({"kind": "relatado", "text": f"Dor relatada entre {min(p for p, _ in pains)} e {max(p for p, _ in pains)} de 10; a mais recente foi {last[0]}.",
                        "evidence_refs": [r for _, r in pains]})
    else:
        out.append({"kind": "desconhecido", "text": "Nenhum check-in no período. Silêncio não indica descumprimento.", "evidence_refs": [], "system": True})
    if escalations:
        abertos = [e for e in escalations if e["state"] == "aberto"]
        out.append({"kind": "relatado", "text": f"{pl(len(escalations), "encaminhamento", "encaminhamentos")} do acompanhamento, {len(abertos)} ainda {word(len(abertos), "aberto", "abertos")}.",
                    "evidence_refs": [e["record_id"] for e in escalations]})
    return out


def draft_llm(llm, catalog: dict[str, str]) -> tuple[list[dict[str, Any]], list[str]]:
    system = (
        "Você prepara um RASCUNHO para uma terapeuta ocupacional revisar. Use SOMENTE as evidências do catálogo. "
        "Cada afirmação deve citar ids do catálogo em evidence_refs e ter kind em: observado, medido, relatado, "
        "desconhecido, limitacao. Não faça diagnóstico, prognóstico, conclusão de melhora/piora nem sugira mudar dose. "
        "Relato do paciente é 'relatado', nunca 'observado'. Ausência de dado é 'desconhecido'. "
        'Responda JSON: {"statements": [{"kind": "...", "text": "...", "evidence_refs": ["..."]}], '
        '"questions_for_therapist": ["..."]}. No máximo 8 afirmações e 3 perguntas, em português do Brasil.'
    )
    raw = llm.complete_json(system, "Catálogo de evidências (id: descrição):\n" + "\n".join(f"{k}: {v}" for k, v in catalog.items()))
    data = loads_loose(raw)
    sts = [s for s in data.get("statements", []) if isinstance(s, dict)][:12]
    for s in sts:
        if s.get("kind") not in KINDS:
            s["kind"] = "relatado"
        s["evidence_refs"] = [r for r in s.get("evidence_refs", []) if isinstance(r, str)][:20]
        s["text"] = str(s.get("text", ""))[:400]
    qs = [str(q)[:200] for q in data.get("questions_for_therapist", []) if isinstance(q, str)][:3]
    return sts, qs


def default_questions(checkins: list[dict], escalations: list[dict]) -> list[str]:
    qs = []
    if any(e["state"] == "aberto" for e in escalations):
        qs.append("Há encaminhamento aberto: deseja contatar o paciente antes da próxima sessão?")
    if any((c["data"]["checkin"].get("pain") or 0) >= 4 for c in checkins):
        qs.append("A dor relatada pede reavaliação da dose ou da orientação? (decisão da terapeuta)")
    qs.append("Os dados do período são suficientes para discutir a evolução na próxima sessão?")
    return qs[:3]
