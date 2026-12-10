"""Rotas /api/agentic/v1 — camada aditiva, sem alterar o contrato v3."""
from __future__ import annotations

import json
import time
from datetime import timedelta
from collections import defaultdict, deque
from typing import Any

from fastapi import APIRouter, Request

from ..v3.authz import Principal, has_active_care_link
from .agents import companion as companion_agent
from .agents import dashboard as dashboard_agent
from .agents import insight as insight_agent
from .agents import movement as movement_agent
from .agents import progress as progress_agent
from .agents import specialists
from .swarm import DIRECT_AGENTS, MANIFEST, MAX_DEPTH, Swarm
from .agents import wearable as wearable_agent
from .errors import AgenticError
from .orchestrator import Orchestrator
from .safety import ACTIONS, AGENT_GRANTS, EvidenceSafetyEngine
from .store import AgenticStore, iso, now_utc
from .textutil import pl

PURPOSES = {
    "wearable": "Coletar movimento do punho e frequência cardíaca do relógio durante as atividades prescritas.",
    "companion": "Receber lembretes e check-ins do acompanhamento entre sessões.",
}


class AgenticContext:
    def __init__(self, path: str, v3_store, v3_auth, llm=None) -> None:
        self.store = AgenticStore(path)
        self.safety = EvidenceSafetyEngine(self.store)
        self.orch = Orchestrator(self.store, self.safety)
        self.swarm = Swarm(self.store, self.safety, self.orch)
        self.v3_store = v3_store
        self.v3_auth = v3_auth
        from ..llm import OpenAICompatibleClient

        self.llm = llm
        if isinstance(llm, OpenAICompatibleClient):  # timeout curto: a demo não pode esperar minutos
            self.llm = OpenAICompatibleClient(llm.base_url, llm._api_key, llm.model, timeout=12.0)
        self._pair_fail: dict[str, deque] = defaultdict(deque)

    # ---------- identidade e escopo ----------
    def principal(self, request: Request) -> Principal:
        try:
            return self.v3_auth.require_principal(request)
        except Exception:
            raise AgenticError("UNAUTHENTICATED", "Sessão ausente ou expirada.")

    def participant_org(self, participant_id: str) -> str:
        p = self.v3_store.get_latest_entity(participant_id, entity_type="participant")
        if p is None:
            raise AgenticError("NOT_FOUND", "Participante não encontrado.")
        return p["org_id"]

    def require_access(self, pr: Principal, participant_id: str, *, therapist_only: bool = False) -> str:
        org = self.participant_org(participant_id)
        if pr.role == "participant" and not therapist_only and pr.id == participant_id:
            return org
        if pr.role == "therapist" and has_active_care_link(pr, participant_id, self.v3_store.latest_care_links(participant_id), scope_org_id=org):
            return org
        raise AgenticError("NOT_FOUND", "Participante não encontrado.")  # não revela existência

    def require_participant(self, pr: Principal) -> str:
        if pr.role != "participant":
            raise AgenticError("FORBIDDEN", "Somente o participante.")
        return self.participant_org(pr.id)

    def device(self, request: Request) -> dict[str, Any]:
        h = request.headers.get("authorization", "")
        parts = h.split(" ")
        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise AgenticError("UNAUTHENTICATED", "Token do dispositivo ausente.")
        dev = self.store.lookup_device(parts[1].strip())
        if dev is None:
            raise AgenticError("UNAUTHENTICATED", "Dispositivo não pareado, expirado ou revogado.")
        return dev

    def pair_throttle(self, who: str, failed: bool | None = None) -> None:
        q, now = self._pair_fail[who], time.monotonic()
        while q and now - q[0] > 600:
            q.popleft()
        if failed is None and len(q) >= 10:
            raise AgenticError("TOO_MANY_ATTEMPTS", "Muitas tentativas de pareamento. Aguarde alguns minutos.")
        if failed:
            q.append(now)


async def _json(request: Request) -> dict[str, Any]:
    raw = await request.body()
    if len(raw) > 512_000:
        raise AgenticError("PAYLOAD_TOO_LARGE", "Corpo muito grande.")
    try:
        body = json.loads(raw or b"{}")
    except ValueError:
        raise AgenticError("BAD_REQUEST", "JSON inválido.")
    if not isinstance(body, dict):
        raise AgenticError("BAD_REQUEST", "Corpo deve ser objeto JSON.")
    return body


