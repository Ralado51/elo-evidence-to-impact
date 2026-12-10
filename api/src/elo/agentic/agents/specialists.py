"""Especialistas do enxame (determinísticos): qualidade de dados, rotina, sentinela, crítico e preparo de sessão.

Todos só DESCREVEM o que está nos registros e citam a evidência. Nenhum conclui sobre
melhora, piora, diagnóstico ou dose: isso é decisão da terapeuta (N3).
"""
from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from ..store import parse_iso
from .progress import PERIOD_DAYS, TZ, periods
from ..textutil import pl

QUALITY_VERSION = ADHERENCE_VERSION = SENTINEL_VERSION = CRITIC_VERSION = PREP_VERSION = "1.0.0"
QUALITY_LABEL = {"boa": "boa", "parcial": "parcial", "insuficiente": "insuficiente"}


def _hm(ts: str | None) -> str:
    return parse_iso(ts).astimezone(TZ).strftime("%d/%m %H:%M") if ts else "—"


def _f(kind: str, topic: str, text: str, refs: list[str], **extra) -> dict[str, Any]:
    return {"kind": kind, "topic": topic, "text": text, "evidence_refs": [r for r in refs if r], **extra}


# ---------------- Qualidade de dados (N0) ----------------
def quality_wearable(s: dict[str, Any]) -> list[dict[str, Any]]:
    refs = [s["evidence_refs"][0], s["evidence_refs"][-1]] if s.get("evidence_refs") else []
    when, out = _hm(s.get("start")), []
    flags = set(s.get("quality_flags", []))
    if s.get("quality") != "boa":
        out.append(_f("limitacao", "qualidade", f"Relógio, sessão de {when}: cobertura de {s.get('coverage_pct')}% e qualidade {QUALITY_LABEL.get(s.get('quality'), s.get('quality'))}; os números desta sessão pedem cautela.", refs))
    if "off_wrist" in flags:
        out.append(_f("limitacao", "qualidade", f"Relógio, sessão de {when}: o aparelho indicou estar fora do punho em parte do tempo.", refs))
    hr_cov = (s.get("heart_rate") or {}).get("coverage_pct")
    if isinstance(hr_cov, (int, float)) and hr_cov < 50:
        out.append(_f("limitacao", "qualidade", f"Relógio, sessão de {when}: a frequência cardíaca veio em só {hr_cov}% das janelas.", refs))
    if "hr_implausible" in flags:
        out.append(_f("limitacao", "qualidade", f"Relógio, sessão de {when}: valores de frequência cardíaca fora da faixa plausível foram descartados, não corrigidos.", refs))
    if len(s.get("gaps", [])) >= 1:
        out.append(_f("limitacao", "qualidade", f"Relógio, sessão de {when}: {pl(len(s['gaps']), "intervalo", "intervalos")} sem dados acima de 10 s.", refs))
    if not out:
        out.append(_f("observado", "qualidade", f"Relógio, sessão de {when}: sem problema de qualidade encontrado (cobertura de {s.get('coverage_pct')}%).", refs))
    return out


def quality_camera(s: dict[str, Any]) -> list[dict[str, Any]]:
    refs, when, out = s.get("evidence_refs", [])[:2], _hm(s.get("started_at")), []
    usable = s.get("usable_fraction")
    if isinstance(usable, (int, float)) and usable < 0.6:
        out.append(_f("limitacao", "qualidade", f"Câmera, sessão de {when}: só {round(100 * usable)}% dos quadros foram utilizáveis (luz, enquadramento ou mão fora da imagem).", refs))
    acc, rej = s.get("cycles_accepted", 0), s.get("cycles_rejected", 0)
    if rej > acc and rej >= 2:
        out.append(_f("limitacao", "qualidade", f"Câmera, sessão de {when}: a câmera rejeitou mais ciclos ({rej}) do que aceitou ({acc}).", refs))
    if not out:
        out.append(_f("observado", "qualidade", f"Câmera, sessão de {when}: sem problema de qualidade encontrado.", refs))
    return out


# ---------------- Rotina (parte do Progress Agent) ----------------
def _period(ts: str) -> str:
    h = parse_iso(ts).astimezone(TZ).hour
    return "manhã" if 5 <= h < 12 else ("tarde" if 12 <= h < 18 else "noite")


