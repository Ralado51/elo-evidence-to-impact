"""Histórico SINTÉTICO para a demonstração do Progress Agent (comparação semana a semana).

Grava, para um participante de demonstração, check-ins (com prática: séries x repetições, origem
câmera/anotado e objeto bola/colher), um encaminhamento já revisado e janelas de relógio nos 13 dias
anteriores a hoje (nunca hoje: o check-in e o relógio ao vivo continuam sendo os da demo).
A semana anterior é majoritariamente com bola, anotada à mão; a atual alterna bola e colher, com câmera em alguns dias.
Tudo é marcado como sintético ("synthetic_seed": true), os registros têm id com prefixo "seed_"
e tudo pode ser removido com --remove.
Não toca no ledger v3 (contratos congelados): a câmera continua vindo só das sessões reais da demo.

Uso (dentro do container da API):
  python scripts/seed_agentic_history.py /data/agentic.db                # lista participantes do acompanhamento
  python scripts/seed_agentic_history.py /data/agentic.db <participant_id>
  python scripts/seed_agentic_history.py /data/agentic.db <participant_id> --remove
"""
from __future__ import annotations

import hashlib
import json
import math
import sqlite3
import sys
from datetime import datetime, timedelta, timezone

TZ = timezone(timedelta(hours=-3))
PREFIX = "seed_"
DEVICE_PREFIX = "dev_seed_historico"


def _tag(pid: str) -> str:
    """Sufixo estável por participante: vários participantes de demonstração podem ter histórico sintético ao mesmo tempo."""
    return hashlib.sha1(pid.encode()).hexdigest()[:8]


# (dias atrás, fez, dor, cansaço, minutos de relógio, intensidade, prática: (séries, repetições, origem, objeto))
# semana anterior mais irregular, quase toda com bola e anotada à mão
FATIGUE = {"pouco": "leve", "medio": "moderado", "muito": "intenso"}
ACTIVITY = {"activity_id": "seed_organizar_mesa", "activity_name": "Organizar a mesa"}
PLAN = [
    (13, "parcial", 5, "medio", 6, 0.8, (2, 8, "manual", "bola")), (11, "nao", 6, "muito", None, None, (0, 0, "manual", None)),
    (10, "sim", 5, "medio", 8, 0.9, (2, 10, "manual", "bola")), (8, "parcial", 4, "medio", 5, 0.7, (2, 9, "manual", "bola")),
    (6, "sim", 4, "pouco", 10, 1.0, (2, 12, "camera", "bola")), (5, "sim", 3, "pouco", 12, 1.1, (2, 7, "camera", "colher")),
    (4, "parcial", 3, "medio", 9, 1.0, (2, 12, "manual", "bola")), (2, "sim", 2, "pouco", 12, 1.2, (2, 8, "camera", "colher")),
    (1, "sim", 3, "pouco", 11, 1.1, (2, 6, "camera", "colher")),
]
ESCALATION_DAYS_AGO = 11  # dia do check-in "nao" com dor 6


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def remove(db: sqlite3.Connection, pid: str) -> None:
    device_id = f"{DEVICE_PREFIX}_{_tag(pid)}"
    db.execute("DELETE FROM ag_records WHERE participant_id=? AND record_id LIKE ?", (pid, PREFIX + "%"))
    db.execute("DELETE FROM ag_wearable_windows WHERE participant_id=? AND device_id=?", (pid, device_id))
    db.execute("DELETE FROM ag_devices WHERE device_id=? AND participant_id=?", (device_id, pid))
    db.commit()


