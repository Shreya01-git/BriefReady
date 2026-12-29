import {
  AlertTriangle,
  ArrowLeft,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FileText,
  HelpCircle,
  Info,
  ListChecks,
} from 'lucide-react';
import { useState } from 'react';
import type { AnalysisRecord, DeliverableItem, ProjectBrief } from '../types/analysis';
import { DeliverablesTab } from './DeliverablesTab';
import { ProjectBriefTab } from './ProjectBriefTab';
import { QuestionsTab } from './QuestionsTab';
import { RequirementsTab } from './RequirementsTab';
import { VagueAndRisksTab } from './VagueAndRisksTab';

interface AnalysisWorkspaceProps {
  record: AnalysisRecord;
  onBack: () => void;
  onUpdateBrief: (updatedBrief: ProjectBrief) => Promise<void>;
  onUpdateDeliverables: (updatedDeliverables: DeliverableItem[]) => Promise<void>;
}

type WorkspaceTab = 'brief' | 'requirements' | 'risks' | 'questions' | 'deliverables';

export function AnalysisWorkspace({
  record,
  onBack,
  onUpdateBrief,
  onUpdateDeliverables,
}: AnalysisWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('brief');
  const [showOriginal, setShowOriginal] = useState(false);

  const { analysis } = record;
  const { completeness_score } = analysis;

  const scoreColor =
    completeness_score.score >= 75
      ? 'text-emerald-600'
      : completeness_score.score >= 50
      ? 'text-amber-600'
      : 'text-rose-600';

  const tabs: Array<{ id: WorkspaceTab; label: string; icon: typeof FileText; count?: number }> = [
    { id: 'brief', label: 'Project Brief', icon: FileText },
    {
      id: 'requirements',
      label: 'Requirements',
      icon: ListChecks,
      count: analysis.requirements.length,
    },
    {
      id: 'risks',
      label: 'Vague Terms & Risks',
      icon: AlertTriangle,
      count: analysis.vague_terms.length + analysis.scope_gaps.length + analysis.risks.length,
    },
    {
      id: 'questions',
      label: 'Client Questions',
      icon: HelpCircle,
      count: analysis.client_questions.length,
    },
    {
      id: 'deliverables',
      label: 'Deliverables Checklist',
      icon: CheckSquare,
      count: analysis.deliverables.length,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>

        <button
          type="button"
          onClick={() => setShowOriginal((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 shadow-sm hover:bg-slate-50"
        >
          {showOriginal ? 'Hide Original Request' : 'View Original Request'}
          {showOriginal ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Header & Completeness Score Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
              {record.category}
            </span>
            <span className="text-xs text-slate-400">
              Analysed {new Date(record.created_at).toLocaleString()}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-navy-900">{record.project_name}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {analysis.project_overview}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Completeness Score
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
              {completeness_score.rating_label}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className={`text-4xl font-bold ${scoreColor}`}>
              {completeness_score.score}
            </span>
            <span className="text-sm text-slate-400">/ 100</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {completeness_score.explanation}
          </p>

          {completeness_score.missing_info_summary.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-navy-900">Key Missing Info:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                {completeness_score.missing_info_summary.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-slate-50 p-2.5 text-[11px] leading-snug text-slate-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{completeness_score.disclaimer}</span>
          </div>
        </div>
      </div>

      {showOriginal && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Original Client Request
          </h2>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
            {record.client_request}
          </pre>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="border-b border-slate-200">
        <nav className="-mb-px flex gap-2 overflow-x-auto pb-px" aria-label="Analysis sections">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-navy-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      isActive ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === 'brief' && (
          <ProjectBriefTab
            projectName={record.project_name}
            category={record.category}
            brief={analysis.project_brief}
            onSaveBrief={onUpdateBrief}
          />
        )}
        {activeTab === 'requirements' && (
          <RequirementsTab requirements={analysis.requirements} />
        )}
        {activeTab === 'risks' && (
          <VagueAndRisksTab
            vagueTerms={analysis.vague_terms}
            scopeGaps={analysis.scope_gaps}
            risks={analysis.risks}
          />
        )}
        {activeTab === 'questions' && (
          <QuestionsTab
            questions={analysis.client_questions}
            projectName={record.project_name}
          />
        )}
        {activeTab === 'deliverables' && (
          <DeliverablesTab
            deliverables={analysis.deliverables}
            onUpdateDeliverables={onUpdateDeliverables}
          />
        )}
      </div>
    </div>
  );
}
