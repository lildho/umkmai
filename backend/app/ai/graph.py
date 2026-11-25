"""The assistant flow as a small LangGraph (PRD section 7.1).

    classify ─┬─ out_of_scope ──────────────────────────────── refuse
              ├─ restock ──────────────────────────────────── (handled by the
              │                                                restock module,
              │                                                not by the model)
              └─ data_question ─ generate ─ validate ─ execute ─┬─ ok ─ summarise
                                              ▲                 │
                                              └──── repair ◄────┘ (once)

Three things are deliberate:

- Validation sits between generation and execution, always. There is no path
  from model output to the database that skips it.
- Exactly one repair attempt. PRD section 7.1 asks for one, then an honest
  failure. Looping until something parses is how a wrong answer gets through.
- A blocked query is never repaired. If the validator refused the SQL, the
  model asked for something it may not have, and trying again with the same
  intent only burns time.
"""

from __future__ import annotations

import json
import logging
import re
import time
from typing import Any, Literal, TypedDict

from langgraph.graph import END, StateGraph

from app.ai.executor import (
    AiDatabaseUnavailable,
    QueryResult,
    SqlExecutionError,
    run_readonly_query,
)
from app.ai.llm import LlmError, LlmNotConfigured, complete
from app.ai.prompts import (
    INTENT_SYSTEM,
    OUT_OF_SCOPE_MESSAGE,
    REPAIR_SYSTEM,
    SQL_SYSTEM,
    SUMMARISE_SYSTEM,
)
from app.ai.validator import SqlValidationError, validate_sql

logger = logging.getLogger(__name__)

Intent = Literal["data_question", "restock", "out_of_scope"]
Status = Literal["ok", "blocked", "error"]

# Rows sent to the summariser. The model does not need all 200 to describe a
# pattern, and a smaller payload is faster and cheaper.
SUMMARY_ROW_LIMIT = 30

CHART_TYPES = {"bar", "line", "pie", "none"}


class AssistantState(TypedDict, total=False):
    """What flows through the graph."""

    question: str
    intent: Intent
    sql: str
    raw_sql: str
    result: QueryResult | None
    answer: str
    chart: str
    status: Status
    error: str
    repaired: bool
    notes: list[str]


def _strip_sql(text: str) -> str:
    """Pull the SQL out of a reply that may be fenced or prefaced with prose."""
    cleaned = re.sub(r"^```[a-zA-Z]*\s*|\s*```$", "", text.strip(), flags=re.M).strip()
    match = re.search(r"\b(select|with)\b", cleaned, re.I)
    if match:
        cleaned = cleaned[match.start():]
    return cleaned.strip().rstrip(";").strip()


# --- Nodes -------------------------------------------------------------------


def classify_node(state: AssistantState) -> AssistantState:
    """Decide what kind of question this is (PRD section 7.1 step 1)."""
    try:
        reply = complete(
            system=INTENT_SYSTEM, user=state["question"], temperature=0.0, max_tokens=64
        )
    except (LlmError, LlmNotConfigured) as caught:
        return {**state, "status": "error", "error": str(caught)}

    word = reply.text.strip().lower().strip(".:\"' \n")
    if word not in {"data_question", "restock", "out_of_scope"}:
        # An unrecognised label is treated as out of scope. Guessing
        # data_question here would send an unclassified request to the SQL step.
        logger.info("Unrecognised intent %r, treating as out_of_scope", reply.text[:40])
        word = "out_of_scope"

    return {**state, "intent": word}  # type: ignore[typeddict-item]


def refuse_node(state: AssistantState) -> AssistantState:
    """Decline anything outside reading business data (FR-22)."""
    return {
        **state,
        "status": "blocked",
        "answer": OUT_OF_SCOPE_MESSAGE,
        "chart": "none",
        "error": "Permintaan di luar cakupan asisten.",
    }


def generate_node(state: AssistantState) -> AssistantState:
    """Ask the model for SQL (PRD section 7.1 step 2)."""
    try:
        reply = complete(system=SQL_SYSTEM, user=state["question"], temperature=0.0)
    except (LlmError, LlmNotConfigured) as caught:
        return {**state, "status": "error", "error": str(caught)}
    return {**state, "raw_sql": _strip_sql(reply.text)}


def validate_node(state: AssistantState) -> AssistantState:
    """Validate before anything touches the database (PRD section 7.1 step 3)."""
    if state.get("status") == "error":
        return state
    try:
        result = validate_sql(state.get("raw_sql", ""))
    except SqlValidationError as caught:
        # Blocked, not error: the request was refused on purpose, and it is not
        # retried. FR-22 wants this explained rather than silently swallowed.
        return {
            **state,
            "status": "blocked",
            "error": str(caught),
            "answer": (
                "Maaf, permintaan itu tidak dapat saya jalankan. "
                f"Alasannya: {caught}"
            ),
            "chart": "none",
        }
    notes = list(state.get("notes", [])) + list(result.notes)
    return {**state, "sql": result.sql, "notes": notes}


def execute_node(state: AssistantState) -> AssistantState:
    """Run the validated SQL as the read-only role (PRD section 7.1 step 4)."""
    if state.get("status") in {"error", "blocked"}:
        return state
    try:
        result = run_readonly_query(state["sql"])
    except AiDatabaseUnavailable as caught:
        return {**state, "status": "error", "error": str(caught)}
    except SqlExecutionError as caught:
        return {**state, "error": str(caught), "result": None}
    return {**state, "result": result, "error": ""}


