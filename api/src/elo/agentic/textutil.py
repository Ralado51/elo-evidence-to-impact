"""Texto em português com concordância correta (nada de "item(ns)")."""
from __future__ import annotations


def pl(n: int, um: str, varios: str) -> str:
    """"1 ciclo" / "2 ciclos"."""
    return f"{n} {um if n == 1 else varios}"


def word(n: int, um: str, varios: str) -> str:
    """Só a palavra concordando com n: "ciclo" / "ciclos"."""
    return um if n == 1 else varios
