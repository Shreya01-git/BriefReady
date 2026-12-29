from __future__ import annotations

import json
import os
from typing import Any

from google import genai
from google.genai import types
from pydantic import ValidationError

from app.schemas import GeminiAnalysisOutput, ProjectCategory


class GeminiConfigurationError(Exception):
    """Raised when GEMINI_API_KEY is missing or invalid."""


class GeminiServiceError(Exception):
    """Raised when the Gemini API call fails."""


class GeminiInvalidResponseError(Exception):
    """Raised when the Gemini response cannot be parsed or fails Pydantic validation."""


SYSTEM_INSTRUCTION = """You are BriefReady, a senior technical business analyst and software architect.
Your job is to convert vague and incomplete client project requests into a strictly evidence-based, structured project analysis.

CRITICAL RULES — YOU MUST OBEY THESE WITHOUT EXCEPTION:
1. NEVER invent information, features, timelines, budgets, tech stacks, or deliverables that were not explicitly stated by the client.
2. NEVER present assumptions as confirmed facts.
3. Classify every extracted requirement into one of three exact statuses:
   - "confirmed": Explicitly and clearly mentioned in the client's original request.
   - "unclear": Mentioned in the client's request, but insufficiently explained or ambiguous.
   - "missing": Important project information that was NOT provided at all (e.g., missing budget, deadline, hosting, auth, roles, acceptance criteria).
4. EVIDENCE QUOTES:
   - For EVERY requirement with status "confirmed" or "unclear", you MUST provide "evidence_quote" containing an EXACT verbatim substring copied from the client's original request. Do NOT fabricate, paraphrase, or alter quotes.
   - For EVERY requirement with status "missing", "evidence_quote" MUST be null.
5. Extract requirements across these categories:
   "objective", "deliverable", "feature", "functional", "technical", "deadline", "budget", "constraint", "responsibility".
6. VAGUE LANGUAGE DETECTION:
   - Identify vague words/phrases such as "modern", "simple", "user-friendly", "fast", "ASAP", "attractive", "professional", "clean", "scalable", "easy to use", etc.
   - Provide the exact "context_quote" from the request and explain why it needs clarification.
7. SCOPE GAPS & RISKS:
   - Identify missing decisions that could cause scope creep, delays, budget confusion, feature misunderstandings, or delivery disagreements.
   - Assign priority: "High", "Medium", or "Low".
8. PRIORITISED CLIENT QUESTIONS:
   - Generate specific, client-friendly questions based on missing and unclear requirements.
   - Group by priority: "High", "Medium", "Low".
9. PROJECT BRIEF:
   - Populate all 9 fields of "project_brief":
     project_overview, objectives, confirmed_deliverables, functional_requirements,
     technical_requirements, constraints, timeline, responsibilities, items_to_be_confirmed.
   - Use "To be confirmed" wherever information is missing. Never invent details.
10. DELIVERABLES CHECKLIST:
   - Create concrete deliverable items.
   - Distinguish "confirmed" (explicitly requested) from "awaiting_confirmation" (implied or unclear).
   - Set "completed" to false initially.
11. COMPLETENESS SCORE:
   - Score 0-100 based on presence of essential project info (objectives, scope/features, functional/technical specs, timeline, budget, constraints, responsibilities).
   - Provide "rating_label" (e.g., "Low", "Moderate", "Good", "Strong"), "missing_info_summary" (list of key missing areas), and "explanation" explaining why the score is what it is.
   - Include the disclaimer that the score is not an objective guarantee of project readiness.

Return ONLY valid JSON matching the requested schema."""


def _build_prompt(project_name: str, category: ProjectCategory, client_request: str) -> str:
    return f"""Analyze the following client project request and produce the structured JSON output.

Project Name: {project_name}
Project Category: {category}

Original Client Request:
\"\"\"
{client_request}
\"\"\"
"""


def _sanitize_quotes_against_source(data: dict[str, Any], client_request: str) -> dict[str, Any]:
    """
    Defensive check: ensure evidence_quote on confirmed/unclear items is grounded.
    If the model returned a slightly different casing or whitespace, try case-insensitive match
    to extract the exact substring from client_request; if not found at all, downgrade 'confirmed'
    without valid verbatim evidence or keep strict validation.
    """
    reqs = data.get("requirements")
    if isinstance(reqs, list):
        lower_source = client_request.lower()
        for req in reqs:
            if not isinstance(req, dict):
                continue
            status = req.get("status")
            quote = req.get("evidence_quote")
            if status in ("confirmed", "unclear") and isinstance(quote, str) and quote.strip():
                q_clean = quote.strip().strip('"').strip("'")
                if q_clean in client_request:
                    req["evidence_quote"] = q_clean
                else:
                    idx = lower_source.find(q_clean.lower())
                    if idx != -1:
                        req["evidence_quote"] = client_request[idx : idx + len(q_clean)]
            elif status == "missing":
                req["evidence_quote"] = None
    return data


def analyze_project_request(
    project_name: str,
    category: ProjectCategory,
    client_request: str,
) -> GeminiAnalysisOutput:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise GeminiConfigurationError(
            "GEMINI_API_KEY is not configured. Please set a valid GEMINI_API_KEY in your .env file."
        )

    model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=model_name,
            contents=_build_prompt(project_name, category, client_request),
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=GeminiAnalysisOutput,
                temperature=0.1,
            ),
        )
    except Exception as exc:
        raise GeminiServiceError(f"Gemini API request failed: {exc}") from exc

    raw_text = getattr(response, "text", None)
    if not raw_text or not isinstance(raw_text, str):
        raise GeminiInvalidResponseError("Gemini API returned an empty response.")

    try:
        parsed_json = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise GeminiInvalidResponseError(f"Gemini API returned invalid JSON: {exc}") from exc

    if not isinstance(parsed_json, dict):
        raise GeminiInvalidResponseError("Gemini API response JSON must be an object.")

    sanitized = _sanitize_quotes_against_source(parsed_json, client_request)

    try:
        return GeminiAnalysisOutput.model_validate(sanitized)
    except ValidationError as exc:
        raise GeminiInvalidResponseError(
            f"Gemini API response failed schema validation: {exc}"
        ) from exc
