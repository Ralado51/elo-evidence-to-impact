"""Armazenamento da camada agentic (SQLite próprio, separado do v3.db)."""
from __future__ import annotations

import hashlib
import json
import secrets
import sqlite3
import threading
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

SCHEMA = """
CREATE TABLE IF NOT EXISTS ag_consents (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id TEXT NOT NULL, org_id TEXT NOT NULL,
  purpose TEXT NOT NULL, action TEXT NOT NULL CHECK (action IN ('granted','revoked')),
  at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ag_pairing_codes (
  code_hash TEXT PRIMARY KEY, participant_id TEXT NOT NULL, org_id TEXT NOT NULL,
  expires_at TEXT NOT NULL, used_at TEXT
);
CREATE TABLE IF NOT EXISTS ag_devices (
  device_id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL,
  participant_id TEXT NOT NULL, org_id TEXT NOT NULL,
  device_model TEXT NOT NULL, platform TEXT NOT NULL,
  paired_at TEXT NOT NULL, expires_at TEXT NOT NULL, revoked_at TEXT
);
CREATE TABLE IF NOT EXISTS ag_wearable_windows (
  window_id TEXT PRIMARY KEY, participant_id TEXT NOT NULL, device_id TEXT NOT NULL,
  device_session_id TEXT NOT NULL, window_start TEXT NOT NULL, window_end TEXT NOT NULL,
  data TEXT NOT NULL, received_at TEXT NOT NULL,
  UNIQUE (device_id, device_session_id, window_start)
);
CREATE INDEX IF NOT EXISTS ag_ww_p ON ag_wearable_windows (participant_id, window_start);
CREATE TABLE IF NOT EXISTS ag_runs (
  run_id TEXT PRIMARY KEY, participant_id TEXT, agent TEXT NOT NULL, agent_version TEXT NOT NULL,
  action TEXT NOT NULL, level TEXT NOT NULL, trigger TEXT NOT NULL,
  inputs TEXT NOT NULL, output TEXT, safety TEXT NOT NULL, status TEXT NOT NULL,
  started_at TEXT NOT NULL, finished_at TEXT
);
CREATE INDEX IF NOT EXISTS ag_runs_p ON ag_runs (participant_id, started_at);
CREATE TABLE IF NOT EXISTS ag_records (
  record_id TEXT PRIMARY KEY, kind TEXT NOT NULL, participant_id TEXT NOT NULL,
  data TEXT NOT NULL, state TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ag_records_p ON ag_records (participant_id, kind, created_at);
"""


def now_utc() -> datetime:
    return datetime.now(timezone.utc).replace(microsecond=0)


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_iso(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)


def _h(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:20]}"


