"""Erros da camada agentic, com corpo no mesmo formato {error:{code,message,details}}."""
from __future__ import annotations

from typing import Any

from fastapi.responses import JSONResponse

STATUS: dict[str, int] = {
    "BAD_REQUEST": 400,
    "UNAUTHENTICATED": 401,
    "FORBIDDEN": 403,
    "NOT_FOUND": 404,
    "CONSENT_REQUIRED": 409,
    "CONFLICT": 409,
    "ACTION_NOT_PERMITTED": 403,
    "TOO_MANY_ATTEMPTS": 429,
    "PAYLOAD_TOO_LARGE": 413,
}


class AgenticError(Exception):
    def __init__(self, code: str, message: str, details: Any = None) -> None:
        super().__init__(message)
        self.code = code if code in STATUS else "BAD_REQUEST"
        self.message = message
        self.details = details


def agentic_error_response(exc: AgenticError) -> JSONResponse:
    body: dict[str, Any] = {"error": {"code": exc.code, "message": exc.message}}
    if exc.details is not None:
        body["error"]["details"] = exc.details
    return JSONResponse(body, status_code=STATUS[exc.code])
