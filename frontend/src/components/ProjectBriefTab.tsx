import { Check, Copy, Download, Edit3, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProjectBrief, ProjectCategory } from '../types/analysis';
import {
  BRIEF_SECTIONS,
  exportBriefToPdf,
  formatCompleteBriefText,
} from '../utils/exportBrief';

interface ProjectBriefTabProps {
  projectName: string;
  category: ProjectCategory;
  brief: ProjectBrief;
  onSaveBrief: (updatedBrief: ProjectBrief) => Promise<void>;
}

export function ProjectBriefTab({
  projectName,
  category,
  brief,
  onSaveBrief,
}: ProjectBriefTabProps) {
  const [draft, setDraft] = useState<ProjectBrief>(brief);
  const [editingKey, setEditingKey] = useState<keyof ProjectBrief | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(brief);
  }, [brief]);

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSaveSection = async (key: keyof ProjectBrief) => {
    const cleanedValue = draft[key].trim() || 'To be confirmed';
    const nextBrief: ProjectBrief = { ...draft, [key]: cleanedValue };
    setSaving(true);
    try {
      await onSaveBrief(nextBrief);
      setDraft(nextBrief);
      setEditingKey(null);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = (key: keyof ProjectBrief) => {
    setDraft((prev) => ({ ...prev, [key]: brief[key] }));
    setEditingKey(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-navy-900">
            Professional Project Brief (17 Sections)
          </h2>
          <p className="text-xs text-slate-500">
            Edit any section inline, copy individual sections or the full brief, or export as PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              handleCopy('complete-brief', formatCompleteBriefText(projectName, category, draft))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            {copiedKey === 'complete-brief' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied Full Brief
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Complete Brief
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => exportBriefToPdf(projectName, category, draft)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {BRIEF_SECTIONS.map(({ key, label }) => {
          const isEditing = editingKey === key;
          const value = isEditing ? (draft[key] ?? '') : (draft[key] || 'To be confirmed');

          return (
            <section
              key={key}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-navy-800">
                  {label}
                </h3>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(key, `${label}\n${value}`)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-blue-600"
                    aria-label={`Copy ${label}`}
                  >
                    {copiedKey === key ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => setEditingKey(key)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                      aria-label={`Edit ${label}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  )}
                </div>
              </div>

              {isEditing ? (
                <div className="mt-3 space-y-3">
                  <textarea
                    rows={4}
                    value={value}
                    onChange={(e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="w-full rounded-lg border border-blue-300 p-3 text-sm leading-relaxed text-navy-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleCancelEdit(key)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveSection(key)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {value}
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
