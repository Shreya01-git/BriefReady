import { CheckCircle2, Clock, Edit3, Plus, Save, Sparkles, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { DeliverableItem, DeliverableStatus } from '../types/analysis';

interface DeliverablesTabProps {
  deliverables: DeliverableItem[];
  onUpdateDeliverables: (updated: DeliverableItem[]) => Promise<void>;
}

const STATUS_BADGE: Record<DeliverableStatus, { label: string; className: string }> = {
  confirmed: {
    label: 'Confirmed',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  awaiting_confirmation: {
    label: 'Awaiting Confirmation',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  suggested: {
    label: 'Suggested (AI)',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
  },
};

export function DeliverablesTab({
  deliverables,
  onUpdateDeliverables,
}: DeliverablesTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | DeliverableStatus>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newStatus, setNewStatus] = useState<DeliverableStatus>('confirmed');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<DeliverableStatus>('confirmed');
  const [saving, setSaving] = useState(false);

  const counts = {
    all: deliverables.length,
    confirmed: deliverables.filter((d) => d.status === 'confirmed').length,
    awaiting_confirmation: deliverables.filter((d) => d.status === 'awaiting_confirmation').length,
    suggested: deliverables.filter((d) => d.status === 'suggested').length,
  };
  const completedCount = deliverables.filter((d) => d.completed).length;

  const filtered =
    statusFilter === 'all'
      ? deliverables
      : deliverables.filter((d) => d.status === statusFilter);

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

  const handleStartEdit = (item: DeliverableItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDescription(item.description || '');
    setEditStatus(item.status);
  };

  const handleSaveEdit = async (id: string) => {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) return;
    const next = deliverables.map((d) =>
      d.id === id
        ? {
            ...d,
            title: trimmedTitle,
            description: editDescription.trim() || 'Project deliverable item.',
            status: editStatus,
          }
        : d
    );
    setSaving(true);
    try {
      await onUpdateDeliverables(next);
      setEditingId(null);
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
      description: newDescription.trim() || 'Custom project deliverable.',
      status: newStatus,
      completed: false,
      evidence_quote: null,
    };
    setSaving(true);
    try {
      await onUpdateDeliverables([...deliverables, item]);
      setNewTitle('');
      setNewDescription('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary & Add Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Deliverables Checklist</h2>
            <p className="text-xs text-slate-500">
              {completedCount} of {deliverables.length} deliverables marked completed
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {counts.confirmed} Confirmed
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <Clock className="h-4 w-4" /> {counts.awaiting_confirmation} Awaiting Confirmation
            </span>
            <span className="inline-flex items-center gap-1 text-blue-700">
              <Sparkles className="h-4 w-4" /> {counts.suggested} Suggested
            </span>
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Deliverable name..."
            className="sm:col-span-4 rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
          />
          <input
            type="text"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="Description (optional)..."
            className="sm:col-span-4 rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as DeliverableStatus)}
            aria-label="New deliverable status"
            className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900"
          >
            <option value="confirmed">Confirmed</option>
            <option value="awaiting_confirmation">Awaiting Confirmation</option>
            <option value="suggested">Suggested</option>
          </select>
          <button
            type="submit"
            disabled={saving || !newTitle.trim()}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'confirmed', label: 'Confirmed' },
            { key: 'awaiting_confirmation', label: 'Awaiting Confirmation' },
            { key: 'suggested', label: 'Suggested' },
          ] as const
        ).map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === key
                ? 'bg-navy-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label} ({counts[key]})
          </button>
        ))}
      </div>

      {/* Deliverables List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No deliverables match this filter.
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((item) => {
            const isEditing = editingId === item.id;
            const badge = STATUS_BADGE[item.status];

            return (
              <li
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit deliverable name"
                        className="sm:col-span-2 rounded-lg border border-blue-300 px-3 py-1.5 text-sm text-navy-900"
                      />
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as DeliverableStatus)}
                        aria-label="Edit deliverable status"
                        className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-sm text-navy-900"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="awaiting_confirmation">Awaiting Confirmation</option>
                        <option value="suggested">Suggested</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      aria-label="Edit deliverable description"
                      className="w-full rounded-lg border border-blue-300 px-3 py-1.5 text-sm text-navy-900"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={saving || !editTitle.trim()}
                        onClick={() => handleSaveEdit(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        disabled={saving}
                        onChange={() => handleToggle(item.id)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              item.completed ? 'text-slate-400 line-through' : 'text-navy-900'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                        {item.evidence_quote && (
                          <p className="mt-1 text-xs italic text-slate-500">
                            Evidence: "{item.evidence_quote}"
                          </p>
                        )}
                      </div>
                    </label>

                    <div className="flex items-center gap-1 self-end sm:self-start">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleStartEdit(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
                        aria-label={`Edit ${item.title}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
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
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