def seed(db: sqlite3.Connection, pid: str) -> tuple[int, int]:
    row = db.execute("SELECT org_id FROM ag_consents WHERE participant_id=? UNION SELECT org_id FROM ag_devices WHERE participant_id=? LIMIT 1",
                     (pid, pid)).fetchone()
    if row is None:
        sys.exit(f"Participante {pid} ainda não usou o acompanhamento nem o relógio nesta instância; nada gravado.")
    org = row[0]
    remove(db, pid)
    tag, device_id = _tag(pid), f"{DEVICE_PREFIX}_{_tag(pid)}"
    today = datetime.now(TZ).replace(hour=0, minute=0, second=0, microsecond=0)
    now = iso(datetime.now(timezone.utc))
    # aparelho sintético já revogado: só existe para dar origem às janelas históricas
    db.execute("INSERT INTO ag_devices (device_id, token_hash, participant_id, org_id, device_model, platform, paired_at, expires_at, revoked_at) VALUES (?,?,?,?,?,?,?,?,?)",
               (device_id, hashlib.sha256(f"seed:{pid}".encode()).hexdigest(), pid, org, "Relógio (histórico sintético)", "seed",
                now, now, now))
    n_ck = n_win = 0
    for days, did, pain, fat, minutes, inten, (sets, reps, source, obj) in PLAN:
        day = today - timedelta(days=days)
        at = day + timedelta(hours=18, minutes=10 + days)
        practice = {**ACTIVITY, "sets": sets, "reps": reps, "source": source, "object": obj, "object_other": None}
        data = {"checkin": {"did_activity": did, "pain": pain, "fatigue": FATIGUE[fat], "needed_help": None, "note": None,
                            "during_activity": False, "practice": practice},
                "reply": "(histórico sintético)", "reply_origin": "seed", "flags": [], "actions": ["companion.checkin"],
                "run_id": None, "source": "relato do paciente", "synthetic_seed": True}
        db.execute("INSERT INTO ag_records (record_id, kind, participant_id, data, state, created_at, updated_at) VALUES (?,?,?,?,?,?,?)",
                   (f"{PREFIX}{tag}_chk_{days:02d}", "checkin", pid, json.dumps(data, sort_keys=True), "registrado", iso(at), iso(at)))
        n_ck += 1
        if days == ESCALATION_DAYS_AGO:
            esc = {"urgency": "media", "flags": ["dor_moderada"], "requires": "revisão da terapeuta", "synthetic_seed": True,
                   "summary": f"Paciente relatou que não realizou a atividade, dor {pain}/10, cansaço {FATIGUE[fat]}.",
                   "checkin_id": f"{PREFIX}{tag}_chk_{days:02d}", "reviewed_by": "seed", "reviewed_at": iso(at + timedelta(hours=2)),
                   "therapist_note": None}
            db.execute("INSERT INTO ag_records (record_id, kind, participant_id, data, state, created_at, updated_at) VALUES (?,?,?,?,?,?,?)",
                       (f"{PREFIX}{tag}_esc_{days:02d}", "escalation", pid, json.dumps(esc, sort_keys=True), "revisado", iso(at), iso(at + timedelta(hours=2))))
        if minutes:
            start = day + timedelta(hours=17, minutes=40)
            sess = f"seed-{day.date().isoformat()}"
            for i in range(minutes * 12):  # janelas de 5 s
                ws = start + timedelta(seconds=5 * i)
                wave = 0.5 + 0.5 * math.sin(i / 6)
                rms = round(inten * (0.35 + 0.9 * wave), 2)
                w = {"window_start": iso(ws), "window_end": iso(ws + timedelta(seconds=5)), "length_s": 5.0,
                     "accel": {"n": 250, "hz": 50.0, "rms_dyn": rms, "max_dyn": round(rms * 2.4, 2), "peaks": int(2 + 4 * wave), "unit": "m/s2"},
                     "hr": {"n": 5, "mean": float(round(78 + 14 * wave * inten)), "min": None, "max": None, "unit": "bpm"}, "on_wrist": True,
                     "quality_flags": [], "activity_label": "Organizar a mesa", "synthetic_seed": True}
                db.execute("INSERT INTO ag_wearable_windows (window_id, participant_id, device_id, device_session_id, window_start, window_end, data, received_at) VALUES (?,?,?,?,?,?,?,?)",
                           (f"{PREFIX}{tag}_win_{days:02d}_{i:04d}", pid, device_id, sess, w["window_start"], w["window_end"], json.dumps(w, sort_keys=True), now))
                n_win += 1
    db.commit()
    return n_ck, n_win


def main(argv: list[str]) -> None:
    if not argv:
        sys.exit(__doc__)
    db = sqlite3.connect(argv[0], timeout=10)
    if len(argv) == 1:
        rows = db.execute("SELECT DISTINCT participant_id FROM ag_consents UNION SELECT DISTINCT participant_id FROM ag_devices WHERE device_id NOT LIKE ?", (DEVICE_PREFIX + "%",)).fetchall()
        print("Participantes com acompanhamento ou relógio nesta instância:")
        for (p,) in rows:
            print(" ", p)
        return
    pid = argv[1]
    if "--remove" in argv:
        remove(db, pid)
        print(f"Histórico sintético removido de {pid}.")
        return
    ck, win = seed(db, pid)
    print(f"Histórico sintético gravado para {pid}: {ck} check-ins (e 1 encaminhamento revisado) e {win} janelas de relógio (13 dias anteriores a hoje).")


if __name__ == "__main__":
    main(sys.argv[1:])