def create_agentic_router(ctx: AgenticContext) -> APIRouter:
    r = APIRouter(prefix="/api/agentic/v1")
    st = ctx.store

    def cached_run(pid: str, *, agent: str, version: str, action: str, trigger: str, inputs: dict[str, Any], fn) -> dict[str, Any]:
        """Leitura que pode precisar de um agente, sem sujar a trilha.

        - Sem permissão ou sem consentimento: devolve o estado (`status` "denied") SEM gravar execução; nada é tentado de novo.
        - Mesmas entradas, mesma versão e última execução do agente com sucesso: reutiliza essa execução (`reused`).
        - Só uma mudança real (entradas novas, versão nova ou consentimento concedido) grava uma nova execução.
        """
        verdict = ctx.safety.authorize_action(agent, action, pid)
        if not verdict.allowed:
            return {"run_id": None, "status": "denied", "safety": verdict.as_dict(), "output": None, "reused": False}
        # procura entre as últimas execuções deste agente/ação (janelas diferentes, como 14 e 28 dias, não se desfazem entre si)
        mine = [x for x in st.runs(pid, limit=100) if x["agent"] == agent and x["action"] == action][:8]
        prev = next((x for x in mine if x["status"] == "succeeded" and x["agent_version"] == version and x["inputs"]["summary"] == inputs), None)
        if prev:
            return {"run_id": prev["run_id"], "status": "succeeded", "safety": prev["safety"], "output": prev["output"], "reused": True}
        res = ctx.orch.run(agent=agent, agent_version=version, action=action, participant_id=pid, trigger=trigger, inputs=inputs, fn=fn)
        return {**res, "reused": False}

    @r.get("/health")
    def health() -> dict[str, Any]:
        return {"status": "ok", "llm": ctx.llm is not None, "time": iso(now_utc())}

    @r.get("/policy")
    def policy() -> dict[str, Any]:
        """Matriz pública de autonomia (transparência para a banca e para a terapeuta)."""
        return {"actions": ACTIONS, "agents": {a: sorted(g) for a, g in AGENT_GRANTS.items()}, "purposes": PURPOSES}

    # ---------- consentimento do participante ----------
    @r.get("/me/consents")
    def my_consents(request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_participant(pr)
        state = st.consent_state(pr.id)
        return {"purposes": [{"purpose": k, "description": v, **state.get(k, {"active": False})} for k, v in PURPOSES.items()]}

    @r.post("/me/consents")
    async def set_consent(request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        org = ctx.require_participant(pr)
        body = await _json(request)
        purpose, action = body.get("purpose"), body.get("action")
        if purpose not in PURPOSES or action not in ("granted", "revoked"):
            raise AgenticError("BAD_REQUEST", "purpose ou action inválidos.")
        return st.record_consent(pr.id, org, purpose, action)

    # ---------- pareamento do relógio ----------
    @r.post("/me/wearable/pairing-code")
    def pairing_code(request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        org = ctx.require_participant(pr)
        if not st.has_consent(pr.id, "wearable"):
            raise AgenticError("CONSENT_REQUIRED", "Autorize o uso do relógio antes de parear.")
        code, expires = st.issue_pairing_code(pr.id, org)
        return {"code": code, "expires_at": expires}

    @r.get("/me/wearable/devices")
    def my_devices(request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_participant(pr)
        return {"devices": st.list_devices(pr.id)}

    @r.post("/me/wearable/devices/{device_id}/revoke")
    def revoke_device(device_id: str, request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_participant(pr)
        if not st.revoke_device(pr.id, device_id):
            raise AgenticError("NOT_FOUND", "Dispositivo não encontrado.")
        return {"device_id": device_id, "revoked": True}

    @r.post("/wearable/pair")
    async def pair(request: Request) -> dict[str, Any]:
        who = request.client.host if request.client else "?"
        ctx.pair_throttle(who)
        body = await _json(request)
        code = str(body.get("code", "")).strip()
        if not (len(code) == 6 and code.isdigit()):
            ctx.pair_throttle(who, failed=True)
            raise AgenticError("BAD_REQUEST", "Código deve ter 6 dígitos.")
        res = st.redeem_pairing_code(code, str(body.get("device_model") or "desconhecido"), str(body.get("platform") or "wear_os"))
        if res is None:
            ctx.pair_throttle(who, failed=True)
            raise AgenticError("UNAUTHENTICATED", "Código inválido, usado ou expirado.")
        if not st.has_consent(res["participant_id"], "wearable"):
            st.revoke_device(res["participant_id"], res["device_id"])
            raise AgenticError("CONSENT_REQUIRED", "Consentimento do relógio foi revogado.")
        return {"device_id": res["device_id"], "device_token": res["device_token"], "expires_at": res["expires_at"]}

    @r.post("/wearable/batches")
    async def ingest(request: Request) -> dict[str, Any]:
        dev = ctx.device(request)
        ctx.safety.require("wearable_agent", "wearable.normalize", dev["participant_id"])
        sid, windows = wearable_agent.normalize_batch(await _json(request))
        accepted, dup = st.insert_windows(dev, sid, windows)
        if accepted:
            ctx.swarm.emit(dev["participant_id"], dev["org_id"], "wearable.batch_received",
                           {"device_session_id": sid, "accepted": accepted}, source="relógio")
        return {"accepted": accepted, "duplicates": dup, "server_time": iso(now_utc())}

    # ---------- leitura (terapeuta vinculada ou o próprio participante) ----------
    @r.get("/participants/{pid}/wearable/live")
    def live(pid: str, request: Request, seconds: int = 90) -> dict[str, Any]:
        ctx.require_access(ctx.principal(request), pid)
        seconds = max(10, min(seconds, 900))
        since = iso(now_utc() - timedelta(seconds=seconds))
        ws = st.windows(pid, since=since)
        return {"windows": ws[-180:], "server_time": iso(now_utc()), "source": "wearable", "limitations": wearable_agent.LIMITATIONS}

    def wearable_summary(pid: str, trigger: str, days: int) -> dict[str, Any]:
        days = max(1, min(days, 90))
        since = iso(now_utc() - timedelta(days=days))
        ws = st.windows(pid, since=since)
        inputs = {"windows": len(ws), "last_window": ws[-1]["window_id"] if ws else None, "days": days}
        res = cached_run(pid, agent=wearable_agent.AGENT, version=wearable_agent.VERSION, action="wearable.summarize",
                         trigger=trigger, inputs=inputs, fn=lambda: wearable_agent.summarize(ws))
        if res["status"] != "succeeded":  # sem consentimento: sem leitura do relógio, e isso fica explícito (sem gravar execução)
            return {"run_id": None, "sessions": [], "limitations": wearable_agent.LIMITATIONS, "source": "wearable",
                    "state": "sem_consentimento", "unavailable": "; ".join(res["safety"]["reasons"])}
        return {"run_id": res["run_id"], **({"reused": True} if res["reused"] else {}), **res["output"]}

    @r.get("/participants/{pid}/wearable/summary")
    def summary(pid: str, request: Request, days: int = 14) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_access(pr, pid)
        return wearable_summary(pid, f"read:{pr.role}", days)

    def movement_summary(pid: str, trigger: str, days: int) -> dict[str, Any]:
        since = iso(now_utc() - timedelta(days=max(1, min(days, 90))))
        evs = ctx.v3_store.get_participant_events(pid)
        inputs = {"events": len(evs), "last_event": evs[-1].get("event_id") if evs else None, "days": days}
        res = cached_run(pid, agent=movement_agent.AGENT, version=movement_agent.VERSION, action="movement.summarize",
                         trigger=trigger, inputs=inputs, fn=lambda: movement_agent.summarize(evs, since))
        if res["status"] != "succeeded":
            return {"run_id": None, "sessions": [], "limitations": movement_agent.LIMITATIONS,
                    "state": "sem_permissao", "unavailable": "; ".join(res["safety"]["reasons"])}
        return {"run_id": res["run_id"], **({"reused": True} if res["reused"] else {}), **res["output"]}

    @r.get("/participants/{pid}/movement/summary")
    def movement_read(pid: str, request: Request, days: int = 14) -> dict[str, Any]:
        pr = ctx.principal(request)
        org = ctx.require_access(pr, pid, therapist_only=True)
        out = movement_summary(pid, f"read:{pr.role}", days)
        if not out.get("reused") and out.get("sessions"):  # sessões novas no núcleo v3 acordam o enxame
            ctx.swarm.emit(pid, org, "camera.sessions_changed", {"sessions": len(out["sessions"])}, source="câmera (núcleo v3)")
        return out

    def progress_compare(pid: str, trigger: str) -> dict[str, Any]:
        today = now_utc().astimezone(progress_agent.TZ).date()
        mov = movement_summary(pid, "progress", 14)
        wear = wearable_summary(pid, "progress", 14)
        cks = st.records(pid, "checkin", limit=500)
        inputs = {"today": today.isoformat(), "movement_run": mov["run_id"], "wearable_run": wear["run_id"],
                  "checkins": len(cks), "last_checkin": cks[0]["record_id"] if cks else None}
        known = {r for s in mov["sessions"] for r in s.get("evidence_refs", [])}
        known |= {r for s in wear["sessions"] for r in s.get("evidence_refs", [])}
        known |= {c["record_id"] for c in cks}

        def work() -> dict[str, Any]:
            out = progress_agent.compare(mov, wear, cks, today)
            ok, blocked = ctx.safety.check_statements(out["statements"], known)
            return {**out, "statements": ok, "blocked_claims": blocked,
                    "inputs_runs": [x for x in (mov["run_id"], wear["run_id"]) if x],
                    "autonomy": "N1 — comparação descritiva; interpretação é da terapeuta"}

        res = cached_run(pid, agent=progress_agent.AGENT, version=progress_agent.VERSION, action="progress.compare",
                         trigger=trigger, inputs=inputs, fn=work)
        if res["status"] != "succeeded":
            raise AgenticError("ACTION_NOT_PERMITTED", "; ".join(res["safety"]["reasons"]), {"run_id": res["run_id"]})
        return {"run_id": res["run_id"], **({"reused": True} if res["reused"] else {}), **res["output"]}

    @r.get("/participants/{pid}/progress")
    def progress_read(pid: str, request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_access(pr, pid, therapist_only=True)
        return progress_compare(pid, f"read:{pr.role}")

    @r.get("/participants/{pid}/dashboard")
    def dashboard(pid: str, request: Request, days: int = 14) -> dict[str, Any]:
        """Agregação diária só de leitura (sem execução do orquestrador e sem evento de enxame)."""
        ctx.require_access(ctx.principal(request), pid, therapist_only=True)
        days = max(7, min(days, 28))
        mov = movement_summary(pid, "dashboard", max(days, 14))
        wear = wearable_summary(pid, "dashboard", max(days, 14))
        return dashboard_agent.build(
            st.records(pid, "checkin", limit=500), mov["sessions"], wear["sessions"], st.records(pid, "escalation", limit=200),
            [f for f in ctx.swarm.board(pid) if f["agent"] == "safety_sentinel"], _prescription(pid),
            now_utc().astimezone(progress_agent.TZ).date(), days)

    @r.get("/participants/{pid}/consents")
    def participant_consents(pid: str, request: Request) -> dict[str, Any]:
        ctx.require_access(ctx.principal(request), pid)
        state = st.consent_state(pid)
        return {"purposes": [{"purpose": k, **state.get(k, {"active": False})} for k in PURPOSES], "devices": st.list_devices(pid)}

    @r.get("/participants/{pid}/agent-runs")
    def runs(pid: str, request: Request) -> dict[str, Any]:
        ctx.require_access(ctx.principal(request), pid, therapist_only=True)
        return {"runs": st.runs(pid)}

    # ---------- Patient Companion ----------
    def _prescription(pid: str):
        try:
            return ctx.v3_store.get_current_prescription(pid)
        except Exception:
            return None

    @r.get("/me/companion")
    def my_companion(request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_participant(pr)
        return {
            "consent": st.consent_state(pr.id).get("companion", {"active": False}),
            "reminder": companion_agent.reminder_text(_prescription(pr.id)),
            "checkins": st.records(pr.id, "checkin", limit=10),
        }

    @r.post("/me/checkins")
    async def checkin(request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        org = ctx.require_participant(pr)
        ci = companion_agent.validate_checkin(await _json(request))
        prev = next((c["data"]["checkin"].get("pain") for c in st.records(pr.id, "checkin", limit=1)), None)

        def work() -> dict[str, Any]:
            d = companion_agent.decide(ci, prev)
            for action in d["actions"][1:]:
                ctx.safety.require(companion_agent.AGENT, action, pr.id)
            text, origin = companion_agent.llm_rewrite(ctx.llm, d["reply"], ctx.safety.check_text)
            return {**d, "reply": text, "reply_origin": origin}

        res = ctx.orch.run(agent=companion_agent.AGENT, agent_version=companion_agent.VERSION, action="companion.checkin",
                           participant_id=pr.id, trigger="participant:checkin",
                           inputs={"did_activity": ci["did_activity"], "pain": ci["pain"], "has_note": bool(ci["note"])},
                           fn=work)
        if res["status"] != "succeeded":
            raise AgenticError("CONSENT_REQUIRED", "Autorize o acompanhamento antes de enviar o check-in.", {"run_id": res["run_id"]})
        out = res["output"]
        rec = st.put_record("checkin", pr.id, {
            "checkin": ci, "reply": out["reply"], "reply_origin": out["reply_origin"], "flags": out["flags"],
            "actions": out["actions"], "run_id": res["run_id"], "source": "relato do paciente",
        }, state="registrado")
        esc = None
        if out["escalation"]:
            esc = st.put_record("escalation", pr.id, {**out["escalation"], "checkin_id": rec["record_id"],
                                                      "run_id": res["run_id"], "org_id": org}, state="aberto")
        ctx.swarm.emit(pr.id, org, "checkin.received", {"checkin_id": rec["record_id"], "pain": ci["pain"],
                       "escalated": esc is not None}, source=companion_agent.AGENT)
        return {"checkin_id": rec["record_id"], "reply": out["reply"], "reply_origin": out["reply_origin"],
                "paused": "companion.pause_activity" in out["actions"], "escalated": esc is not None,
                "urgency": esc["data"]["urgency"] if esc else None, "run_id": res["run_id"]}

    @r.get("/participants/{pid}/companion")
    def companion_view(pid: str, request: Request) -> dict[str, Any]:
        ctx.require_access(ctx.principal(request), pid, therapist_only=True)
        return {"checkins": st.records(pid, "checkin", limit=50), "escalations": st.records(pid, "escalation", limit=50),
                "reminder": companion_agent.reminder_text(_prescription(pid))}

    @r.post("/participants/{pid}/escalations/{rid}/ack")
    async def ack(pid: str, rid: str, request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_access(pr, pid, therapist_only=True)
        rec = st.get_record(rid)
        if rec is None or rec["participant_id"] != pid or rec["kind"] != "escalation":
            raise AgenticError("NOT_FOUND", "Encaminhamento não encontrado.")
        body = await _json(request)
        data = {**rec["data"], "reviewed_by": pr.id, "reviewed_at": iso(now_utc()),
                "therapist_note": str(body.get("note") or "")[:500] or None}
        return st.put_record("escalation", pid, data, state="revisado", record_id=rid)

    # ---------- Clinical Insight (rascunho N1 → revisão humana) ----------
    @r.post("/safety/check")
    async def safety_check(request: Request) -> dict[str, Any]:
        """Mostra, ao vivo, como o Safety Engine trata uma frase (demonstração e treino)."""
        ctx.principal(request)
        body = await _json(request)
        text = str(body.get("text") or "")[:400]
        refs = [r for r in body.get("evidence_refs", []) if isinstance(r, str)][:20]
        known = set(refs) if body.get("assume_refs_exist") else set()
        ok, blocked = ctx.safety.check_statements([{"kind": "observado", "text": text, "evidence_refs": refs}], known)
        return {"allowed": bool(ok), "reasons": blocked[0]["blocked_reasons"] if blocked else []}

    @r.post("/participants/{pid}/insights/draft")
    def insight_draft(pid: str, request: Request, days: int = 14) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_access(pr, pid, therapist_only=True)
        days = max(1, min(days, 90))
        since = iso(now_utc() - timedelta(days=days))
        mov = movement_summary(pid, "insight", days)
        wear = wearable_summary(pid, "insight", days)
        cks = [c for c in st.records(pid, "checkin", limit=200) if c["created_at"] >= since]
        escs = [e for e in st.records(pid, "escalation", limit=200) if e["created_at"] >= since]
        presc = _prescription(pid)
        catalog = insight_agent.build_evidence(mov, wear, cks, escs, presc)

        def work() -> dict[str, Any]:
            origin, questions = "regras", None
            if ctx.llm is not None:
                try:
                    stmts, questions = insight_agent.draft_llm(ctx.llm, catalog)
                    origin = "llm"
                except Exception as exc:
                    stmts, origin = insight_agent.draft_rules(mov, wear, cks, escs, presc), f"regras (LLM falhou: {type(exc).__name__})"
            else:
                stmts = insight_agent.draft_rules(mov, wear, cks, escs, presc)
            ok, blocked = ctx.safety.check_statements(stmts, set(catalog))
            return {"statements": ok, "blocked": blocked, "origin": origin,
                    "questions": questions or insight_agent.default_questions(cks, escs)}

        res = ctx.orch.run(agent=insight_agent.AGENT, agent_version=insight_agent.VERSION, action="insight.draft",
                           participant_id=pid, trigger=f"therapist:{pr.id}",
                           inputs={"days": days, "evidence": len(catalog)}, fn=work)
        out = res["output"]
        sources = [n for n, ok_ in (("câmera", mov["sessions"]), ("relógio", wear["sessions"]),
                                    ("relato do paciente", cks), ("plano da terapeuta", presc)) if ok_]
        data = {
            "period": {"since": since, "until": iso(now_utc()), "days": days},
            "sources": sources, "statements": out["statements"], "blocked_claims": out["blocked"],
            "questions": out["questions"],
            "limitations": movement_agent.LIMITATIONS + wearable_agent.LIMITATIONS[:2],
            "evidence": catalog,
            "method": {"agent": insight_agent.AGENT, "version": insight_agent.VERSION, "origin": out["origin"],
                       "run_id": res["run_id"], "inputs_runs": [mov["run_id"], wear["run_id"]]},
            "autonomy": "N1 — rascunho; publicação exige revisão da terapeuta",
        }
        rec = st.put_record("insight", pid, data, state="rascunho")
        ctx.swarm.emit(pid, ctx.participant_org(pid), "insight.drafted", {"record_id": rec["record_id"]}, source=insight_agent.AGENT)
        return st.get_record(rec["record_id"]) or rec

    @r.get("/participants/{pid}/insights")
    def insights(pid: str, request: Request) -> dict[str, Any]:
        ctx.require_access(ctx.principal(request), pid, therapist_only=True)
        return {"insights": st.records(pid, "insight", limit=20)}

    @r.post("/participants/{pid}/insights/{rid}/review")
    async def insight_review(pid: str, rid: str, request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        ctx.require_access(pr, pid, therapist_only=True)
        rec = st.get_record(rid)
        if rec is None or rec["participant_id"] != pid or rec["kind"] != "insight":
            raise AgenticError("NOT_FOUND", "Insight não encontrado.")
        if rec["state"] != "rascunho":
            raise AgenticError("CONFLICT", "Este insight já foi revisado.")
        body = await _json(request)
        decision = body.get("decision")
        if decision not in ("approve", "reject", "correct"):
            raise AgenticError("BAD_REQUEST", "decision deve ser approve, reject ou correct.")
        data = {**rec["data"], "review": {"by": pr.id, "at": iso(now_utc()), "decision": decision,
                                          "note": str(body.get("note") or "")[:1000] or None}}
        if decision == "correct":
            new = []
            for s in body.get("statements", [])[:20]:
                if not isinstance(s, dict) or not str(s.get("text", "")).strip():
                    continue
                refs = [x for x in s.get("evidence_refs", []) if isinstance(x, str) and x in rec["data"]["evidence"]]
                warn = [b["reason"] for b in ctx.safety.check_text(str(s["text"]))]
                new.append({"kind": s.get("kind") if s.get("kind") in insight_agent.KINDS else "relatado",
                            "text": str(s["text"])[:400], "evidence_refs": refs, "authored_by": "terapeuta",
                            **({"warnings": warn} if warn else {})})
            data["statements_original"] = rec["data"]["statements"]
            data["statements"] = new
        state = {"approve": "aprovado", "reject": "rejeitado", "correct": "corrigido"}[decision]
        return st.put_record("insight", pid, data, state=state, record_id=rid)

    # ================= enxame: handlers dos agentes que reagem a eventos =================
    def _today():
        return now_utc().astimezone(progress_agent.TZ).date()

    def _refs(*session_lists):
        return {r for ss in session_lists for s in ss for r in s.get("evidence_refs", [])}

    def h_wearable(ev, _):
        wear = wearable_summary(ev["participant_id"], "swarm", 14)
        s = next((x for x in wear["sessions"] if x["device_session_id"] == ev["payload"].get("device_session_id")), None)
        if s is None:
            return {"findings": [], "note": wear.get("unavailable") or "sessão não encontrada"}
        return {"findings": [{**st_, "topic": "relógio"} for st_ in s["statements"]], "evidence_ids": s["evidence_refs"],
                "emits": [("wearable.session_summarized", {"device_session_id": s["device_session_id"], "quality": s["quality"]})]}

    def h_movement(ev, _):
        mov = movement_summary(ev["participant_id"], "swarm", 14)
        s = mov["sessions"][0] if mov["sessions"] else None
        return {"findings": [{**st_, "topic": "câmera"} for st_ in (s["statements"] if s else [])], "evidence_ids": _refs(mov["sessions"])}

    def h_quality(ev, _):
        pid = ev["participant_id"]
        if ev["type"] == "wearable.session_summarized":
            wear = wearable_summary(pid, "swarm", 14)
            s = next((x for x in wear["sessions"] if x["device_session_id"] == ev["payload"].get("device_session_id")), None)
            found, known = (specialists.quality_wearable(s) if s else []), _refs(wear["sessions"])
        else:
            mov = movement_summary(pid, "swarm", 14)
            found = specialists.quality_camera(mov["sessions"][0]) if mov["sessions"] else []
            known = _refs(mov["sessions"])
        issues = [f for f in found if f["kind"] == "limitacao"]
        return {"findings": found, "evidence_ids": known,
                "emits": [("quality.issue", {"issues": len(issues)})] if issues else []}

    def h_progress(ev, _):
        pid = ev["participant_id"]
        out = progress_compare(pid, "swarm")
        known = {r for st_ in out["statements"] for r in st_.get("evidence_refs", [])}
        # rotina (antes um agente à parte): em quantos dias e em que período há registros
        wear, mov = wearable_summary(pid, "swarm", 14), movement_summary(pid, "swarm", 14)
        cks = st.records(pid, "checkin", limit=300)
        routine = specialists.adherence(cks, wear["sessions"], mov["sessions"], _today())
        known |= _refs(wear["sessions"], mov["sessions"]) | {c["record_id"] for c in cks}
        return {"findings": [{**st_, "topic": "progresso"} for st_ in out["statements"]] + routine, "evidence_ids": known,
                "emits": [("progress.updated", {"metrics": len(out["metrics"])})] if out["metrics"] else []}

    def h_sentinel(ev, _):
        pid = ev["participant_id"]
        cks = st.records(pid, "checkin", limit=10)
        opened = [e for e in st.records(pid, "escalation", limit=50) if e["state"] == "aberto"]
        esc, found = specialists.sentinel(cks, opened, _today())
        if esc is None:
            return {"findings": [], "note": "sem padrão de alerta"}
        rec = st.put_record("escalation", pid, {**esc, "org_id": ctx.participant_org(pid), "event_id": ev["event_id"]}, state="aberto")
        return {"findings": found, "evidence_ids": {c["record_id"] for c in cks},
                "emits": [("escalation.opened", {"record_id": rec["record_id"], "urgency": esc["urgency"]})]}

    def h_critic(ev, _):
        pid = ev["participant_id"]
        rec = st.get_record(ev["payload"].get("record_id", ""))
        if rec is None or rec["participant_id"] != pid or rec["kind"] != "insight":
            return {"findings": [], "note": "rascunho não encontrado"}
        wear, mov = wearable_summary(pid, "swarm", 14), movement_summary(pid, "swarm", 14)
        cks = st.records(pid, "checkin", limit=300)
        conflicts, found = specialists.critic(rec, wear["sessions"], mov["sessions"], cks)
        data = {**rec["data"], "critic": {"conflicts": conflicts, "event_id": ev["event_id"], "at": iso(now_utc()),
                                          "method": f"critic_agent@{specialists.CRITIC_VERSION}"}}
        st.put_record("insight", pid, data, state=rec["state"], record_id=rec["record_id"])
        return {"findings": found, "evidence_ids": _refs(wear["sessions"], mov["sessions"]) | {c["record_id"] for c in cks} | set(rec["data"].get("evidence", {})),
                "emits": [("insight.criticized", {"record_id": rec["record_id"], "conflicts": len(conflicts)})]}

    def h_prep(ev, _):
        pid = ev["participant_id"]
        board = [f for f in ctx.swarm.board(pid) if f["agent"] != "session_prep_agent"]
        opened = [e for e in st.records(pid, "escalation", limit=50) if e["state"] == "aberto"]
        lines = specialists.brief(board, opened)
        known = {r for f in board for r in f["evidence_refs"]} | {r for e in opened for r in (e["data"].get("checkin_ids") or [e["data"].get("checkin_id")]) if r}
        ok, _blocked = ctx.safety.check_statements(lines, known)
        st.put_record("brief", pid, {"lines": ok, "event_id": ev["event_id"], "agents": sorted({l.get("source_agent") for l in ok if l.get("source_agent")}),
                                     "method": f"session_prep_agent@{specialists.PREP_VERSION}",
                                     "built_for_day": _today().isoformat(),
                                     "autonomy": "N1 — resumo para a terapeuta; não vai para a paciente"}, state="rascunho")
        summary = [{"kind": "observado", "topic": "preparo", "text": f"Resumo de preparo atualizado com {pl(len(ok), "item", "itens")}.",
                    "evidence_refs": sorted({r for l in ok for r in l["evidence_refs"]})[:6]}] if any(l["evidence_refs"] for l in ok) else []
        return {"findings": summary, "evidence_ids": known, "emits": [("brief.updated", {"items": len(ok)})]}

    for agent, version, fn in [
        ("wearable_agent", wearable_agent.VERSION, h_wearable), ("movement_agent", movement_agent.VERSION, h_movement),
        ("data_quality_agent", specialists.QUALITY_VERSION, h_quality),
        ("progress_agent", progress_agent.VERSION, h_progress), ("safety_sentinel", specialists.SENTINEL_VERSION, h_sentinel),
        ("critic_agent", specialists.CRITIC_VERSION, h_critic), ("session_prep_agent", specialists.PREP_VERSION, h_prep),
    ]:
        ctx.swarm.register(agent, version, fn)

    # ================= enxame: rotas =================
    @r.get("/swarm/manifest")
    def swarm_manifest(request: Request) -> dict[str, Any]:
        ctx.principal(request)
        return {"agents": MANIFEST, "direct": DIRECT_AGENTS, "max_depth": MAX_DEPTH,
                "rule": "Muitos agentes, um só portão: todo achado passa pelo Evidence & Safety Engine; N3 é da terapeuta."}

    @r.get("/participants/{pid}/swarm")
    def swarm_view(pid: str, request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        org = ctx.require_access(pr, pid, therapist_only=True)
        agents = [{"agent": a, **spec, "enabled": ctx.swarm.enabled(org, a), **ctx.swarm.usage(pid, a)} for a, spec in MANIFEST.items()]
        direct = [{"agent": a, **spec, "enabled": True, **ctx.swarm.usage(pid, a)} for a, spec in DIRECT_AGENTS.items()]
        briefs = st.records(pid, "brief", limit=1)
        per = progress_agent.periods(_today())
        return {"windows": {"atual": {"inicio": per["atual"][0].isoformat(), "fim": per["atual"][1].isoformat()},
                            "anterior": {"inicio": per["anterior"][0].isoformat(), "fim": per["anterior"][1].isoformat()}},
                **{"agents": agents, "direct": direct, "events": ctx.swarm.events(pid, 40), "board": [f for f in ctx.swarm.board(pid) if f["agent"] in MANIFEST],
                "brief": briefs[0] if briefs else None, "max_depth": MAX_DEPTH}}

    @r.get("/participants/{pid}/swarm/chains/{root}")
    def swarm_chain(pid: str, root: str, request: Request) -> dict[str, Any]:
        ctx.require_access(ctx.principal(request), pid, therapist_only=True)
        chain = ctx.swarm.chain(pid, root)
        if not chain:
            raise AgenticError("NOT_FOUND", "Cadeia não encontrada.")
        return {"root_event_id": root, "events": chain}

    @r.post("/swarm/agents/{agent}/switch")
    async def swarm_switch(agent: str, request: Request) -> dict[str, Any]:
        pr = ctx.principal(request)
        if pr.role != "therapist":
            raise AgenticError("FORBIDDEN", "Somente a terapeuta.")
        if agent not in MANIFEST:
            raise AgenticError("NOT_FOUND", "Agente não faz parte do enxame.")
        body = await _json(request)
        if not isinstance(body.get("enabled"), bool):
            raise AgenticError("BAD_REQUEST", "enabled deve ser booleano.")
        ctx.swarm.set_enabled(pr.org_id, agent, body["enabled"], pr.id)
        return {"agent": agent, "enabled": body["enabled"], "org_id": pr.org_id}

    return r
