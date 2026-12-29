import { AlertTriangle, MessageSquareWarning, ShieldAlert } from 'lucide-react';
import type { PriorityLevel, RiskItem, ScopeGapItem, VagueTermItem } from '../types/analysis';

interface VagueAndRisksTabProps {
  vagueTerms: VagueTermItem[];
  scopeGaps: ScopeGapItem[];
  risks: RiskItem[];
}

function getPriorityBadge(priority: PriorityLevel): string {
  if (priority === 'High') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (priority === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export function VagueAndRisksTab({ vagueTerms, scopeGaps, risks }: VagueAndRisksTabProps) {
  return (
    <div className="space-y-6">
      {/* Vague Language Detection */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <MessageSquareWarning className="h-5 w-5 text-amber-600" />
          <h2 className="text-base font-semibold text-navy-900">
            Vague Language Detected ({vagueTerms.length})
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Subjective or ambiguous phrases found in the client request that need concrete definitions.
        </p>

        {vagueTerms.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No vague terms flagged.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {vagueTerms.map((item, idx) => (
              <div
                key={`${item.term}-${idx}`}
                className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    "{item.term}"
                  </span>
                </div>
                <p className="text-xs italic text-slate-600">
                  Context: "{item.context_quote}"
                </p>
                <p className="text-xs text-slate-700">
                  <strong className="font-semibold text-navy-900">Why it is vague: </strong>
                  {item.why_vague}
                </p>
                <p className="text-xs text-slate-700">
                  <strong className="font-semibold text-navy-900">Clarification needed: </strong>
                  {item.clarification_needed}
                </p>
                <p className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-slate-700">
                  <strong className="font-semibold text-blue-700">Suggested question: </strong>
                  {item.suggested_question}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Scope Gaps & Risks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-navy-900">
              Scope Gaps ({scopeGaps.length})
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Missing decisions that could cause scope creep or delivery disagreements.
          </p>

          <div className="mt-4 space-y-3">
            {scopeGaps.length === 0 ? (
              <p className="text-sm text-slate-500">No scope gaps identified.</p>
            ) : (
              scopeGaps.map((gap, idx) => (
                <div key={`${gap.title}-${idx}`} className="rounded-xl border border-slate-200 p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-navy-900">{gap.title}</h3>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadge(
                        gap.priority
                      )}`}
                    >
                      {gap.priority}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{gap.description}</p>
                  <p className="text-xs text-slate-600">
                    <strong className="font-medium text-slate-700">Evidence / Explanation: </strong>
                    {gap.evidence_or_explanation}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong className="font-medium text-slate-700">Potential impact: </strong>
                    {gap.impact}
                  </p>
                  <p className="text-xs text-blue-700">
                    <strong className="font-medium">Recommended clarification: </strong>
                    {gap.recommended_clarification}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-600" />
            <h2 className="text-base font-semibold text-navy-900">
              Project Risks ({risks.length})
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Schedule, budget, or technical risks grounded in current unknowns.
          </p>

          <div className="mt-4 space-y-3">
            {risks.length === 0 ? (
              <p className="text-sm text-slate-500">No risks identified.</p>
            ) : (
              risks.map((risk, idx) => (
                <div
                  key={`${risk.title}-${idx}`}
                  className="rounded-xl border border-slate-200 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium text-slate-500">{risk.category}</span>
                      <h3 className="text-sm font-semibold text-navy-900">{risk.title}</h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadge(
                        risk.priority
                      )}`}
                    >
                      {risk.priority}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{risk.description}</p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                      Likelihood: <strong>{risk.likelihood}</strong>
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                      Impact: <strong>{risk.impact}</strong>
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong className="font-medium text-slate-700">Mitigation: </strong>
                    {risk.mitigation_suggestion}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
