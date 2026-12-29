from __future__ import annotations

import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app


@pytest.fixture(autouse=True)
def temp_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_briefready.db"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    init_db()
    yield


@pytest.fixture()
def client():
    return TestClient(app)


def _sample_valid_ai_payload() -> dict:
    return {
        "project_overview": "Build a booking website for a dental clinic.",
        "requirements": [
            {
                "id": "req-1",
                "category": "objective",
                "title": "Online appointment booking",
                "description": "Allow patients to book appointments online.",
                "status": "confirmed",
                "evidence_quote": "patients can book appointments online",
                "status_reason": "Explicitly stated by the client.",
            },
            {
                "id": "req-2",
                "category": "technical",
                "title": "Design style",
                "description": "Client requested a modern and user-friendly website.",
                "status": "unclear",
                "evidence_quote": "modern and user-friendly website",
                "status_reason": "Subjective adjectives without design references.",
            },
            {
                "id": "req-3",
                "category": "budget",
                "title": "Project budget",
                "description": "No budget range or cap was provided in the request.",
                "status": "missing",
                "evidence_quote": None,
                "status_reason": "Budget is not mentioned anywhere in the request.",
            },
        ],
        "vague_terms": [
            {
                "term": "modern",
                "context_quote": "modern and user-friendly website",
                "why_vague": "Modern is subjective and varies by industry.",
                "clarification_needed": "Share 2-3 reference websites and brand guidelines.",
                "suggested_question": "Can you share 2-3 websites whose visual style you consider modern?",
            },
            {
                "term": "user-friendly",
                "context_quote": "modern and user-friendly website",
                "why_vague": "Does not define target user flows or accessibility needs.",
                "clarification_needed": "Define key patient tasks and accessibility requirements.",
                "suggested_question": "What are the top 3 actions patients must complete easily on mobile?",
            },
            {
                "term": "not-in-request-term",
                "context_quote": "fabricated",
                "why_vague": "Should be filtered out by grounding.",
                "clarification_needed": "N/A",
                "suggested_question": "N/A",
            },
        ],
        "scope_gaps": [
            {
                "title": "Calendar and EHR integration",
                "description": "Unclear whether bookings sync with clinic software.",
                "evidence_or_explanation": "Booking is requested without specifying backend sync.",
                "impact": "Could require custom API integration.",
                "priority": "High",
                "recommended_clarification": "Confirm whether bookings email reception or sync with clinic software.",
            }
        ],
        "risks": [
            {
                "title": "Timeline ambiguity",
                "category": "Schedule",
                "description": "Client asked for delivery ASAP without a target launch date.",
                "likelihood": "High",
                "impact": "High",
                "priority": "High",
                "mitigation_suggestion": "Agree on a phased MVP launch date before kickoff.",
            }
        ],
        "client_questions": [
            {
                "id": "q-1",
                "question": "Do you need the booking form to sync with an existing clinic management system?",
                "topic": "Integrations",
                "priority": "High",
                "why_it_matters": "Determines backend complexity and third-party API scope.",
                "related_to": "Calendar and EHR integration",
            },
            {
                "id": "q-2",
                "question": "What is your target launch date and budget range?",
                "topic": "Timeline & Budget",
                "priority": "High",
                "why_it_matters": "Aligns scope with feasible milestones.",
                "related_to": "Project budget",
            },
            {
                "id": "q-2-dup",
                "question": "  what is your target launch date and budget range? ",
                "topic": "Timeline & Budget",
                "priority": "High",
                "why_it_matters": "Duplicate should be removed.",
                "related_to": "Project budget",
            },
            {
                "id": "q-3",
                "question": "Can you share 2-3 websites whose visual style you like?",
                "topic": "Design",
                "priority": "Medium",
                "why_it_matters": "Clarifies subjective design expectations.",
                "related_to": "modern",
            },
        ],
        "project_brief": {
            "project_overview": "Website for a dental clinic so patients can book appointments online.",
            "business_objectives": "Enable online patient appointment booking.",
            "confirmed_requirements": "Online appointment booking (\"patients can book appointments online\").",
            "functional_requirements": "Online appointment booking flow (calendar rules To be confirmed).",
            "non_functional_requirements": "To be confirmed",
            "in_scope_items": "Dental clinic website with online booking.",
            "out_of_scope_items": "To be confirmed",
            "technical_requirements": "To be confirmed",
            "project_constraints": "To be confirmed",
            "timeline_and_milestones": "To be confirmed (client requested ASAP).",
            "deliverables": "Dental clinic booking website.",
            "acceptance_criteria": "To be confirmed",
            "assumptions": "AI Recommendation: Confirm mobile responsiveness and HIPAA/privacy needs.",
            "dependencies": "To be confirmed",
            "client_responsibilities": "To be confirmed",
            "items_awaiting_confirmation": "Budget, exact launch date, calendar/EHR integration, hosting.",
            "risks_and_mitigation": "Timeline ambiguity — agree on phased MVP launch date.",
        },
        "deliverables": [
            {
                "id": "del-1",
                "title": "Online appointment booking interface",
                "description": "Patient-facing booking flow on the clinic website.",
                "status": "confirmed",
                "completed": False,
                "evidence_quote": "patients can book appointments online",
            },
            {
                "id": "del-2",
                "title": "Calendar / clinic software integration",
                "description": "Two-way sync with existing clinic scheduling software.",
                "status": "awaiting_confirmation",
                "completed": False,
                "evidence_quote": None,
            },
            {
                "id": "del-3",
                "title": "Automated email/SMS booking confirmation",
                "description": "AI-suggested deliverable for patient confirmation reminders.",
                "status": "suggested",
                "completed": False,
                "evidence_quote": None,
            },
        ],
        "completeness_score": {
            "score": 38,
            "rating_label": "Low",
            "missing_info_summary": [
                "Budget range",
                "Concrete launch deadline",
                "Calendar/EHR integration requirements",
            ],
            "explanation": "The request states the core goal but omits budget, deadline, and technical integrations.",
            "disclaimer": "This score reflects how much core project information was explicitly present in the client request. It is an aid for discovery and not an objective guarantee of project readiness.",
        },
    }


