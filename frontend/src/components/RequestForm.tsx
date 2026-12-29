import { AlertCircle, ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SAMPLE_REQUESTS } from '../data/sampleRequests';
import type { AnalyzeRequestPayload, ProjectCategory } from '../types/analysis';

interface RequestFormProps {
  onSubmit: (payload: AnalyzeRequestPayload) => Promise<void>;
  onCancel: () => void;
  submitting: boolean;
  apiError: string | null;
}

const CATEGORIES: ProjectCategory[] = ['Website', 'Mobile App', 'Software', 'Other'];

export function RequestForm({ onSubmit, onCancel, submitting, apiError }: RequestFormProps) {
  const [projectName, setProjectName] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Website');
  const [clientRequest, setClientRequest] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleLoadSample = (index: number) => {
    const sample = SAMPLE_REQUESTS[index];
    if (!sample) return;
    setProjectName(sample.project_name);
    setCategory(sample.category);
    setClientRequest(sample.client_request);
    setValidationError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = projectName.trim();
    const trimmedRequest = clientRequest.trim();

    if (!trimmedName) {
      setValidationError('Please enter a project name.');
      return;
    }
    if (!trimmedRequest) {
      setValidationError('Please paste the original client request before starting analysis.');
      return;
    }

    setValidationError(null);
    await onSubmit({
      project_name: trimmedName,
      category,
      client_request: trimmedRequest,
    });
  };

  const displayError = validationError || apiError;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Load sample:</span>
          {SAMPLE_REQUESTS.map((sample, idx) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => handleLoadSample(idx)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">New Project Analysis</h1>
          <p className="mt-1 text-sm text-slate-500">
            Paste the raw client email, message, or RFP. BriefReady will extract confirmed
            requirements with verbatim quotes and highlight everything still missing.
          </p>
        </div>

        {displayError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Unable to complete analysis</p>
              <p className="mt-0.5 text-rose-700">{displayError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="project-name"
                className="mb-1.5 block text-sm font-medium text-navy-900"
              >
                Project Name
              </label>
              <input
                id="project-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., BrightSmile Clinic Portal"
                disabled={submitting}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="project-category"
                className="mb-1.5 block text-sm font-medium text-navy-900"
              >
                Project Category
              </label>
              <select
                id="project-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                disabled={submitting}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="client-request"
                className="block text-sm font-medium text-navy-900"
              >
                Original Client Request
              </label>
              <span className="text-xs text-slate-400">
                {clientRequest.length.toLocaleString()} characters
              </span>
            </div>
            <textarea
              id="client-request"
              rows={10}
              value={clientRequest}
              onChange={(e) => setClientRequest(e.target.value)}
              placeholder="Paste the client's original message, email, or notes here..."
              disabled={submitting}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm leading-relaxed text-navy-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
            />
          </div>

          <div className="flex flex-col-reverse items-center justify-between gap-3 pt-2 sm:flex-row">
            <p className="text-xs text-slate-500">
              AI analysis never invents missing facts; unstated details are marked as{' '}
              <span className="font-medium text-slate-700">To be confirmed</span>.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysing with Gemini...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Start AI Analysis
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
