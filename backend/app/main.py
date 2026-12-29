from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from app.database import (
    create_analysis,
    delete_analysis,
    get_analysis,
    init_db,
    list_analyses,
    update_analysis,
)
from app.schemas import (
    AnalysisListResponse,
    AnalysisRecord,
    AnalyzeRequest,
    UpdateAnalysisPayload,
)
from app.services.gemini_service import (
    GeminiConfigurationError,
    GeminiInvalidResponseError,
    GeminiServiceError,
    analyze_project_request,
)

# Load .env from project root or backend directory if present
_root_env = Path(__file__).resolve().parent.parent.parent / ".env"
_backend_env = Path(__file__).resolve().parent.parent / ".env"
if _root_env.exists():
    load_dotenv(_root_env)
elif _backend_env.exists():
    load_dotenv(_backend_env)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="BriefReady API",
    description="AI-powered project requirement analysis and brief generation API.",
    version="1.0.0",
    lifespan=lifespan,
)

_cors_origins_raw = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
_cors_origins = [origin.strip() for origin in _cors_origins_raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    configured = bool(api_key and api_key != "your_gemini_api_key_here")
    return {
        "status": "ok",
        "gemini_configured": "true" if configured else "false",
    }


@app.get("/api/analyses", response_model=AnalysisListResponse)
def get_analyses() -> AnalysisListResponse:
    return list_analyses()


@app.post(
    "/api/analyses",
    response_model=AnalysisRecord,
    status_code=status.HTTP_201_CREATED,
)
def create_new_analysis(payload: AnalyzeRequest) -> AnalysisRecord:
    try:
        analysis_output = analyze_project_request(
            project_name=payload.project_name,
            category=payload.category,
            client_request=payload.client_request,
        )
    except GeminiConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except GeminiInvalidResponseError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI returned an invalid structured response: {exc}",
        ) from exc
    except GeminiServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    return create_analysis(
        project_name=payload.project_name,
        category=payload.category,
        client_request=payload.client_request,
        analysis=analysis_output,
    )


@app.get("/api/analyses/{analysis_id}", response_model=AnalysisRecord)
def get_single_analysis(analysis_id: str) -> AnalysisRecord:
    record = get_analysis(analysis_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found.",
        )
    return record


@app.patch("/api/analyses/{analysis_id}", response_model=AnalysisRecord)
def patch_analysis(analysis_id: str, payload: UpdateAnalysisPayload) -> AnalysisRecord:
    updated = update_analysis(analysis_id, payload)
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found.",
        )
    return updated


@app.delete("/api/analyses/{analysis_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_analysis(analysis_id: str) -> None:
    deleted = delete_analysis(analysis_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found.",
        )