class AgenticStore:
    def __init__(self, path: str = ":memory:") -> None:
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.lock = threading.RLock()
        with self.lock:
            self.db.executescript(SCHEMA)
            self.db.commit()

    # ---------- consentimento por finalidade (ledger append-only próprio) ----------
    def record_consent(self, participant_id: str, org_id: str, purpose: str, action: str) -> dict[str, Any]:
        at = iso(now_utc())
        with self.lock:
            cur = self.db.execute(
                "INSERT INTO ag_consents (participant_id, org_id, purpose, action, at) VALUES (?,?,?,?,?)",
                (participant_id, org_id, purpose, action, at),
            )
            if action == "revoked" and purpose == "wearable":
                self.db.execute(
                    "UPDATE ag_devices SET revoked_at=? WHERE participant_id=? AND revoked_at IS NULL",
                    (at, participant_id),
                )
            self.db.commit()
        return {"seq": cur.lastrowid, "purpose": purpose, "action": action, "at": at}

    def consent_state(self, participant_id: str) -> dict[str, dict[str, Any]]:
        with self.lock:
            rows = self.db.execute(
                "SELECT seq, purpose, action, at FROM ag_consents WHERE participant_id=? ORDER BY seq",
                (participant_id,),
            ).fetchall()
        state: dict[str, dict[str, Any]] = {}
        for r in rows:
            state[r["purpose"]] = {"active": r["action"] == "granted", "since": r["at"], "seq": r["seq"]}
        return state

    def has_consent(self, participant_id: str, purpose: str) -> bool:
        return bool(self.consent_state(participant_id).get(purpose, {}).get("active"))

    # ---------- pareamento do relógio ----------
    def issue_pairing_code(self, participant_id: str, org_id: str, ttl_minutes: int = 10) -> tuple[str, str]:
        code = f"{secrets.randbelow(1_000_000):06d}"
        expires = iso(now_utc() + timedelta(minutes=ttl_minutes))
        with self.lock:
            self.db.execute(
                "UPDATE ag_pairing_codes SET used_at=? WHERE participant_id=? AND used_at IS NULL",
                (iso(now_utc()), participant_id),
            )  # só um código ativo por participante
            self.db.execute(
                "INSERT OR REPLACE INTO ag_pairing_codes (code_hash, participant_id, org_id, expires_at, used_at) VALUES (?,?,?,?,NULL)",
                (_h(code), participant_id, org_id, expires),
            )
            self.db.commit()
        return code, expires

    def redeem_pairing_code(self, code: str, device_model: str, platform: str, ttl_days: int = 7) -> dict[str, Any] | None:
        now = now_utc()
        with self.lock:
            row = self.db.execute(
                "SELECT * FROM ag_pairing_codes WHERE code_hash=?", (_h(code),)
            ).fetchone()
            if row is None or row["used_at"] is not None or parse_iso(row["expires_at"]) < now:
                return None
            self.db.execute("UPDATE ag_pairing_codes SET used_at=? WHERE code_hash=?", (iso(now), _h(code)))
            raw = secrets.token_urlsafe(32)
            device_id = new_id("dev")
            expires = iso(now + timedelta(days=ttl_days))
            self.db.execute(
                "INSERT INTO ag_devices (device_id, token_hash, participant_id, org_id, device_model, platform, paired_at, expires_at) VALUES (?,?,?,?,?,?,?,?)",
                (device_id, _h(raw), row["participant_id"], row["org_id"], device_model[:80], platform[:40], iso(now), expires),
            )
            self.db.commit()
        return {"device_id": device_id, "device_token": raw, "participant_id": row["participant_id"], "expires_at": expires}

    def lookup_device(self, raw_token: str) -> dict[str, Any] | None:
        with self.lock:
            row = self.db.execute("SELECT * FROM ag_devices WHERE token_hash=?", (_h(raw_token),)).fetchone()
        if row is None or row["revoked_at"] is not None or parse_iso(row["expires_at"]) < now_utc():
            return None
        return dict(row)

    def list_devices(self, participant_id: str) -> list[dict[str, Any]]:
        with self.lock:
            rows = self.db.execute(
                "SELECT device_id, device_model, platform, paired_at, expires_at, revoked_at FROM ag_devices WHERE participant_id=? ORDER BY paired_at DESC",
                (participant_id,),
            ).fetchall()
        return [dict(r) for r in rows]

    def revoke_device(self, participant_id: str, device_id: str) -> bool:
        with self.lock:
            cur = self.db.execute(
                "UPDATE ag_devices SET revoked_at=? WHERE device_id=? AND participant_id=? AND revoked_at IS NULL",
                (iso(now_utc()), device_id, participant_id),
            )
            self.db.commit()
        return cur.rowcount > 0

    # ---------- janelas do relógio ----------
    def insert_windows(self, device: dict[str, Any], device_session_id: str, windows: list[dict[str, Any]]) -> tuple[int, int]:
        received = iso(now_utc())
        accepted = duplicates = 0
        with self.lock:
            for w in windows:
                try:
                    self.db.execute(
                        "INSERT INTO ag_wearable_windows (window_id, participant_id, device_id, device_session_id, window_start, window_end, data, received_at) VALUES (?,?,?,?,?,?,?,?)",
                        (new_id("win"), device["participant_id"], device["device_id"], device_session_id,
                         w["window_start"], w["window_end"], json.dumps(w, sort_keys=True), received),
                    )
                    accepted += 1
                except sqlite3.IntegrityError:
                    duplicates += 1  # reenvio da mesma janela: idempotente
            self.db.commit()
        return accepted, duplicates

    def windows(self, participant_id: str, since: str | None = None, device_session_id: str | None = None, limit: int = 5000) -> list[dict[str, Any]]:
        q = "SELECT w.window_id, w.device_id, w.device_session_id, w.data, w.received_at, d.device_model FROM ag_wearable_windows w JOIN ag_devices d USING (device_id) WHERE w.participant_id=?"
        args: list[Any] = [participant_id]
        if since:
            q += " AND w.window_start >= ?"
            args.append(since)
        if device_session_id:
            q += " AND w.device_session_id = ?"
            args.append(device_session_id)
        q += " ORDER BY w.window_start LIMIT ?"
        args.append(limit)
        with self.lock:
            rows = self.db.execute(q, args).fetchall()
        out = []
        for r in rows:
            d = json.loads(r["data"])
            d.update(window_id=r["window_id"], device_id=r["device_id"], device_session_id=r["device_session_id"],
                     received_at=r["received_at"], device_model=r["device_model"])
            out.append(d)
        return out

    # ---------- trilha de execução dos agentes ----------
    def start_run(self, run: dict[str, Any]) -> None:
        with self.lock:
            self.db.execute(
                "INSERT INTO ag_runs (run_id, participant_id, agent, agent_version, action, level, trigger, inputs, output, safety, status, started_at, finished_at) VALUES (:run_id,:participant_id,:agent,:agent_version,:action,:level,:trigger,:inputs,NULL,:safety,:status,:started_at,NULL)",
                {**run, "inputs": json.dumps(run["inputs"], sort_keys=True), "safety": json.dumps(run["safety"], sort_keys=True)},
            )
            self.db.commit()

    def finish_run(self, run_id: str, status: str, output: Any, safety: dict[str, Any]) -> None:
        with self.lock:
            self.db.execute(
                "UPDATE ag_runs SET status=?, output=?, safety=?, finished_at=? WHERE run_id=?",
                (status, json.dumps(output, sort_keys=True, default=str), json.dumps(safety, sort_keys=True), iso(now_utc()), run_id),
            )
            self.db.commit()

    def runs(self, participant_id: str, limit: int = 100) -> list[dict[str, Any]]:
        with self.lock:
            rows = self.db.execute(
                "SELECT * FROM ag_runs WHERE participant_id=? ORDER BY started_at DESC, rowid DESC LIMIT ?",
                (participant_id, limit),
            ).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            for k in ("inputs", "output", "safety"):
                d[k] = json.loads(d[k]) if d[k] else None
            out.append(d)
        return out

    # ---------- registros genéricos (check-ins, encaminhamentos, insights) ----------
    def put_record(self, kind: str, participant_id: str, data: dict[str, Any], state: str, record_id: str | None = None) -> dict[str, Any]:
        rid = record_id or new_id(kind[:3])
        ts = iso(now_utc())
        with self.lock:
            existing = self.db.execute("SELECT created_at FROM ag_records WHERE record_id=?", (rid,)).fetchone()
            created = existing["created_at"] if existing else ts
            self.db.execute(
                "INSERT OR REPLACE INTO ag_records (record_id, kind, participant_id, data, state, created_at, updated_at) VALUES (?,?,?,?,?,?,?)",
                (rid, kind, participant_id, json.dumps(data, sort_keys=True, default=str), state, created, ts),
            )
            self.db.commit()
        return {"record_id": rid, "kind": kind, "participant_id": participant_id, "data": data, "state": state, "created_at": created, "updated_at": ts}

    def get_record(self, record_id: str) -> dict[str, Any] | None:
        with self.lock:
            r = self.db.execute("SELECT * FROM ag_records WHERE record_id=?", (record_id,)).fetchone()
        if r is None:
            return None
        d = dict(r)
        d["data"] = json.loads(d["data"])
        return d

    def records(self, participant_id: str, kind: str, limit: int = 200) -> list[dict[str, Any]]:
        with self.lock:
            rows = self.db.execute(
                "SELECT * FROM ag_records WHERE participant_id=? AND kind=? ORDER BY created_at DESC, rowid DESC LIMIT ?",
                (participant_id, kind, limit),
            ).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["data"] = json.loads(d["data"])
            out.append(d)
        return out
