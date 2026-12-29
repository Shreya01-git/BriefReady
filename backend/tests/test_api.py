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


def _sample_valid_ai_payload(client_request: str) -> dict:
    return {
        "project_overview": "Build a modern booking website for a local dental clinic.",
        "requirements": [
            {
                "id": "req-1",
                "category": "objective",
                "title": "Online appointment booking",
                "description": "Allow patients to book appointments online.",
                "status": "confirmed",
                "evidence_quote": "patients can book appointments online",
            },
            {
                "id": "req-2",
                "category": "technical",
                "title": "Design style",
                "description": "Client requested a modern and user-friendly design.",
                "status": "unclear",
                "evidence_quote": "modern and user-friendly website",
            },
            {
                "id": "req-3",
                "category": "budget",
                "title": "Project budget",
                "description": "No budget range or cap was provided in the request.",
                "status": "missing",
                "evidence_quote": None,
            },
        ],
        "vague_terms": [
            {
                "term": "modern",
                "context_quote": "modern and user-friendly website",
                "clarification_reason": "Modern is subjective; clarify visual references, layout style, and brand guidelines.",
            },
            {
                "term": "user-friendly",
                "context_quote": "modern and user-friendly website",
                "clarification_reason": "Clarify target user personas, accessibility standards (WCAG), and key user flows.",
            },
        ],
        "scope_gaps": [
            {
                "title": "Calendar and EHR integration",
                "description": "Unclear whether bookings sync with an existing clinic calendar or dental software.",
                "impact": "Could require custom API integration and significantly change effort.",
                "priority": "High",
            }
        ],
        "risks": [
            {
                "title": "Timeline ambiguity",
                "description": "Client asked for delivery ASAP without a target launch date.",
                "category": "Schedule",
                "priority": "High",
            }
        ],
        "client_questions": [
            {
                "id": "q-1",
                "question": "Do you need the booking form to sync with an existing calendar or clinic management system?",
                "priority": "High",
                "related_to": "Calendar integration",
                "rationale": "Determines backend complexity and third-party API scope.",
            },
            {
                "id": "q-2",
                "question": "What is your target launch date and budget range for this project?",
                "priority": "High",
                "related_to": "Timeline & Budget",
                "rationale": "Aligns scope with feasible delivery milestones.",
            },
            {
                "id": "q-3",
                "question": "Can you share 2-3 websites whose visual style you consider modern?",
                "priority": "Medium",
                "related_to": "Design direction",
                "rationale": "Turns subjective design adjectives into concrete visual references.",
            },
        ],
        "project_brief": {
            "project_overview": "Website for a dental clinic so patients can book appointments online.",
            "objectives": "Enable online patient appointment booking.",
            "confirmed_deliverables": "Dental clinic website with online appointment booking.",
            "functional_requirements": "Online appointment booking flow (exact calendar rules to be confirmed).",
            "technical_requirements": "To be confirmed",
            "constraints": "To be confirmed",
            "timeline": "To be confirmed (client requested ASAP)",
            "responsibilities": "To be confirmed",
            "items_to_be_confirmed": "Budget, exact launch date, calendar/EHR integration, brand assets, hosting.",
        },
        "deliverables": [
            {
                "id": "del-1",
                "title": "Online appointment booking interface",
                "status": "confirmed",
                "completed": False,
                "evidence_quote": "patients can book appointments online",
            },
            {
                "id": "del-2",
                "title": "Calendar / clinic software integration",
                "status": "awaiting_confirmation",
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
                "Hosting and maintenance responsibilities",
            ],
            "explanation": "The request states the core goal but omits budget, deadline, technical integrations, and acceptance criteria.",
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


def test_normal_and_vague_project_request_with_mock_gemini(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    req_text = (
        "We need a modern and user-friendly website for our dental clinic "
        "where patients can book appointments online ASAP."
    )
    mock_payload = _sample_valid_ai_payload(req_text)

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
    assert data["project_name"] == "Dental Clinic Booking"
    assert data["analysis"]["completeness_score"]["score"] == 38
    assert data["analysis"]["project_brief"]["technical_requirements"] == "To be confirmed"

    # Verify vague term detection & evidence quotes
    vague_terms = [v["term"] for v in data["analysis"]["vague_terms"]]
    assert "modern" in vague_terms
    assert "user-friendly" in vague_terms

    reqs = data["analysis"]["requirements"]
    confirmed = [r for r in reqs if r["status"] == "confirmed"]
    missing = [r for r in reqs if r["status"] == "missing"]
    assert len(confirmed) == 1
    assert confirmed[0]["evidence_quote"] == "patients can book appointments online"
    assert len(missing) == 1
    assert missing[0]["evidence_quote"] is None

    # Verify list & persistence
    list_res = client.get("/api/analyses")
    assert list_res.status_code == 200
    assert list_res.json()["total_count"] == 1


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
    assert "invalid" in res.json()["detail"].lower()
    assert client.get("/api/analyses").json()["total_count"] == 0


def test_gemini_schema_mismatch_confirmed_without_quote_returns_502(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-123")
    bad_payload = _sample_valid_ai_payload("Build an app")
    bad_payload["requirements"][0]["evidence_quote"] = ""  # violates Pydantic rule

    mock_client_instance = MagicMock()
    mock_client_instance.models.generate_content.return_value = SimpleNamespace(
        text=json.dumps(bad_payload)
    )

    with patch("app.services.gemini_service.genai.Client", return_value=mock_client_instance):
        res = client.post(
            "/api/analyses",
            json={
                "project_name": "Missing Quote Test",
                "category": "Mobile App",
                "client_request": "Build an app for tracking habits.",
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
    mock_payload = _sample_valid_ai_payload(req_text)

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
    updated_brief["timeline"] = "4 weeks from kickoff"
    updated_deliverables = created["analysis"]["deliverables"]
    updated_deliverables[0]["completed"] = True

    patch_res = client.patch(
        f"/api/analyses/{analysis_id}",
        json={"project_brief": updated_brief, "deliverables": updated_deliverables},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["analysis"]["project_brief"]["timeline"] == "4 weeks from kickoff"
    assert patch_res.json()["analysis"]["deliverables"][0]["completed"] is True

    del_res = client.delete(f"/api/analyses/{analysis_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/analyses/{analysis_id}").status_code == 404
