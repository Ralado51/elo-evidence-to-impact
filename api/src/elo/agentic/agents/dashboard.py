"""Dashboard (determinístico, sem LLM, sem I/O): agrega por dia o que já foi registrado.

Junta prática (repetições anotadas e da câmera), relato (fez, desconforto, cansaço), sessões
de câmera e do relógio e alertas, e agrupa por objeto. Só descreve o que aconteceu: não compara
com meta clínica nem interpreta. Dia sem registro é ausência de dado, não ausência de atividade.
"""
from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from .companion import FATIGUE, OBJECTS
from .progress import PERIOD_DAYS, TZ, _day, periods

AGENT = "dashboard"
VERSION = "1.0.0"
NO_OBJECT = "sem_objeto"
NO_OBJECT_LABEL = "Sem objeto informado"
_DID_RANK = {"nao": 0, "parcial": 1, "sim": 2}
LIMITATIONS = [
    "Mais repetições não indica melhora clínica; menos repetições com um objeto pode ser a graduação combinada.",
    "O objeto é informado pela paciente ao concluir a atividade.",
    "Dia sem registro é ausência de dado, não ausência de atividade.",
]
__all__ = ["build", "TZ", "LIMITATIONS"]


def _practice_of(ck: dict[str, Any]) -> dict[str, Any] | None:
    return ((ck.get("data") or {}).get("checkin") or {}).get("practice")


def _obj_label(p: dict[str, Any]) -> str:
    if p.get("object") == "outro":
        return p.get("object_other") or OBJECTS["outro"]
    return OBJECTS.get(p.get("object") or "", NO_OBJECT_LABEL)


def _pos_int(v: Any) -> int | None:
    """Inteiro positivo; aceita número inteiro vindo como float ou texto numérico (nunca bool)."""
    if isinstance(v, bool):
        return None
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    if isinstance(v, str) and v.strip().isdigit():
        v = int(v.strip())
    return v if isinstance(v, int) and v > 0 else None


def _prescribed(prescription: dict[str, Any] | None) -> dict[str, Any]:
    """Dose da prescrição ATUAL (evento v3 `prescription.published`: payload.target_sets × payload.target_repetitions).

    `reps_per_session` = séries × repetições de UMA sessão (ex.: 2 × 10 = 20). `reps_per_day` é o mesmo número,
    mantido só por compatibilidade: a prescrição não define "por dia", define por sessão e `sessions_per_week` sessões por semana.
    """
    empty = {"reps_per_session": None, "reps_per_day": None, "sessions_per_week": None, "source": None}
    if not prescription:
        return empty
    p = prescription.get("payload", prescription)
    if not isinstance(p, dict):
        return empty
    sets, reps, spw = _pos_int(p.get("target_sets")), _pos_int(p.get("target_repetitions")), _pos_int(p.get("sessions_per_week"))
    per_session = sets * reps if sets and reps else None
    if per_session is None and spw is None:
        return empty
    return {"reps_per_session": per_session, "reps_per_day": per_session, "sessions_per_week": spw, "source": "prescrição atual"}


