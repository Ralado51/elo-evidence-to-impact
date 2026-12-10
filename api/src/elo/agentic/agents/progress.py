"""Progress Agent (N1, determinístico): compara a semana atual com a anterior.

Só descreve diferenças de CONTAGEM e de RELATO entre dois períodos de 7 dias
(câmera, relógio e check-ins). Não interpreta: mais ciclos não significa melhora,
menos relato de dor não significa recuperação. Cada afirmação cita as evidências dos
dois períodos; sem base em um dos períodos, a comparação vira "desconhecido".
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any

from ..store import parse_iso

AGENT = "progress_agent"
VERSION = "1.0.0"
TZ = timezone(timedelta(hours=-3), "America/Sao_Paulo")  # sem horário de verão desde 2019
PERIOD_DAYS = 7
LIMITATIONS = [
    "Diferenças de contagem entre semanas não indicam mudança clínica.",
    "Os números dependem de adesão, de condições de captura e de quando o paciente lembra de registrar.",
    "Semana sem registro é ausência de dado, não ausência de atividade.",
]


def periods(today: date) -> dict[str, tuple[date, date]]:
    """Dois blocos de 7 dias corridos (inclusive), no fuso de São Paulo."""
    cur_start = today - timedelta(days=PERIOD_DAYS - 1)
    prev_end = cur_start - timedelta(days=1)
    return {"atual": (cur_start, today), "anterior": (prev_end - timedelta(days=PERIOD_DAYS - 1), prev_end)}


def _day(ts: str | None) -> date | None:
    if not ts:
        return None
    try:
        return parse_iso(ts).astimezone(TZ).date()
    except (ValueError, TypeError):
        return None


def _bucket(items: list[Any], when, per: dict[str, tuple[date, date]]) -> dict[str, list[Any]]:
    out: dict[str, list[Any]] = {"atual": [], "anterior": []}
    for it in items:
        d = _day(when(it))
        if d is None:
            continue
        for name, (a, b) in per.items():
            if a <= d <= b:
                out[name].append(it)
    return out


def _fmt(v: float | int | None, dec: int = 0) -> str:
    if v is None:
        return "—"
    if dec == 0:
        return str(round(v))
    return f"{v:.{dec}f}".replace(".", ",")


def _delta(cur: float | None, prev: float | None) -> dict[str, Any]:
    if cur is None or prev is None:
        return {"delta": None, "direction": "sem_base"}
    d = round(cur - prev, 2)
    return {"delta": d, "direction": "maior" if d > 0 else ("menor" if d < 0 else "igual")}


def _signed(d: float | None, dec: int = 0) -> str:
    if d is None:
        return ""
    s = _fmt(abs(d), dec)
    return f" ({'+' if d > 0 else '−' if d < 0 else '±'}{s})"


def compare(movement: dict[str, Any], wearable: dict[str, Any], checkins: list[dict[str, Any]], today: date) -> dict[str, Any]:
    per = periods(today)
    cam = _bucket(movement.get("sessions", []), lambda s: s.get("started_at"), per)
    wear = _bucket(wearable.get("sessions", []), lambda s: s.get("start"), per)
    cks = _bucket(checkins, lambda c: c.get("created_at"), per)

    metrics: list[dict[str, Any]] = []
    statements: list[dict[str, Any]] = []

    def add(metric: str, label: str, unit: str, source: str, kind: str, cur, prev, refs_cur, refs_prev, dec=0, base_ok=True):
        m = {"metric": metric, "label": label, "unit": unit, "source": source,
             "atual": cur, "anterior": prev, **_delta(cur if base_ok else None, prev if base_ok else None),
             "evidence_refs": {"atual": refs_cur, "anterior": refs_prev}}
        metrics.append(m)
        if m["direction"] == "sem_base":
            return
        u = f" {unit}" if unit else ""
        statements.append({
            "kind": kind, "metric": metric,
            "text": f"{label}: {_fmt(cur, dec)}{u} nesta semana e {_fmt(prev, dec)}{u} na anterior{_signed(m['delta'], dec)}.",
            "evidence_refs": refs_cur + refs_prev,
        })

    # câmera
    def cam_refs(ss):
        return [s["evidence_refs"][0] for s in ss if s.get("evidence_refs")]
    c_cur, c_prev = cam["atual"], cam["anterior"]
    if c_cur and c_prev:
        add("camera_days", "Dias com sessão de câmera", "dia(s)", "câmera", "observado",
            len({_day(s["started_at"]) for s in c_cur}), len({_day(s["started_at"]) for s in c_prev}), cam_refs(c_cur), cam_refs(c_prev))
        add("camera_cycles", "Ciclos aceitos pela câmera", "", "câmera", "observado",
            sum(s["cycles_accepted"] for s in c_cur), sum(s["cycles_accepted"] for s in c_prev), cam_refs(c_cur), cam_refs(c_prev))
        add("camera_cycles_per_session", "Ciclos aceitos por sessão (média)", "", "câmera", "observado",
            sum(s["cycles_accepted"] for s in c_cur) / len(c_cur), sum(s["cycles_accepted"] for s in c_prev) / len(c_prev),
            cam_refs(c_cur), cam_refs(c_prev), dec=1)
    else:
        statements.append(_no_base("câmera", c_cur, c_prev))

    # relógio
    w_cur, w_prev = wear["atual"], wear["anterior"]
    if w_cur and w_prev:
        wr = lambda ss: [s["evidence_refs"][0] for s in ss if s.get("evidence_refs")]  # noqa: E731
        add("watch_sessions", "Sessões do relógio", "", "relógio", "observado", len(w_cur), len(w_prev), wr(w_cur), wr(w_prev))
        add("watch_active_seconds", "Movimento do punho acima do limiar", "s", "relógio", "observado",
            sum(s["wrist_motion"]["active_seconds"] for s in w_cur), sum(s["wrist_motion"]["active_seconds"] for s in w_prev), wr(w_cur), wr(w_prev))
    else:
        statements.append(_no_base("relógio", w_cur, w_prev))

    # check-ins (relato)
    k_cur, k_prev = cks["atual"], cks["anterior"]
    if k_cur and k_prev:
        ids = lambda cs: [c["record_id"] for c in cs]  # noqa: E731
        did = lambda cs: sum(1 for c in cs if c["data"]["checkin"]["did_activity"] in ("sim", "parcial"))  # noqa: E731
        add("checkins", "Check-ins enviados", "", "relato do paciente", "relatado", len(k_cur), len(k_prev), ids(k_cur), ids(k_prev))
        add("checkins_did", "Check-ins em que relatou ter feito a atividade (toda ou em parte)", "", "relato do paciente", "relatado",
            did(k_cur), did(k_prev), ids(k_cur), ids(k_prev))
        pains = lambda cs: [c["data"]["checkin"]["pain"] for c in cs if c["data"]["checkin"]["pain"] is not None]  # noqa: E731
        p_cur, p_prev = pains(k_cur), pains(k_prev)
        add("pain_reported_mean", "Dor relatada, média dos check-ins (0 a 10)", "", "relato do paciente", "relatado",
            sum(p_cur) / len(p_cur) if p_cur else None, sum(p_prev) / len(p_prev) if p_prev else None,
            ids(k_cur), ids(k_prev), dec=1, base_ok=bool(p_cur and p_prev))
    else:
        statements.append(_no_base("check-ins", k_cur, k_prev))

    p = {k: {"inicio": a.isoformat(), "fim": b.isoformat()} for k, (a, b) in per.items()}
    return {"periods": p, "metrics": metrics, "statements": statements, "limitations": LIMITATIONS,
            "method": f"{AGENT}@{VERSION}"}


def _no_base(source: str, cur: list, prev: list) -> dict[str, Any]:
    if not cur and not prev:
        txt = f"Sem registros de {source} nas duas semanas; não há o que comparar."
    elif not prev:
        txt = f"Há registros de {source} nesta semana, mas não na anterior; não há base para comparar."
    else:
        txt = f"Há registros de {source} na semana anterior, mas não nesta; ausência de registro não significa ausência de atividade."
    return {"kind": "desconhecido", "text": txt, "evidence_refs": [], "system": True}