def test_empty_request_validation(client: TestClient):
    res = client.post(
        "/api/analyses",
        json={"project_name": "   ", "category": "Website", "client_request": "   "},
    )
    assert res.status_code == 422


def test_missing_api_key_returns_503_no_fake_data(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    res = client.post(
        "/api/analyses",
        json={
            "project_name": "Clinic Site",
            "category": "Website",
            "client_request": "We need a website where patients can book appointments online.",
        },
    )
    assert res.status_code == 503
    assert "GEMINI_API_KEY" in res.json()["detail"]
    assert client.get("/api/analyses").json()["total_count"] == 0


def test_full_analysis_grounding_dedup_and_consistency(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    req_text = (
        "We need a modern and user-friendly website for our dental clinic "
        "where patients can book appointments online ASAP."
    )
    mock_payload = _sample_valid_ai_payload()

    mock_client_instance = MagicMock()
    mock_client_instance.models.generate_content.return_value = SimpleNamespace(
        text=json.dumps(mock_payload)
    )

    with patch("app.services.gemini_service.genai.Client", return_value=mock_client_instance):
        res = client.post(
            "/api/analyses",
            json={
                "project_name": "Dental Clinic Booking",
                "category": "Website",
                "client_request": req_text,
            },
        )

    assert res.status_code == 201
    data = res.json()
    analysis = data["analysis"]

    # Confirmed, unclear, missing extraction
    reqs = analysis["requirements"]
    assert sum(1 for r in reqs if r["status"] == "confirmed") == 1
    assert sum(1 for r in reqs if r["status"] == "unclear") == 1
    assert sum(1 for r in reqs if r["status"] == "missing") == 1

    # Vague term grounding filtered out fabricated term
    vague_terms = [v["term"] for v in analysis["vague_terms"]]
    assert vague_terms == ["modern", "user-friendly"]

    # Duplicate question removed
    assert len(analysis["client_questions"]) == 3

    # 17-section brief populated
    assert len(analysis["project_brief"]) == 17
    assert analysis["project_brief"]["technical_requirements"] == "To be confirmed"

    # Deliverables include confirmed, awaiting_confirmation, suggested
    statuses = [d["status"] for d in analysis["deliverables"]]
    assert statuses == ["confirmed", "awaiting_confirmation", "suggested"]

    # Dashboard summary counts match requirements exactly
    list_res = client.get("/api/analyses").json()
    assert list_res["total_count"] == 1
    summary = list_res["items"][0]
    assert summary["confirmed_count"] == 1
    assert summary["unclear_count"] == 1
    assert summary["missing_count"] == 1
    assert summary["completeness_score"] == 38


def test_ungrounded_confirmed_quote_downgraded_to_unclear(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    req_text = "We need a website for our clinic."
    payload = _sample_valid_ai_payload()
    payload["requirements"][0]["evidence_quote"] = "quote that does not exist in request"

    mock_client_instance = MagicMock()
    mock_client_instance.models.generate_content.return_value = SimpleNamespace(
        text=json.dumps(payload)
    )

    with patch("app.services.gemini_service.genai.Client", return_value=mock_client_instance):
        res = client.post(
            "/api/analyses",
            json={
                "project_name": "Grounding Test",
                "category": "Website",
                "client_request": req_text,
            },
        )

    assert res.status_code == 201
    req0 = res.json()["analysis"]["requirements"][0]
    assert req0["status"] == "unclear"


def test_invalid_gemini_json_returns_502_no_fake_data(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    mock_client_instance = MagicMock()
    mock_client_instance.models.generate_content.return_value = SimpleNamespace(
        text="{not valid json"
    )

    with patch("app.services.gemini_service.genai.Client", return_value=mock_client_instance):
        res = client.post(
            "/api/analyses",
            json={
                "project_name": "Broken JSON Test",
                "category": "Software",
                "client_request": "Build an internal inventory dashboard.",
            },
        )

    assert res.status_code == 502
    assert client.get("/api/analyses").json()["total_count"] == 0


def test_gemini_schema_mismatch_returns_502(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    bad_payload = _sample_valid_ai_payload()
    bad_payload["requirements"][0]["evidence_quote"] = ""

    mock_client_instance = MagicMock()
    mock_client_instance.models.generate_content.return_value = SimpleNamespace(
        text=json.dumps(bad_payload)
    )

    with patch("app.services.gemini_service.genai.Client", return_value=mock_client_instance):
        res = client.post(
            "/api/analyses",
            json={
                "project_name": "Schema Test",
                "category": "Mobile App",
                "client_request": "Build a habit tracker app.",
            },
        )

    assert res.status_code == 502
    assert client.get("/api/analyses").json()["total_count"] == 0


def test_gemini_api_exception_returns_502(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    mock_client_instance = MagicMock()
    mock_client_instance.models.generate_content.side_effect = RuntimeError("Network timeout")

    with patch("app.services.gemini_service.genai.Client", return_value=mock_client_instance):
        res = client.post(
            "/api/analyses",
            json={
                "project_name": "API Error Test",
                "category": "Other",
                "client_request": "Create a custom CRM integration.",
            },
        )

    assert res.status_code == 502
    assert "Network timeout" in res.json()["detail"]


def test_update_brief_and_deliverables_and_delete(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    req_text = "We need a modern and user-friendly website where patients can book appointments online."
    mock_payload = _sample_valid_ai_payload()

    mock_client_instance = MagicMock()
    mock_client_instance.models.generate_content.return_value = SimpleNamespace(
        text=json.dumps(mock_payload)
    )

    with patch("app.services.gemini_service.genai.Client", return_value=mock_client_instance):
        created = client.post(
            "/api/analyses",
            json={
                "project_name": "Update Test",
                "category": "Website",
                "client_request": req_text,
            },
        ).json()

    analysis_id = created["id"]
    updated_brief = created["analysis"]["project_brief"]
    updated_brief["timeline_and_milestones"] = "4 weeks from kickoff"
    updated_deliverables = created["analysis"]["deliverables"]
    updated_deliverables[0]["completed"] = True

    patch_res = client.patch(
        f"/api/analyses/{analysis_id}",
        json={"project_brief": updated_brief, "deliverables": updated_deliverables},
    )
    assert patch_res.status_code == 200
    assert (
        patch_res.json()["analysis"]["project_brief"]["timeline_and_milestones"]
        == "4 weeks from kickoff"
    )
    assert patch_res.json()["analysis"]["deliverables"][0]["completed"] is True

    del_res = client.delete(f"/api/analyses/{analysis_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/analyses/{analysis_id}").status_code == 404
