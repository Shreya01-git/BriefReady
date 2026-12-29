import type {
  AnalysisListResponse,
  AnalysisRecord,
  AnalyzeRequestPayload,
  UpdateAnalysisPayload,
} from '../types/analysis';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string') {
      return data.detail;
    }
    if (Array.isArray(data?.detail)) {
      return data.detail
        .map((err: { loc?: string[]; msg?: string }) =>
          err.loc ? `${err.loc.join('.')}: ${err.msg}` : err.msg
        )
        .join('; ');
    }
  } catch {
    // ignore JSON parse failure on error body
  }
  return `Request failed with status ${response.status}`;
}

export async function checkHealth(): Promise<{ status: string; gemini_configured: string }> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function fetchAnalyses(): Promise<AnalysisListResponse> {
  const res = await fetch(`${API_BASE}/api/analyses`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function fetchAnalysisById(id: string): Promise<AnalysisRecord> {
  const res = await fetch(`${API_BASE}/api/analyses/${encodeURIComponent(id)}`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function createAnalysis(payload: AnalyzeRequestPayload): Promise<AnalysisRecord> {
  const res = await fetch(`${API_BASE}/api/analyses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function updateAnalysis(
  id: string,
  payload: UpdateAnalysisPayload
): Promise<AnalysisRecord> {
  const res = await fetch(`${API_BASE}/api/analyses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function deleteAnalysis(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/analyses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
}
