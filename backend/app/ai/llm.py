"""LLM client for the assistant.

Provider, model, base URL and key all come from the environment (CLAUDE.md).
Nothing about the provider is hardcoded, so switching from Groq to another
OpenAI-compatible endpoint is an env change and no code change.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# The API sits behind an edge that rejects the default Python client agent with
# HTTP 403 error code 1010. A plain, generic name gets through. It names this
# application only; nothing about the user goes into the header.
USER_AGENT = "umkm-kuliner-assistant/0.1"

# A reasoning model burns completion tokens before it writes anything, so a
# small budget returns an empty string rather than a short answer. This floor
# leaves room for the reasoning channel on even the shortest prompts.
MIN_MAX_TOKENS = 256

# The provider enforces a tokens-per-minute quota and answers HTTP 429 with a
# retry-after hint when it is exceeded. A burst of questions, such as the
# evaluation run, hits that easily, so the client waits and retries rather than
# turning a quota pause into a failed answer.
MAX_ATTEMPTS = 4
MAX_RETRY_WAIT_SECONDS = 30.0


class LlmNotConfigured(Exception):
    """The provider settings are missing, so the assistant cannot run."""


class LlmError(Exception):
    """The provider refused the request or could not be reached."""


@dataclass(frozen=True)
class LlmReply:
    """One completion, with the latency that PRD NFR-04 reports."""

    text: str
    elapsed_ms: int


def _config() -> tuple[str, str, str]:
    """Return (base_url, model, api_key) or explain what is missing."""
    settings = get_settings()
    missing = [
        name
        for name, value in (
            ("LLM_BASE_URL", settings.llm_base_url),
            ("LLM_MODEL", settings.llm_model),
            ("LLM_API_KEY", settings.llm_api_key),
        )
        if not value
    ]
    if missing:
        raise LlmNotConfigured(
            "Konfigurasi LLM belum lengkap. Variabel yang kosong: " + ", ".join(missing)
        )
    return settings.llm_base_url.rstrip("/"), settings.llm_model, settings.llm_api_key


def complete(
    *,
    system: str,
    user: str,
    temperature: float = 0.0,
    max_tokens: int = 900,
    reasoning_effort: str | None = "low",
) -> LlmReply:
    """Send one chat completion and return the text.

    Temperature defaults to 0: for text-to-SQL the same question should give the
    same query, and a reproducible answer is worth more than a varied one.

    The configured model is a reasoning model. It spends completion tokens on a
    separate reasoning channel before writing any content, so max_tokens has to
    cover both or the reply comes back empty with finish_reason "length". That
    is why reasoning_effort defaults to low and why MIN_MAX_TOKENS exists:
    every call here wants a short, decisive answer, not deliberation.
    """
    base_url, model, api_key = _config()
    settings = get_settings()

    payload: dict[str, object] = {
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": temperature,
        "max_tokens": max(max_tokens, MIN_MAX_TOKENS),
    }
    if reasoning_effort:
        payload["reasoning_effort"] = reasoning_effort

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT,
    }

    response = None
    last_error = ""
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with httpx.Client(timeout=settings.llm_timeout_seconds) as client:
                response = client.post(
                    f"{base_url}/chat/completions", json=payload, headers=headers
                )
        except httpx.TimeoutException as caught:
            raise LlmError(
                f"Model tidak merespons dalam {settings.llm_timeout_seconds:.0f} detik."
            ) from caught
        except httpx.HTTPError as caught:
            raise LlmError(f"Tidak dapat menghubungi penyedia model: {caught}") from caught

        if response.status_code == 200:
            break

        # The body can echo the request back, so only the status and a short
        # excerpt are logged, never the headers.
        excerpt = response.text[:200].replace(chr(10), " ")
        last_error = f"HTTP {response.status_code}"

        retryable = response.status_code == 429 or response.status_code >= 500
        if not retryable or attempt == MAX_ATTEMPTS:
            logger.warning("LLM returned HTTP %s: %s", response.status_code, excerpt)
            if response.status_code == 429:
                raise LlmError(
                    "Kuota penyedia model terlampaui dan belum pulih setelah "
                    f"{MAX_ATTEMPTS} percobaan. Coba lagi sebentar lagi."
                )
            raise LlmError(f"Penyedia model menjawab HTTP {response.status_code}.")

        # Honour the provider hint when it gives one, otherwise back off.
        hint = response.headers.get("retry-after")
        try:
            wait = float(hint) if hint else 2.0 * attempt
        except ValueError:
            wait = 2.0 * attempt
        wait = min(wait, MAX_RETRY_WAIT_SECONDS)
        logger.info(
            "LLM %s on attempt %d/%d, waiting %.1fs", last_error, attempt, MAX_ATTEMPTS, wait
        )
        time.sleep(wait)

    if response is None or response.status_code != 200:
        raise LlmError(f"Penyedia model tidak dapat dihubungi ({last_error}).")

    try:
        body = response.json()
        choice = body["choices"][0]
        text = choice["message"]["content"] or ""
        finish_reason = choice.get("finish_reason")
    except (ValueError, KeyError, IndexError, TypeError) as caught:
        raise LlmError("Balasan model tidak dapat dibaca.") from caught

    if not text.strip():
        # Never hand back an empty string as if it were an answer. Silently
        # returning "" is how an unclassified question slips through as though
        # the model had decided something.
        if finish_reason == "length":
            raise LlmError(
                "Balasan model terpotong sebelum ada isi. "
                "Batas token terlalu kecil untuk model penalaran ini."
            )
        raise LlmError(f"Model mengembalikan balasan kosong (finish_reason={finish_reason}).")

    elapsed_ms = int(response.elapsed.total_seconds() * 1000)
    return LlmReply(text=text.strip(), elapsed_ms=elapsed_ms)


def llm_is_ready() -> tuple[bool, str]:
    """Check the provider answers, for the health and evaluation paths."""
    try:
        reply = complete(system="Jawab dengan satu kata.", user="Siap?", max_tokens=32)
    except LlmNotConfigured as caught:
        return False, str(caught)
    except LlmError as caught:
        return False, f"Penyedia model tidak dapat dihubungi: {caught}"
    return True, f"Model siap ({reply.elapsed_ms} ms)."
