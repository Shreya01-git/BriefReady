import { CheckCircle2, HelpCircle, Quote, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { RequirementItem, RequirementStatus } from '../types/analysis';

interface RequirementsTabProps {
  requirements: RequirementItem[];
}

const STATUS_CONFIG: Record<
  RequirementStatus,
  { label: string; badgeClass: string; icon: typeof CheckCircle2 }
> = {
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  unclear: {
    label: 'Unclear',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: HelpCircle,
  },
  missing: {
    label: 'Missing',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle,
  },
};

export function RequirementsTab({ requirements }: RequirementsTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | RequirementStatus>('all');

  const counts = {
    all: requirements.length,
    confirmed: requirements.filter((r) => r.status === 'confirmed').length,
    unclear: requirements.filter((r) => r.status === 'unclear').length,
    missing: requirements.filter((r) => r.status === 'missing').length,
  };

  const filtered =
    statusFilter === 'all'
      ? requirements
      : requirements.filter((r) => r.status === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['all', 'confirmed', 'unclear', 'missing'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {status} ({counts[status]})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No requirements match this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const cfg = STATUS_CONFIG[req.status];
            const Icon = cfg.icon;
            return (
              <div
                key={req.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.badgeClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {cfg.label}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600">
                    {req.category.replace(/_/g, ' ')}
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-semibold text-navy-900">{req.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{req.description}</p>

                {req.status_reason && (
                  <p className="mt-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">Classification rationale: </span>
                    {req.status_reason}
                  </p>
                )}

                {req.evidence_quote && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <div>
                      <span className="font-semibold text-slate-500">Supporting phrase: </span>
                      <span className="italic">"{req.evidence_quote}"</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
