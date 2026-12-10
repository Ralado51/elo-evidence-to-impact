"""Wearable Agent (determinístico): valida, normaliza e resume janelas do relógio.

Limite declarado: o relógio no punho contextualiza movimento de braço/punho e
frequência cardíaca. NÃO mede abertura dos dedos nem execução correta.
"""
from __future__ import annotations

import math
from collections import defaultdict
from datetime import timedelta
from typing import Any

from ..errors import AgenticError
from ..store import iso, now_utc, parse_iso
from ..textutil import pl

AGENT = "wearable_agent"
VERSION = "1.0.0"
ACTIVE_RMS = 0.5          # m/s² de aceleração dinâmica (sem gravidade): limiar de "punho em movimento"
HR_MIN, HR_MAX = 30, 220  # faixa fisiologicamente plausível para aceitar a amostra
MAX_WINDOWS_PER_BATCH = 240
LIMITATIONS = [
    "O relógio no punho não mede abertura nem fechamento dos dedos.",
    "Movimento do punho não comprova execução correta da atividade.",
    "Frequência cardíaca óptica pode falhar com movimento, pele, ajuste da pulseira ou posição.",
    "Janelas ausentes indicam ausência de dado, não ausência de atividade.",
]


def _num(v: Any, lo: float, hi: float, name: str) -> float | None:
    if v is None:
        return None
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        raise AgenticError("BAD_REQUEST", f"{name} deve ser número finito")
    if v < lo or v > hi:
        raise AgenticError("BAD_REQUEST", f"{name} fora da faixa [{lo}, {hi}]")
    return float(v)


