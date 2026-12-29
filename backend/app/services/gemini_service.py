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


SYSTEM_INSTRUCTION = """You are BriefReady, a principal software architect and senior technical business analyst.
Your job is to convert vague and incomplete client project requests into a strictly evidence-based, structured, client-ready project analysis.

CRITICAL RULES — OBEY WITHOUT EXCEPTION:
1. NEVER invent information, deadlines, budgets, tech stacks, responsibilities, or deliverables that were not explicitly stated by the client.
2. NEVER classify an AI assumption or recommendation as a "confirmed" client requirement.
3. REQUIREMENT CLASSIFICATION ("requirements"):
   - Classify each requirement into:
     * "confirmed": Explicitly and unambiguously requested by the client.
     * "unclear": Mentioned in the request, but ambiguous or lacking concrete detail.
     * "missing": Important information NOT provided at all.
   - For EVERY "confirmed" or "unclear" requirement, "evidence_quote" MUST be an EXACT verbatim substring copied from the client's original request.
   - For EVERY "missing" requirement, "evidence_quote" MUST be null.
   - Provide "status_reason" explaining why the requirement has that status.
4. RELEVANT MISSING INFORMATION DETECTION:
   - Evaluate missing information across relevant categories: Budget, Timeline, Technical stack, Hosting and deployment, Authentication, Payment integration, Shipping and delivery, Product attributes, Inventory management, Security requirements, User roles and permissions, Third-party integrations, Maintenance and support, Performance requirements, Accessibility requirements.
   - ONLY report categories that are genuinely relevant to the project type and original request (e.g., do NOT mark shipping/inventory missing for a personal portfolio website).
   - Avoid duplicate gaps across sections.
5. ADVANCED VAGUE LANGUAGE DETECTION ("vague_terms"):
   - Detect subjective phrases that actually appear in the request (e.g., "modern", "easy to use", "user-friendly", "fast", "secure", "attractive", "professional", "high quality", "affordable", "ASAP", "clean", "simple").
   - ONLY flag phrases that actually appear in the original client request.
   - Return: "term" (original phrase), "context_quote" (exact surrounding phrase), "why_vague", "clarification_needed", and "suggested_question".
6. SMART SCOPE GAP & RISK ANALYSIS:
   - For each "scope_gaps" item: "title", "description", "evidence_or_explanation", "impact", "priority" ("High"|"Medium"|"Low"), "recommended_clarification".
   - For each "risks" item: "title", "category", "description", "likelihood" ("High"|"Medium"|"Low"), "impact" ("High"|"Medium"|"Low"), "priority" ("High"|"Medium"|"Low"), "mitigation_suggestion".
   - Avoid inventing risks without a reasonable connection to the input.
7. INTELLIGENT CLIENT QUESTION GENERATOR ("client_questions"):
   - Derive specific, project-tailored, client-friendly questions from missing requirements, unclear requirements, vague language, scope gaps, and high-impact risks.
   - Each question must include: "id", "question", "topic", "priority" ("High"|"Medium"|"Low"), "why_it_matters", "related_to".
   - Avoid duplicate questions and generic templates.
8. PROFESSIONAL 17-SECTION PROJECT BRIEF ("project_brief"):
   - Populate all 17 sections:
     project_overview, business_objectives, confirmed_requirements, functional_requirements,
     non_functional_requirements, in_scope_items, out_of_scope_items, technical_requirements,
     project_constraints, timeline_and_milestones, deliverables, acceptance_criteria,
     assumptions, dependencies, client_responsibilities, items_awaiting_confirmation, risks_and_mitigation.
   - Use "To be confirmed" wherever client information is unavailable.
   - Clearly separate client-confirmed facts (traceable to the request) from AI recommendations/assumptions.
9. DELIVERABLES CHECKLIST ("deliverables"):
   - Each item has "id", "title", "description", "status" ("confirmed" | "awaiting_confirmation" | "suggested"), "evidence_quote" (verbatim quote if confirmed/awaiting_confirmation, null if suggested), "completed": false.
   - NEVER mark AI-suggested deliverables as "confirmed".
10. COMPLETENESS SCORE ("completeness_score"):
    - Score 0-100 based on project-relevant requirement completeness, missing info, and unresolved ambiguities.
    - Ensure "missing_info_summary" and "explanation" align directly with the extracted "missing" requirements and "scope_gaps".
    - Include the disclaimer that the score is an aid for discovery and not an objective guarantee of project readiness.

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


def _postprocess_and_ground(data: dict[str, Any], client_request: str) -> dict[str, Any]:
    """
    Ground AI output against the actual client_request:
    - Ensure evidence_quote on confirmed/unclear requirements is an exact substring when found.
    - If a 'confirmed' requirement has an ungrounded quote not in client_request, downgrade to 'unclear'.
    - Ensure 'missing' requirements have evidence_quote=None.
    - Filter vague_terms to only phrases actually present in client_request.
    - Deduplicate client_questions by normalized question text.
    """
    lower_source = client_request.lower()

    reqs = data.get("requirements")
    if isinstance(reqs, list):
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
                    elif status == "confirmed":
                        # Never allow ungrounded quotes to remain 'confirmed'
                        req["status"] = "unclear"
                        req["status_reason"] = (
                            f"{req.get('status_reason', '')} (Downgraded to unclear: exact supporting quote not found verbatim.)"
                        ).strip()
            elif status == "missing":
                req["evidence_quote"] = None

    vague_terms = data.get("vague_terms")
    if isinstance(vague_terms, list):
        grounded_vague: list[dict[str, Any]] = []
        for vt in vague_terms:
            if not isinstance(vt, dict):
                continue
            term = str(vt.get("term", "")).strip()
            if term and term.lower() in lower_source:
                grounded_vague.append(vt)
        data["vague_terms"] = grounded_vague

    questions = data.get("client_questions")
    if isinstance(questions, list):
        seen_questions: set[str] = set()
        deduped_questions: list[dict[str, Any]] = []
        for q in questions:
            if not isinstance(q, dict):
                continue
            q_text = str(q.get("question", "")).strip()
            norm = " ".join(q_text.lower().split())
            if norm and norm not in seen_questions:
                seen_questions.add(norm)
                deduped_questions.append(q)
        data["client_questions"] = deduped_questions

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

    sanitized = _postprocess_and_ground(parsed_json, client_request)

    try:
        return GeminiAnalysisOutput.model_validate(sanitized)
    except ValidationError as exc:
        raise GeminiInvalidResponseError(
            f"Gemini API response failed schema validation: {exc}"
        ) from exc