def adherence(checkins: list[dict], wear: list[dict], cam: list[dict], today: date, days: int = 14) -> list[dict[str, Any]]:
    start = today - timedelta(days=days - 1)
    items = [(c["created_at"], c["record_id"]) for c in checkins] + \
            [(s["start"], s["evidence_refs"][0]) for s in wear if s.get("evidence_refs")] + \
            [(s["started_at"], s["evidence_refs"][0]) for s in cam if s.get("evidence_refs") and s.get("started_at")]
    items = [(t, r) for t, r in items if start <= parse_iso(t).astimezone(TZ).date() <= today]
    if not items:
        return [_f("desconhecido", "rotina", f"Sem registros nos últimos {days} dias; ausência de registro não significa ausência de atividade.", [], system=True)]
    day_set = {parse_iso(t).astimezone(TZ).date() for t, _ in items}
    per: dict[str, int] = {}
    for t, _ in items:
        per[_period(t)] = per.get(_period(t), 0) + 1
    top = max(per.items(), key=lambda kv: kv[1])
    refs = [r for _, r in sorted(items)][-12:]
    out = [_f("observado", "rotina", f"Há registros em {len(day_set)} dos últimos {days} dias.", refs)]
    if len(items) >= 3:
        out.append(_f("observado", "rotina", f"A maior parte dos registros fica no período da {top[0]} ({top[1]} de {len(items)}).", refs))
    return out


# ---------------- Sentinela (N2) ----------------
# O Companion olha UM check-in (dor ≥ 7, salto de 3 pontos, dor moderada, cansaço intenso).
# A sentinela olha a SEQUÊNCIA: padrões que nenhum check-in sozinho mostra.
SENTINEL_RUN = 3


def sentinel(checkins: list[dict], open_escalations: list[dict], today: date) -> tuple[dict | None, list[dict]]:
    recent = [c for c in checkins if (today - parse_iso(c["created_at"]).astimezone(TZ).date()).days <= 7][:SENTINEL_RUN]
    if len(recent) < SENTINEL_RUN:
        return None, []
    ids = [c["record_id"] for c in recent]
    if any(e["data"].get("source") == "safety_sentinel" and set(e["data"].get("checkin_ids", [])) & set(ids) for e in open_escalations):
        return None, []  # já encaminhado: não repete
    ci = [c["data"]["checkin"] for c in reversed(recent)]  # do mais antigo para o mais recente
    pains = [x.get("pain") for x in ci]
    found: list[tuple[str, str]] = []
    if all(p is not None for p in pains) and all(b > a for a, b in zip(pains, pains[1:])) and pains[-1] < 7:
        found.append(("dor_relatada_em_subida", f"Dor relatada subiu em {SENTINEL_RUN} check-ins seguidos ({', '.join(map(str, pains))})."))
    if all(x.get("did_activity") == "nao" for x in ci):
        found.append(("sem_atividade_relatada", f"Paciente relatou não ter feito a atividade em {SENTINEL_RUN} check-ins seguidos."))
    if all(x.get("fatigue") in ("moderado", "intenso") for x in ci):
        found.append(("cansaco_recorrente", f"Cansaço relatado moderado ou intenso em {SENTINEL_RUN} check-ins seguidos."))
    if not found:
        return None, []
    esc = {"urgency": "baixa", "flags": [k for k, _ in found], "source": "safety_sentinel", "checkin_ids": ids,
           "summary": " ".join(t for _, t in found), "requires": "revisão da terapeuta"}
    return esc, [_f("relatado", "alerta", f"{t} Encaminhado para a terapeuta.", ids) for _, t in found]