def normalize_window(raw: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise AgenticError("BAD_REQUEST", "janela inválida")
    try:
        start, end = parse_iso(str(raw["window_start"])), parse_iso(str(raw["window_end"]))
    except (KeyError, ValueError):
        raise AgenticError("BAD_REQUEST", "window_start/window_end ISO-8601 obrigatórios")
    length = (end - start).total_seconds()
    if not (1 <= length <= 60):
        raise AgenticError("BAD_REQUEST", "janela deve ter entre 1 e 60 segundos")
    if start > now_utc() + timedelta(minutes=10):
        raise AgenticError("BAD_REQUEST", "janela no futuro (relógio do aparelho desajustado?)")
    acc = raw.get("accel") or {}
    hr = raw.get("hr") or {}
    out = {
        "window_start": iso(start), "window_end": iso(end), "length_s": round(length, 2),
        "accel": {
            "n": int(_num(acc.get("n", 0), 0, 100000, "accel.n") or 0),
            "hz": _num(acc.get("hz"), 0, 1000, "accel.hz"),
            "rms_dyn": _num(acc.get("rms_dyn"), 0, 200, "accel.rms_dyn"),
            "max_dyn": _num(acc.get("max_dyn"), 0, 400, "accel.max_dyn"),
            "peaks": int(_num(acc.get("peaks", 0), 0, 1000, "accel.peaks") or 0),
            "unit": "m/s2",
        },
        "hr": {
            "n": int(_num(hr.get("n", 0), 0, 10000, "hr.n") or 0),
            "mean": _num(hr.get("mean"), 0, 1000, "hr.mean"),
            "min": _num(hr.get("min"), 0, 1000, "hr.min"),
            "max": _num(hr.get("max"), 0, 1000, "hr.max"),
            "unit": "bpm",
        },
        "on_wrist": raw.get("on_wrist") if isinstance(raw.get("on_wrist"), bool) else None,
        "activity_label": str(raw.get("activity_label"))[:40] if raw.get("activity_label") else None,
    }
    # qualidade por janela: nunca inventa valor, só marca
    flags = []
    if out["accel"]["n"] == 0 or out["accel"]["rms_dyn"] is None:
        flags.append("accel_missing")
    elif out["accel"]["hz"] and out["accel"]["n"] < 0.6 * out["accel"]["hz"] * length:
        flags.append("accel_sparse")
    m = out["hr"]["mean"]
    if out["hr"]["n"] == 0 or m is None:
        flags.append("hr_missing")
    elif not (HR_MIN <= m <= HR_MAX):
        flags.append("hr_implausible")
        out["hr"].update(mean=None, min=None, max=None)  # valor implausível é descartado e sinalizado, não corrigido
    if out["on_wrist"] is False:
        flags.append("off_wrist")
    out["quality_flags"] = flags
    return out


def normalize_batch(body: dict[str, Any]) -> tuple[str, list[dict[str, Any]]]:
    sid = str(body.get("device_session_id") or "").strip()
    if not (4 <= len(sid) <= 64):
        raise AgenticError("BAD_REQUEST", "device_session_id obrigatório (4–64 caracteres)")
    windows = body.get("windows")
    if not isinstance(windows, list) or not windows:
        raise AgenticError("BAD_REQUEST", "windows deve ser lista não vazia")
    if len(windows) > MAX_WINDOWS_PER_BATCH:
        raise AgenticError("PAYLOAD_TOO_LARGE", f"máximo de {MAX_WINDOWS_PER_BATCH} janelas por lote")
    return sid, [normalize_window(w) for w in windows]


def summarize(windows: list[dict[str, Any]]) -> dict[str, Any]:
    by_session: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for w in windows:
        by_session[w["device_session_id"]].append(w)
    sessions = []
    for sid, ws in by_session.items():
        ws.sort(key=lambda w: w["window_start"])
        start, end = parse_iso(ws[0]["window_start"]), parse_iso(ws[-1]["window_end"])
        span = max(1.0, (end - start).total_seconds())
        covered = sum(w["length_s"] for w in ws)
        gaps = []
        for a, b in zip(ws, ws[1:]):
            gap = (parse_iso(b["window_start"]) - parse_iso(a["window_end"])).total_seconds()
            if gap > 10:
                gaps.append({"from": a["window_end"], "to": b["window_start"], "seconds": round(gap)})
        acc_ok = [w for w in ws if "accel_missing" not in w["quality_flags"]]
        active = [w for w in acc_ok if (w["accel"]["rms_dyn"] or 0) >= ACTIVE_RMS]
        hr_ok = [w for w in ws if w["hr"]["mean"] is not None]
        hr_vals = [w["hr"]["mean"] for w in hr_ok]
        coverage = covered / span
        acc_cov = len(acc_ok) / len(ws)
        quality = "boa" if coverage >= 0.9 and acc_cov >= 0.9 else ("parcial" if coverage >= 0.5 and acc_cov >= 0.5 else "insuficiente")
        ids = [w["window_id"] for w in ws]
        s = {
            "device_session_id": sid,
            "device_model": ws[0].get("device_model"),
            "activity_label": next((w["activity_label"] for w in ws if w.get("activity_label")), None),
            "start": iso(start), "end": iso(end), "duration_s": round(span),
            "windows": len(ws), "coverage_pct": round(100 * min(1.0, coverage)),
            "gaps": gaps, "quality": quality,
            "wrist_motion": {
                "active_windows": len(active), "observed_windows": len(acc_ok),
                "active_seconds": round(sum(w["length_s"] for w in active)),
                "peaks_total": sum(w["accel"]["peaks"] for w in acc_ok),
                "rms_dyn_mean": round(sum(w["accel"]["rms_dyn"] for w in acc_ok) / len(acc_ok), 2) if acc_ok else None,
                "unit": "m/s2",
            },
            "heart_rate": {
                "windows_with_data": len(hr_ok), "coverage_pct": round(100 * len(hr_ok) / len(ws)),
                "mean": round(sum(hr_vals) / len(hr_vals)) if hr_vals else None,
                "min": round(min(hr_vals)) if hr_vals else None,
                "max": round(max(hr_vals)) if hr_vals else None,
                "unit": "bpm",
            },
            "quality_flags": sorted({f for w in ws for f in w["quality_flags"]}),
            "evidence_refs": ids,
        }
        s["statements"] = _statements(s)
        sessions.append(s)
    sessions.sort(key=lambda s: s["start"], reverse=True)
    return {"sessions": sessions, "limitations": LIMITATIONS, "source": "wearable", "method": f"{AGENT}@{VERSION}"}


def _statements(s: dict[str, Any]) -> list[dict[str, Any]]:
    refs = s["evidence_refs"]
    first_last = [refs[0], refs[-1]] if refs else []
    wm, hr = s["wrist_motion"], s["heart_rate"]
    out = [{
        "kind": "observado",
        "text": f"O relógio registrou {s['duration_s']} s de dados, com {s['coverage_pct']}% de cobertura e qualidade {s['quality']}.",
        "evidence_refs": first_last,
    }]
    if wm["observed_windows"]:
        out.append({
            "kind": "observado",
            "text": f"Movimento do punho acima do limiar em {wm['active_seconds']} s ({wm['active_windows']} de {wm['observed_windows']} janelas observadas).",
            "evidence_refs": first_last,
        })
    if hr["mean"] is not None:
        out.append({
            "kind": "medido",
            "text": f"Frequência cardíaca média de {hr['mean']} bpm (mín. {hr['min']}, máx. {hr['max']}) em {hr['coverage_pct']}% das janelas.",
            "evidence_refs": first_last,
        })
    else:
        out.append({"kind": "desconhecido", "text": "Frequência cardíaca indisponível nesta sessão.", "evidence_refs": first_last})
    if s["gaps"]:
        out.append({"kind": "desconhecido", "text": f"{pl(len(s['gaps']), "intervalo", "intervalos")} sem dados do relógio; não significa que a atividade parou.", "evidence_refs": first_last})
    return out