def build(checkins: list[dict[str, Any]], camera_sessions: list[dict[str, Any]], watch_sessions: list[dict[str, Any]],
          escalations: list[dict[str, Any]], findings: list[dict[str, Any]], prescription: dict[str, Any] | None,
          today: date, days: int = 14) -> dict[str, Any]:
    span = max(days, 2 * PERIOD_DAYS)  # a comparação de aderência sempre precisa das duas semanas
    first = today - timedelta(days=span - 1)

    def fresh(d: date | None) -> bool:
        return d is not None and first <= d <= today

    acc: dict[date, dict[str, Any]] = {}

    def slot(d: date) -> dict[str, Any]:
        return acc.setdefault(d, {
            "cam": 0, "man": 0, "sim": 0, "sim_records": 0, "records": 0, "objs": [], "did": None, "pain": None, "fat": None, "cks": [],
            "cs": {"count": 0, "cycles_accepted": 0, "cycles_rejected": 0, "refs": []},
            "watch": None, "alerts": [], "practiced": False})

    by_obj: dict[str, dict[str, Any]] = {}
    for ck in sorted(checkins, key=lambda c: c.get("created_at") or ""):
        d = _day(ck.get("created_at"))
        if not fresh(d):
            continue
        a = slot(d)
        a["cks"].append(ck["record_id"])
        c = (ck.get("data") or {}).get("checkin") or {}
        pr = _practice_of(ck)
        simulated = bool(pr) and pr.get("source") == "simulation"
        did = c.get("did_activity")
        # relato baseado em dados simulados não conta como prática feita (nem para aderência)
        if not simulated:
            if did in _DID_RANK and (a["did"] is None or _DID_RANK[did] > _DID_RANK[a["did"]]):
                a["did"] = did
            if did in ("sim", "parcial"):
                a["practiced"] = True
        pain = c.get("pain")
        if isinstance(pain, int) and not isinstance(pain, bool) and (a["pain"] is None or pain > a["pain"]):
            a["pain"] = pain
        fat = c.get("fatigue")
        if fat in FATIGUE and (a["fat"] is None or FATIGUE.index(fat) > FATIGUE.index(a["fat"])):
            a["fat"] = fat
        if not pr:
            continue
        total = pr["sets"] * pr["reps"]
        if simulated:
            # simulação: só aparece como "simuladas"; fora de camera_reps/manual_reps, dos totais e dos objetos
            a["sim"] += total
            a["sim_records"] += 1
            continue
        a["cam" if pr["source"] == "camera" else "man"] += total
        a["records"] += 1
        if total > 0:
            a["practiced"] = True
            label = _obj_label(pr)
            if label not in a["objs"] and label != NO_OBJECT_LABEL:
                a["objs"].append(label)
            key = pr["object"] if pr.get("object") in OBJECTS else NO_OBJECT
            b = by_obj.setdefault(key, {"object": key, "label": OBJECTS.get(key, NO_OBJECT_LABEL), "records": 0, "dates": set(),
                                        "reps_total": 0, "camera_records": 0, "checkin_ids": []})
            b["records"] += 1
            b["dates"].add(d)
            b["reps_total"] += total
            b["camera_records"] += 1 if pr["source"] == "camera" else 0
            b["checkin_ids"].append(ck["record_id"])

    for s in camera_sessions:
        d = _day(s.get("started_at"))
        if not fresh(d):
            continue
        a = slot(d)["cs"]
        a["count"] += 1
        a["cycles_accepted"] += int(s.get("cycles_accepted") or 0)
        a["cycles_rejected"] += int(s.get("cycles_rejected") or 0)
        a["refs"] += list(s.get("evidence_refs") or [])
        if s.get("cycles_accepted"):
            slot(d)["practiced"] = True

    for w in watch_sessions:
        d = _day(w.get("start"))
        if not fresh(d):
            continue
        sec = int(((w.get("wrist_motion") or {}).get("active_seconds")) or 0)
        a = slot(d)
        a["watch"] = (a["watch"] or 0) + sec

    covered_ci = {rid for e in escalations if (e.get("data") or {}).get("source") == "safety_sentinel"
                  for rid in (e["data"].get("checkin_ids") or [])}
    for e in escalations:
        d = _day(e.get("created_at"))
        if fresh(d):
            data = e.get("data") or {}
            slot(d)["alerts"].append({"id": e["record_id"], "kind": "escalation", "agent": data.get("source") or "patient_companion",
                                      "text": data.get("summary") or "", "urgency": data.get("urgency"), "state": e.get("state")})
    for f in findings:
        if f.get("agent") != "safety_sentinel":
            continue
        d = _day(f.get("created_at"))
        # o achado do Sentinela e o encaminhamento que ele abriu descrevem o mesmo fato: mostra um só
        if fresh(d) and not (set(f.get("evidence_refs") or []) & covered_ci):
            slot(d)["alerts"].append({"id": f["finding_id"], "kind": "finding", "agent": "safety_sentinel",
                                      "text": f["text"], "urgency": None, "state": "registrado"})

    prescribed = _prescribed(prescription)
    day_list = []
    for i in range(days):
        d = today - timedelta(days=days - 1 - i)
        a = acc.get(d) or slot_empty()
        has = bool(a["cks"] or a["cs"]["count"] or a["watch"] is not None or a["alerts"])
        day_list.append({
            "date": d.isoformat(),
            "practice": {"camera_reps": a["cam"], "manual_reps": a["man"], "simulated_reps": a["sim"],
                         "simulated_records": a["sim_records"], "records": a["records"], "objects": a["objs"]},
            "did_activity": a["did"], "pain_max": a["pain"], "fatigue_max": a["fat"], "checkin_ids": a["cks"],
            "camera_sessions": a["cs"], "watch_active_seconds": a["watch"], "alerts": a["alerts"], "has_data": has,
        })

    def practiced(d: date) -> bool:
        return bool(acc.get(d) and acc[d]["practiced"])

    def block(a: date, b: date) -> dict[str, Any]:
        n = sum(1 for k in range((b - a).days + 1) if practiced(a + timedelta(days=k)))
        return {"inicio": a.isoformat(), "fim": b.isoformat(), "days_practiced": n, "days_planned": prescribed["sessions_per_week"]}

    per = periods(today)
    reps7 = sum(acc[d]["cam"] + acc[d]["man"] for d in acc if per["atual"][0] <= d <= today)
    pains7 = [acc[d]["pain"] for d in acc if per["atual"][0] <= d <= today and acc[d]["pain"] is not None]
    objects = sorted((b for b in by_obj.values() if b["object"] != NO_OBJECT), key=lambda b: (-b["records"], b["label"]))
    if NO_OBJECT in by_obj:
        objects.append(by_obj[NO_OBJECT])
    return {
        "period": {"inicio": (today - timedelta(days=days - 1)).isoformat(), "fim": today.isoformat()},
        "days": day_list,
        "prescribed": prescribed,
        "adherence": {k: block(*per[k]) for k in ("atual", "anterior")},
        "by_object": [{"object": b["object"], "label": b["label"], "records": b["records"], "days": len(b["dates"]),
                       "reps_total": b["reps_total"], "reps_mean": round(b["reps_total"] / b["records"], 1),
                       "camera_records": b["camera_records"], "checkin_ids": b["checkin_ids"]} for b in objects],
        "window_7d": {"inicio": per["atual"][0].isoformat(), "fim": per["atual"][1].isoformat()},
        "totals_7d": {"reps": reps7, "days_practiced": block(*per["atual"])["days_practiced"], "pain_max": max(pains7) if pains7 else None},
        "limitations": list(LIMITATIONS),
        "method": f"dashboard@{VERSION}",
    }


def slot_empty() -> dict[str, Any]:
    return {"cam": 0, "man": 0, "sim": 0, "sim_records": 0, "records": 0, "objs": [], "did": None, "pain": None, "fat": None, "cks": [],
            "cs": {"count": 0, "cycles_accepted": 0, "cycles_rejected": 0, "refs": []}, "watch": None, "alerts": [], "practiced": False}
