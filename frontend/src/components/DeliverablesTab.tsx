import { CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { DeliverableItem, DeliverableStatus } from '../types/analysis';

interface DeliverablesTabProps {
  deliverables: DeliverableItem[];
  onUpdateDeliverables: (updated: DeliverableItem[]) => Promise<void>;
}

export function DeliverablesTab({
  deliverables,
  onUpdateDeliverables,
}: DeliverablesTabProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newStatus, setNewStatus] = useState<DeliverableStatus>('confirmed');
  const [saving, setSaving] = useState(false);

  const completedCount = deliverables.filter((d) => d.completed).length;

  const handleToggle = async (id: string) => {
    const next = deliverables.map((d) =>
      d.id === id ? { ...d, completed: !d.completed } : d
    );
    setSaving(true);
    try {
      await onUpdateDeliverables(next);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: DeliverableStatus) => {
    const next = deliverables.map((d) => (d.id === id ? { ...d, status } : d));
    setSaving(true);
    try {
      await onUpdateDeliverables(next);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const next = deliverables.filter((d) => d.id !== id);
    setSaving(true);
    try {
      await onUpdateDeliverables(next);
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const item: DeliverableItem = {
      id: `del-${Date.now()}`,
      title: trimmed,
      status: newStatus,
      completed: false,
      evidence_quote: null,
    };
    setSaving(true);
    try {
      await onUpdateDeliverables([...deliverables, item]);
      setNewTitle('');
    } finally {
      setSaving(false);
    }
  };

  const confirmedItems = deliverables.filter((d) => d.status === 'confirmed');
  const awaitingItems = deliverables.filter((d) => d.status === 'awaiting_confirmation');

  const renderGroup = (
    title: string,
    subtitle: string,
    items: DeliverableItem[],
    badgeClass: string,
    badgeLabel: string
  ) => (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-navy-900">
            {title} ({items.length})
          </h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
          {badgeLabel}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No items in this section.</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 sm:flex-row sm:items-center"
            >
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={item.completed}
                  disabled={saving}
                  onChange={() => handleToggle(item.id)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <div>
                  <span
                    className={`text-sm font-medium ${
                      item.completed ? 'text-slate-400 line-through' : 'text-navy-900'
                    }`}
                  >
                    {item.title}
                  </span>
                  {item.evidence_quote && (
                    <p className="mt-0.5 text-xs italic text-slate-500">
                      Evidence: "{item.evidence_quote}"
                    </p>
                  )}
                </div>
              </label>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <select
                  value={item.status}
                  disabled={saving}
                  onChange={(e) =>
                    handleStatusChange(item.id, e.target.value as DeliverableStatus)
                  }
                  aria-label={`Confirmation status for ${item.title}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="awaiting_confirmation">Awaiting Confirmation</option>
                </select>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(item.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`Remove ${item.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="space-y-5">
      {/* Progress & Add Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Deliverables Checklist</h2>
            <p className="text-xs text-slate-500">
              {completedCount} of {deliverables.length} deliverables marked completed
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {confirmedItems.length} Confirmed
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <Clock className="h-4 w-4" /> {awaitingItems.length} Awaiting Confirmation
            </span>
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a deliverable item..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as DeliverableStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900"
          >
            <option value="confirmed">Confirmed</option>
            <option value="awaiting_confirmation">Awaiting Confirmation</option>
          </select>
          <button
            type="submit"
            disabled={saving || !newTitle.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        </form>
      </div>

      {renderGroup(
        'Confirmed Deliverables',
        'Explicitly requested by the client in the original request.',
        confirmedItems,
        'border-emerald-200 bg-emerald-50 text-emerald-700',
        'Confirmed'
      )}

      {renderGroup(
        'Awaiting Client Confirmation',
        'Implied or unclear items that must be confirmed before committing to scope.',
        awaitingItems,
        'border-amber-200 bg-amber-50 text-amber-700',
        'Awaiting Confirmation'
      )}
    </div>
  );
}