# ---------------- Crítico (N1) ----------------
def critic(insight: dict[str, Any], wear: list[dict], cam: list[dict], checkins: list[dict]) -> tuple[list[dict], list[dict]]:
    d = insight["data"]
    since = d["period"]["since"]
    conflicts: list[dict[str, Any]] = []
    weak = {}
    for s in wear:
        if s.get("quality") != "boa":
            for r in s.get("evidence_refs", []):
                weak[r] = s
    for st in d.get("statements", []):
        hit = next((weak[r] for r in st.get("evidence_refs", []) if r in weak), None)
        if hit:
            conflicts.append({"text": f"A frase “{st['text'][:120]}” usa dados de uma sessão do relógio com qualidade {hit['quality']} ({_hm(hit['start'])}).",
                              "question": "Considerar essa frase com cautela ou confirmar com a paciente?", "evidence_refs": hit["evidence_refs"][:1]})
    cks = [c for c in checkins if c["created_at"] >= since]
    did = [c for c in cks if c["data"]["checkin"]["did_activity"] in ("sim", "parcial")]
    sessions = [s for s in cam if (s.get("started_at") or "") >= since] + [s for s in wear if (s.get("start") or "") >= since]
    if len(did) > len(sessions):
        conflicts.append({"text": f"No período, {pl(len(did), "check-in relata", "check-ins relatam")} a atividade feita (toda ou em parte) e câmera e relógio somam {pl(len(sessions), "sessão", "sessões")}.",
                          "question": "Houve atividade sem câmera ou relógio? Vale perguntar na sessão.",
                          "evidence_refs": [c["record_id"] for c in did][:6] + [s["evidence_refs"][0] for s in sessions if s.get("evidence_refs")][:6]})
    if d.get("blocked_claims"):
        conflicts.append({"text": f"O Safety bloqueou {pl(len(d['blocked_claims']), "frase", "frases")} do rascunho.",
                          "question": "Algo importante ficou de fora? As frases bloqueadas aparecem riscadas abaixo.", "evidence_refs": []})
    findings = []
    for c in conflicts:
        if c["evidence_refs"]:
            findings.append(_f("desconhecido", "critica", c["text"], c["evidence_refs"]))
        else:
            findings.append(_f("desconhecido", "critica", c["text"], [], system=True))
    if not conflicts:
        refs = [r for st in d.get("statements", []) for r in st.get("evidence_refs", [])][:4]
        findings.append(_f("observado", "critica", "O crítico não encontrou evidência contrária às frases do rascunho.", refs) if refs
                        else _f("desconhecido", "critica", "O rascunho não cita evidências; nada a conferir.", [], system=True))
    return conflicts, findings


# ---------------- Preparo de sessão (N1) ----------------
def _window_of(f: dict[str, Any]) -> dict[str, Any] | None:
    """Janela de datas dos números de um achado (no dia em que o agente o publicou), para o card mostrar de onde vêm."""
    try:
        day = parse_iso(f["created_at"]).astimezone(TZ).date()
    except (KeyError, ValueError, TypeError):
        return None
    if f.get("topic") == "progresso":
        per = periods(day)
        return {"inicio": per["atual"][0].isoformat(), "fim": per["atual"][1].isoformat(),
                "anterior_inicio": per["anterior"][0].isoformat(), "anterior_fim": per["anterior"][1].isoformat()}
    if f.get("topic") == "rotina":
        return {"inicio": (day - timedelta(days=13)).isoformat(), "fim": day.isoformat()}
    return None


PRIORITY = [("alerta", "safety_sentinel"), ("critica", "critic_agent"), ("qualidade", "data_quality_agent"),
            ("progresso", "progress_agent"), ("rotina", "progress_agent")]


def brief(board: list[dict], open_escalations: list[dict]) -> list[dict[str, Any]]:
    lines: list[dict[str, Any]] = []
    if open_escalations:
        e = open_escalations[0]
        lines.append(_f("relatado", "preparo", f"{pl(len(open_escalations), "encaminhamento aberto", "encaminhamentos abertos")}; o mais recente: {e['data'].get('summary', '')}",
                        e["data"].get("checkin_ids") or [e["data"].get("checkin_id")]))
    for topic, agent in PRIORITY:
        items = [f for f in board if f["topic"] == topic and f["agent"] == agent]
        if topic == "qualidade":
            items = [f for f in items if f["kind"] == "limitacao"]
        elif topic in ("progresso", "rotina"):
            items = [f for f in items if f["kind"] != "desconhecido"]
        for f in items[: (3 if topic == "progresso" else 2)]:
            extra = {"system": True} if not f["evidence_refs"] else {}
            win = _window_of(f)
            if win:
                extra["window"] = win
            lines.append(_f(f["kind"], "preparo", f["text"], f["evidence_refs"], **extra, source_agent=agent))
        if len(lines) >= 8:
            break
    if not lines:
        lines.append(_f("desconhecido", "preparo", "Ainda não há achados no quadro para resumir.", [], system=True))
    return lines[:8]
