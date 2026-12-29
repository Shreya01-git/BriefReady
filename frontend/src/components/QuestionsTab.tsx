import { Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ClientQuestionItem, PriorityLevel } from '../types/analysis';

interface QuestionsTabProps {
  questions: ClientQuestionItem[];
  projectName: string;
}

const PRIORITIES: PriorityLevel[] = ['High', 'Medium', 'Low'];

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  High: 'border-rose-200 bg-rose-50 text-rose-800',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  Low: 'border-slate-200 bg-slate-100 text-slate-700',
};

interface NumberedQuestion extends ClientQuestionItem {
  displayNumber: number;
}

export function QuestionsTab({ questions, projectName }: QuestionsTabProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const groupedQuestions = useMemo(() => {
    let counter = 1;
    return PRIORITIES.map((priority) => {
      const items: NumberedQuestion[] = questions
        .filter((q) => q.priority === priority)
        .map((q) => ({ ...q, displayNumber: counter++ }));
      return { priority, items };
    }).filter((g) => g.items.length > 0);
  }, [questions]);

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const formatAllQuestions = () => {
    const lines: string[] = [`Client Discovery Questions — ${projectName}`, ''];
    for (const group of groupedQuestions) {
      lines.push(`${group.priority} Priority:`);
      for (const q of group.items) {
        lines.push(`${q.displayNumber}. ${q.question}`);
      }
      lines.push('');
    }
    return lines.join('\n').trim();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-navy-900">
            Prioritised Client Questions ({questions.length})
          </h2>
          <p className="text-xs text-slate-500">
            Specific, client-friendly questions with continuous numbering across priority groups.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleCopy('all', formatAllQuestions())}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          {copiedKey === 'all' ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied Questions
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Client Questions
            </>
          )}
        </button>
      </div>

      {groupedQuestions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No client questions generated.
        </div>
      ) : (
        groupedQuestions.map(({ priority, items }) => {
          const groupText = items.map((q) => `${q.displayNumber}. ${q.question}`).join('\n');

          return (
            <section
              key={priority}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${PRIORITY_STYLES[priority]}`}
                >
                  {priority} Priority ({items.length})
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(priority, groupText)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-600"
                >
                  {copiedKey === priority ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy {priority}
                    </>
                  )}
                </button>
              </div>

              <ol className="space-y-3">
                {items.map((q) => (
                  <li key={q.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                    <p className="text-sm font-medium text-navy-900">
                      {q.displayNumber}. {q.question}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>
                        <strong className="font-medium text-slate-700">Topic:</strong> {q.topic}
                      </span>
                      <span>
                        <strong className="font-medium text-slate-700">Why it matters:</strong>{' '}
                        {q.why_it_matters}
                      </span>
                      {q.related_to && (
                        <span>
                          <strong className="font-medium text-slate-700">Related to:</strong>{' '}
                          {q.related_to}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          );
        })
      )}
    </div>
  );
}
