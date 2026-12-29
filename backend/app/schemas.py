from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator


ProjectCategory = Literal["Website", "Mobile App", "Software", "Other"]
RequirementStatus = Literal["confirmed", "unclear", "missing"]
RequirementCategory = Literal[
    "objective",
    "deliverable",
    "feature",
    "functional",
    "non_functional",
    "technical",
    "deadline",
    "budget",
    "constraint",
    "responsibility",
    "security",
    "integration",
    "hosting",
    "authentication",
    "payment",
    "shipping",
    "product_attribute",
    "inventory",
    "user_role",
    "maintenance",
    "performance",
    "accessibility",
]
PriorityLevel = Literal["High", "Medium", "Low"]
DeliverableStatus = Literal["confirmed", "awaiting_confirmation", "suggested"]


class AnalyzeRequest(BaseModel):
    project_name: str = Field(..., min_length=1, max_length=150)
    category: ProjectCategory = "Website"
    client_request: str = Field(..., min_length=1, max_length=25000)

    @field_validator("project_name", "client_request")
    @classmethod
    def must_not_be_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned


class RequirementItem(BaseModel):
    id: str = Field(..., min_length=1)
    category: RequirementCategory
    title: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    status: RequirementStatus
    evidence_quote: Optional[str] = None
    status_reason: str = Field(
        default="Classified based on explicit statements or omissions in the client request.",
        min_length=1,
    )

    @model_validator(mode="after")
    def validate_evidence_quote(self) -> "RequirementItem":
        if self.status in ("confirmed", "unclear"):
            if not self.evidence_quote or not self.evidence_quote.strip():
                raise ValueError(
                    f"Requirement '{self.title}' with status '{self.status}' must include a non-empty evidence_quote."
                )
            self.evidence_quote = self.evidence_quote.strip()
        else:
            self.evidence_quote = None
        return self


class VagueTermItem(BaseModel):
    term: str = Field(..., min_length=1)
    context_quote: str = Field(..., min_length=1)
    why_vague: str = Field(..., min_length=1)
    clarification_needed: str = Field(..., min_length=1)
    suggested_question: str = Field(..., min_length=1)


class ScopeGapItem(BaseModel):
    title: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    evidence_or_explanation: str = Field(..., min_length=1)
    impact: str = Field(..., min_length=1)
    priority: PriorityLevel
    recommended_clarification: str = Field(..., min_length=1)


class RiskItem(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    likelihood: PriorityLevel
    impact: PriorityLevel
    priority: PriorityLevel
    mitigation_suggestion: str = Field(..., min_length=1)


class ClientQuestionItem(BaseModel):
    id: str = Field(..., min_length=1)
    question: str = Field(..., min_length=1)
    topic: str = Field(..., min_length=1)
    priority: PriorityLevel
    why_it_matters: str = Field(..., min_length=1)
    related_to: Optional[str] = None


class ProjectBrief(BaseModel):
    project_overview: str = Field(..., min_length=1)
    business_objectives: str = Field(..., min_length=1)
    confirmed_requirements: str = Field(..., min_length=1)
    functional_requirements: str = Field(..., min_length=1)
    non_functional_requirements: str = Field(..., min_length=1)
    in_scope_items: str = Field(..., min_length=1)
    out_of_scope_items: str = Field(..., min_length=1)
    technical_requirements: str = Field(..., min_length=1)
    project_constraints: str = Field(..., min_length=1)
    timeline_and_milestones: str = Field(..., min_length=1)
    deliverables: str = Field(..., min_length=1)
    acceptance_criteria: str = Field(..., min_length=1)
    assumptions: str = Field(..., min_length=1)
    dependencies: str = Field(..., min_length=1)
    client_responsibilities: str = Field(..., min_length=1)
    items_awaiting_confirmation: str = Field(..., min_length=1)
    risks_and_mitigation: str = Field(..., min_length=1)


class DeliverableItem(BaseModel):
    id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    description: str = Field(default="Project deliverable item.", min_length=1)
    status: DeliverableStatus
    completed: bool = False
    evidence_quote: Optional[str] = None


class CompletenessScore(BaseModel):
    score: int = Field(..., ge=0, le=100)
    rating_label: str = Field(..., min_length=1)
    missing_info_summary: list[str] = Field(default_factory=list)
    explanation: str = Field(..., min_length=1)
    disclaimer: str = Field(
        default=(
            "This score reflects how much core project information was explicitly present in the client request. "
            "It is an aid for discovery and not an objective guarantee of project readiness."
        )
    )


class GeminiAnalysisOutput(BaseModel):
    project_overview: str = Field(..., min_length=1)
    requirements: list[RequirementItem] = Field(default_factory=list)
    vague_terms: list[VagueTermItem] = Field(default_factory=list)
    scope_gaps: list[ScopeGapItem] = Field(default_factory=list)
    risks: list[RiskItem] = Field(default_factory=list)
    client_questions: list[ClientQuestionItem] = Field(default_factory=list)
    project_brief: ProjectBrief
    deliverables: list[DeliverableItem] = Field(default_factory=list)
    completeness_score: CompletenessScore


class AnalysisRecord(BaseModel):
    id: str
    project_name: str
    category: ProjectCategory
    client_request: str
    created_at: datetime
    updated_at: datetime
    analysis: GeminiAnalysisOutput


class AnalysisSummary(BaseModel):
    id: str
    project_name: str
    category: ProjectCategory
    created_at: datetime
    updated_at: datetime
    completeness_score: int
    rating_label: str
    confirmed_count: int
    unclear_count: int
    missing_count: int


class AnalysisListResponse(BaseModel):
    total_count: int
    items: list[AnalysisSummary]


class UpdateAnalysisPayload(BaseModel):
    project_brief: Optional[ProjectBrief] = None
    deliverables: Optional[list[DeliverableItem]] = None
