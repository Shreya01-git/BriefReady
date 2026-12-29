import {
  ArrowRight,
  BarChart3,
  Clock,
  FileText,
  FolderKanban,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AnalysisSummary } from '../types/analysis';

interface DashboardProps {
  analyses: AnalysisSummary[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  onNewAnalysis: () => void;
  onSelectAnalysis: (id: string) => void;
  onDeleteAnalysis: (id: string) => void;
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 75) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (score >= 50) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-rose-50 text-rose-700 border-rose-200';
}

export function Dashboard({
  analyses,
  totalCount,
  loading,
  error,
  onNewAnalysis,
  onSelectAnalysis,
  onDeleteAnalysis,
}: DashboardProps) {
  const avgScore =
    analyses.length > 0
      ? Math.round(
          analyses.reduce((sum, item) => sum + item.completeness_score, 0) / analyses.length
        )
      : 0;

  return (
    <div className="space-y-8">
      {/* Hero / Workspace Header */}
      <section className="rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center rounded-full bg-blue-500/20 px-3 py-1 text-xs font-medium text-blue-200">
              Evidence-Based Discovery Workspace
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Turn vague client requests into clear, actionable project briefs.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Extract confirmed facts with verbatim quotes, flag ambiguous terms, uncover scope
              risks, and generate client-ready questions before writing a single line of code.
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={onNewAnalysis}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-500 md:w-auto"
            >
              <Plus className="h-4 w-4" />
              New Project Analysis
            </button>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Analyses</span>
            <FolderKanban className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-navy-900">{totalCount}</p>
          <p className="mt-1 text-xs text-slate-500">Saved project discovery briefs</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Average Completeness</span>
            <BarChart3 className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-navy-900">
            {analyses.length > 0 ? `${avgScore}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across analysed client requests</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Recent Activity</span>
            <Clock className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 truncate text-lg font-semibold text-navy-900">
            {analyses[0] ? analyses[0].project_name : 'No analyses yet'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {analyses[0]
              ? new Date(analyses[0].created_at).toLocaleDateString()
              : 'Start your first analysis'}
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Recent Analyses */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Recent Analyses</h2>
            <p className="text-xs text-slate-500">
              Select a project to review requirements, edit the brief, or export PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            + Analyze Request
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading analyses...</div>
        ) : analyses.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-navy-900">
              No project analyses yet
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Paste a client email or project request to extract confirmed requirements, detect
              vague language, and generate a structured brief.
            </p>
            <button
              type="button"
              onClick={onNewAnalysis}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              New Project Analysis
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {analyses.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectAnalysis(item.id)}
                      className="text-left text-base font-semibold text-navy-900 hover:text-blue-600"
                    >
                      {item.project_name}
                    </button>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getScoreBadgeClasses(
                        item.completeness_score
                      )}`}
                    >
                      {item.completeness_score}% ({item.rating_label})
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>{new Date(item.created_at).toLocaleString()}</span>
                    <span className="text-emerald-700">{item.confirmed_count} confirmed</span>
                    <span className="text-amber-700">{item.unclear_count} unclear</span>
                    <span className="text-rose-700">{item.missing_count} missing</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectAnalysis(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-100"
                  >
                    Open Brief
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAnalysis(item.id)}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${item.project_name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
