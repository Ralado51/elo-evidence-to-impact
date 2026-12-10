"""Leitura tolerante de JSON vindo de LLM (aceita ```json ... ``` e texto ao redor)."""
from __future__ import annotations

import json
import re
from typing import Any


def loads_loose(raw: str) -> Any:
    s = (raw or "").strip()
    m = re.search(r"```(?:json)?\s*(.*?)```", s, re.S)
    if m:
        s = m.group(1).strip()
    try:
        return json.loads(s)
    except ValueError:
        i, j = s.find("{"), s.rfind("}")
        if i >= 0 and j > i:
            return json.loads(s[i:j + 1])
        raise
