from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from app.schemas import (
    AnalysisListResponse,
    AnalysisRecord,
    AnalysisSummary,
    GeminiAnalysisOutput,
    ProjectCategory,
    UpdateAnalysisPayload,
)


def _get_db_path() -> Path:
    env_path = os.getenv("DATABASE_PATH")
    if env_path:
        return Path(env_path)
    return Path(__file__).resolve().parent.parent / "briefready.db"


def _connect() -> sqlite3.Connection:
    db_path = _get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                project_name TEXT NOT NULL,
                category TEXT NOT NULL,
                client_request TEXT NOT NULL,
                analysis_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def _migrate_legacy_analysis_json(raw: dict[str, Any]) -> dict[str, Any]:
    """Upgrade any v1 stored analysis JSON in-memory so existing records remain readable."""
    data = dict(raw)

    for vt in data.get("vague_terms", []):
        if isinstance(vt, dict):
            reason = vt.get("clarification_reason") or "Needs concrete definition."
            vt.setdefault("why_vague", reason)
            vt.setdefault("clarification_needed", reason)
            vt.setdefault(
                "suggested_question",
                f"What specific criteria or examples define '{vt.get('term', 'this')}' for you?",
            )

    for gap in data.get("scope_gaps", []):
        if isinstance(gap, dict):
            gap.setdefault("evidence_or_explanation", gap.get("description", "Not specified in request."))
            gap.setdefault("recommended_clarification", f"Clarify scope for: {gap.get('title', 'this item')}.")

    for risk in data.get("risks", []):
        if isinstance(risk, dict):
            prio = risk.get("priority", "Medium")
            risk.setdefault("likelihood", prio)
            risk.setdefault("impact", prio)
            risk.setdefault("mitigation_suggestion", "Confirm requirements before implementation.")

    for q in data.get("client_questions", []):
        if isinstance(q, dict):
            q.setdefault("topic", q.get("related_to") or "General")
            q.setdefault("why_it_matters", q.get("rationale") or "Helps finalize project scope.")

    brief = data.get("project_brief")
    if isinstance(brief, dict) and "business_objectives" not in brief:
        brief["business_objectives"] = brief.get("objectives", "To be confirmed")
        brief["confirmed_requirements"] = brief.get("confirmed_deliverables", "To be confirmed")
        brief["non_functional_requirements"] = "To be confirmed"
        brief["in_scope_items"] = brief.get("confirmed_deliverables", "To be confirmed")
        brief["out_of_scope_items"] = "To be confirmed"
        brief["project_constraints"] = brief.get("constraints", "To be confirmed")
        brief["timeline_and_milestones"] = brief.get("timeline", "To be confirmed")
        brief["deliverables"] = brief.get("confirmed_deliverables", "To be confirmed")
        brief["acceptance_criteria"] = "To be confirmed"
        brief["assumptions"] = "To be confirmed"
        brief["dependencies"] = "To be confirmed"
        brief["client_responsibilities"] = brief.get("responsibilities", "To be confirmed")
        brief["items_awaiting_confirmation"] = brief.get("items_to_be_confirmed", "To be confirmed")
        brief["risks_and_mitigation"] = "To be confirmed"

    return data


def create_analysis(
    project_name: str,
    category: ProjectCategory,
    client_request: str,
    analysis: GeminiAnalysisOutput,
) -> AnalysisRecord:
    now = datetime.now(timezone.utc)
    record_id = str(uuid.uuid4())
    now_iso = now.isoformat()
    payload = analysis.model_dump_json()

    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO analyses (id, project_name, category, client_request, analysis_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (record_id, project_name, category, client_request, payload, now_iso, now_iso),
        )
        conn.commit()

    return AnalysisRecord(
        id=record_id,
        project_name=project_name,
        category=category,
        client_request=client_request,
        created_at=now,
        updated_at=now,
        analysis=analysis,
    )


def _row_to_record(row: sqlite3.Row) -> AnalysisRecord:
    raw = json.loads(row["analysis_json"])
    migrated = _migrate_legacy_analysis_json(raw)
    analysis = GeminiAnalysisOutput.model_validate(migrated)
    return AnalysisRecord(
        id=row["id"],
        project_name=row["project_name"],
        category=row["category"],
        client_request=row["client_request"],
        created_at=datetime.fromisoformat(row["created_at"]),
        updated_at=datetime.fromisoformat(row["updated_at"]),
        analysis=analysis,
    )


def list_analyses() -> AnalysisListResponse:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM analyses ORDER BY created_at DESC"
        ).fetchall()

    summaries: list[AnalysisSummary] = []
    for row in rows:
        record = _row_to_record(row)
        reqs = record.analysis.requirements
        summaries.append(
            AnalysisSummary(
                id=record.id,
                project_name=record.project_name,
                category=record.category,
                created_at=record.created_at,
                updated_at=record.updated_at,
                completeness_score=record.analysis.completeness_score.score,
                rating_label=record.analysis.completeness_score.rating_label,
                confirmed_count=sum(1 for r in reqs if r.status == "confirmed"),
                unclear_count=sum(1 for r in reqs if r.status == "unclear"),
                missing_count=sum(1 for r in reqs if r.status == "missing"),
            )
        )

    return AnalysisListResponse(total_count=len(summaries), items=summaries)


def get_analysis(analysis_id: str) -> Optional[AnalysisRecord]:
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM analyses WHERE id = ?",
            (analysis_id,),
        ).fetchone()
    if row is None:
        return None
    return _row_to_record(row)


def update_analysis(
    analysis_id: str,
    patch: UpdateAnalysisPayload,
) -> Optional[AnalysisRecord]:
    existing = get_analysis(analysis_id)
    if existing is None:
        return None

    updated_analysis = existing.analysis.model_copy(deep=True)
    if patch.project_brief is not None:
        updated_analysis.project_brief = patch.project_brief
    if patch.deliverables is not None:
        updated_analysis.deliverables = patch.deliverables

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()

    with _connect() as conn:
        conn.execute(
            """
            UPDATE analyses
            SET analysis_json = ?, updated_at = ?
            WHERE id = ?
            """,
            (updated_analysis.model_dump_json(), now_iso, analysis_id),
        )
        conn.commit()

    return AnalysisRecord(
        id=existing.id,
        project_name=existing.project_name,
        category=existing.category,
        client_request=existing.client_request,
        created_at=existing.created_at,
        updated_at=now,
        analysis=updated_analysis,
    )


def delete_analysis(analysis_id: str) -> bool:
    with _connect() as conn:
        cursor = conn.execute("DELETE FROM analyses WHERE id = ?", (analysis_id,))
        conn.commit()
        return cursor.rowcount > 0
