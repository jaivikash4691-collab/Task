import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Flag, Layers, Sparkles, Trash2, X } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { AnimatedBackground } from '../motion-primitives/AnimatedBackground';
import {
  PRIORITIES,
  PRIORITY_META,
  STATUSES,
  formatDateTimeShort,
  toDateInputValue,
} from './TaskConstants';

export function TaskModal({
  open,
  task = null,
  initialStatus = 'To Do',
  initialDueDate = '',
  categories = [],
  onClose,
  onSaved,
  onDeleteRequest,
}) {
  const toast = useToast();
  const isEditing = Boolean(task?.id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('To Do');
  const [categoryId, setCategoryId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setPriority(task.priority || 'Medium');
      setStatus(task.status || 'To Do');
      setCategoryId(task.category_id ? String(task.category_id) : '');
      setDueDate(toDateInputValue(task.due_date));
    } else {
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setStatus(initialStatus || 'To Do');
      setCategoryId(categories[0]?.id ? String(categories[0].id) : '');
      setDueDate(initialDueDate || '');
    }
  }, [open, task, initialStatus, initialDueDate, categories]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        status,
        category_id: categoryId ? Number(categoryId) : null,
        due_date: dueDate || null,
      };

      const res = isEditing
        ? await api.put(`/tasks/${task.id}`, payload)
        : await api.post('/tasks', payload);

      toast.success(isEditing ? 'Task updated.' : 'Task created.');
      onSaved?.(res.data.task);
      onClose();
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => !saving && onClose()}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto border p-6 shadow-2xl sm:p-7"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <div
              className="mb-6 flex items-start justify-between gap-4 border-b pb-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div>
                <p
                  className="font-mono-tech text-[11px] tracking-[0.22em] uppercase"
                  style={{ color: 'var(--accent-lime-text)' }}
                >
                  {isEditing ? `TASK // #${task.id}` : 'NEW DIRECTIVE'}
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold tracking-tight">
                  {isEditing ? 'Inspect & Edit Task' : 'Initialize New Task'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="border p-2 opacity-70 transition hover:opacity-100"
                style={{ borderColor: 'var(--border-hairline)' }}
                aria-label="Close task modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 border border-[#FF796C] bg-[#FF796C]/15 px-3.5 py-2.5 text-sm text-[#FF796C]"
              >
                {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="task-title"
                  className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Title *
                </label>
                <input
                  id="task-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Ship spatial Kanban physics engine"
                  autoFocus
                  className="w-full border bg-transparent px-4 py-3 text-base font-medium outline-none transition focus:border-[#C5FF4A]"
                  style={{ borderColor: 'var(--border-strong)' }}
                />
              </div>

              <div>
                <label
                  htmlFor="task-description"
                  className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Specification / Notes
                </label>
                <textarea
                  id="task-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add context, acceptance criteria, or technical specs..."
                  className="w-full resize-y border bg-transparent px-4 py-3 text-sm outline-none transition focus:border-[#C5FF4A]"
                  style={{ borderColor: 'var(--border-strong)' }}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <span
                    className="font-mono-tech mb-2 flex items-center gap-1.5 text-[11px] tracking-[0.18em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Flag className="h-3.5 w-3.5" /> Priority
                  </span>
                  <div
                    className="grid grid-cols-4 border p-1"
                    style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
                  >
                    <AnimatedBackground
                      defaultValue={priority}
                      onValueChange={(val) => val && setPriority(val)}
                      className="bg-[#C5FF4A]/18 border border-[#C5FF4A]/50"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                    >
                      {PRIORITIES.map((p) => (
                        <button
                          key={p}
                          type="button"
                          data-id={p}
                          className="w-full py-2 text-center text-xs font-semibold transition"
                          style={{
                            color: priority === p ? PRIORITY_META[p].color : 'var(--text-muted)',
                          }}
                        >
                          {p}
                        </button>
                      ))}
                    </AnimatedBackground>
                  </div>
                </div>

                <div>
                  <span
                    className="font-mono-tech mb-2 flex items-center gap-1.5 text-[11px] tracking-[0.18em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Layers className="h-3.5 w-3.5" /> Status
                  </span>
                  <div
                    className="grid grid-cols-3 border p-1"
                    style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
                  >
                    <AnimatedBackground
                      defaultValue={status}
                      onValueChange={(val) => val && setStatus(val)}
                      className="bg-[#A78BFA]/20 border border-[#A78BFA]/50"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                    >
                      {STATUSES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          data-id={s}
                          className="w-full py-2 text-center text-xs font-semibold transition"
                          style={{
                            color: status === s ? 'var(--text-primary)' : 'var(--text-muted)',
                          }}
                        >
                          {s}
                        </button>
                      ))}
                    </AnimatedBackground>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="task-category"
                    className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Category
                  </label>
                  <select
                    id="task-category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full border px-3.5 py-2.5 text-sm outline-none transition focus:border-[#C5FF4A]"
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-due-date"
                    className="font-mono-tech mb-1.5 flex items-center gap-1.5 text-[11px] tracking-[0.18em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Calendar className="h-3.5 w-3.5" /> Deadline
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full border px-3.5 py-2.5 text-sm outline-none transition focus:border-[#C5FF4A]"
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              {isEditing && (
                <div
                  className="font-mono-tech grid gap-2 border px-4 py-3 text-[11px] sm:grid-cols-3"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-primary)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <div>CREATED: {formatDateTimeShort(task.created_at)}</div>
                  <div>UPDATED: {formatDateTimeShort(task.updated_at)}</div>
                  <div>COMPLETED: {formatDateTimeShort(task.completed_at)}</div>
                </div>
              )}

              <div
                className="flex flex-wrap items-center justify-between gap-3 border-t pt-5"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                {isEditing && onDeleteRequest ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onDeleteRequest(task);
                    }}
                    className="inline-flex items-center gap-2 border border-[#FF796C]/45 px-3.5 py-2 text-xs font-semibold text-[#FF796C] transition hover:bg-[#FF796C]/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Task
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="border px-4 py-2.5 text-sm font-medium transition hover:opacity-80"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-[#C5FF4A] px-5 py-2.5 text-sm font-bold text-[#101014] transition hover:brightness-105 disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    {saving ? 'Persisting...' : isEditing ? 'Save Changes' : 'Create Task'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