def repair_node(state: AssistantState) -> AssistantState:
    """One attempt to fix failing SQL, then give up (PRD section 7.1 step 5)."""
    detail = (
        f"Pertanyaan: {state['question']}\n\n"
        f"SQL yang gagal:\n{state.get('sql') or state.get('raw_sql', '')}\n\n"
        f"Pesan galat:\n{state.get('error', '')}"
    )
    try:
        reply = complete(system=REPAIR_SYSTEM, user=detail, temperature=0.0)
    except (LlmError, LlmNotConfigured) as caught:
        return {**state, "status": "error", "error": str(caught), "repaired": True}
    return {**state, "raw_sql": _strip_sql(reply.text), "repaired": True}


def give_up_node(state: AssistantState) -> AssistantState:
    """Fail honestly rather than invent an answer (CLAUDE.md)."""
    return {
        **state,
        "status": "error",
        "chart": "none",
        "answer": (
            "Maaf, saya tidak berhasil menyusun query yang benar untuk pertanyaan itu. "
            "Coba tanyakan dengan kalimat yang lebih spesifik, misalnya menyebut "
            "periode waktu atau nama produknya."
        ),
    }


def summarise_node(state: AssistantState) -> AssistantState:
    """Describe the rows in Indonesian and suggest a chart (step 6, FR-21)."""
    result = state.get("result")
    if result is None:
        return give_up_node(state)

    payload = {
        "pertanyaan": state["question"],
        "sql": state["sql"],
        "jumlah_baris": result.row_count,
        "kolom": list(result.columns),
        "hasil": list(result.rows[:SUMMARY_ROW_LIMIT]),
    }
    try:
        reply = complete(
            system=SUMMARISE_SYSTEM,
            user=json.dumps(payload, ensure_ascii=False, default=str),
            temperature=0.2,
            max_tokens=400,
        )
    except (LlmError, LlmNotConfigured) as caught:
        # The data is already in hand, so the table is still shown. Only the
        # prose is missing, and saying so beats failing the whole answer.
        return {
            **state,
            "status": "ok",
            "chart": "none",
            "answer": (
                "Data berhasil diambil, tetapi penjelasannya gagal dibuat "
                f"({caught}). Silakan lihat tabel hasil di bawah."
            ),
        }

    text = reply.text.strip()
    chart = "none"
    match = re.search(r"^GRAFIK:\s*(\w+)\s*$", text, re.I | re.M)
    if match:
        candidate = match.group(1).lower()
        chart = candidate if candidate in CHART_TYPES else "none"
        text = text[: match.start()].strip()

    return {**state, "status": "ok", "answer": text, "chart": chart}


# --- Edges -------------------------------------------------------------------


def _after_classify(state: AssistantState) -> str:
    if state.get("status") == "error":
        return "give_up"
    return "generate" if state.get("intent") == "data_question" else "refuse"


def _after_validate(state: AssistantState) -> str:
    status = state.get("status")
    if status == "blocked":
        return END  # Refused on purpose; repeating it would change nothing.
    if status == "error":
        return "give_up"
    return "execute"


def _after_execute(state: AssistantState) -> str:
    if state.get("status") in {"error", "blocked"}:
        return END if state.get("answer") else "give_up"
    if state.get("result") is not None:
        return "summarise"
    # The query failed. One repair, then stop.
    return "give_up" if state.get("repaired") else "repair"


def build_graph():
    """Assemble and compile the graph."""
    builder = StateGraph(AssistantState)

    builder.add_node("classify", classify_node)
    builder.add_node("refuse", refuse_node)
    builder.add_node("generate", generate_node)
    builder.add_node("validate", validate_node)
    builder.add_node("execute", execute_node)
    builder.add_node("repair", repair_node)
    builder.add_node("summarise", summarise_node)
    builder.add_node("give_up", give_up_node)

    builder.set_entry_point("classify")
    builder.add_conditional_edges(
        "classify",
        _after_classify,
        {"generate": "generate", "refuse": "refuse", "give_up": "give_up"},
    )
    builder.add_edge("refuse", END)
    builder.add_edge("generate", "validate")
    builder.add_conditional_edges(
        "validate", _after_validate, {"execute": "execute", "give_up": "give_up", END: END}
    )
    builder.add_conditional_edges(
        "execute",
        _after_execute,
        {"summarise": "summarise", "repair": "repair", "give_up": "give_up", END: END},
    )
    # The repair goes back through validation, never straight to the database.
    builder.add_edge("repair", "validate")
    builder.add_edge("summarise", END)
    builder.add_edge("give_up", END)

    return builder.compile()


_graph = None


def get_graph():
    """The compiled graph, built once."""
    global _graph
    if _graph is None:
        _graph = build_graph()
    return _graph


def ask(question: str) -> dict[str, Any]:
    """Run one question through the graph and return a flat result."""
    started = time.perf_counter()
    state: AssistantState = {
        "question": question,
        "status": "ok",
        "repaired": False,
        "notes": [],
    }
    final = get_graph().invoke(state)
    latency_ms = int((time.perf_counter() - started) * 1000)

    result = final.get("result")
    return {
        "question": question,
        "intent": final.get("intent", "out_of_scope"),
        "status": final.get("status", "error"),
        "answer": final.get("answer", ""),
        "sql": final.get("sql") or None,
        "columns": list(result.columns) if result else [],
        "rows": list(result.rows) if result else [],
        "row_count": result.row_count if result else 0,
        "chart": final.get("chart", "none"),
        "repaired": bool(final.get("repaired")),
        "notes": final.get("notes", []),
        "error": final.get("error") or None,
        "latency_ms": latency_ms,
    }
