import { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  Check,
  Edit3,
  FilterX,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AnimatedBackground } from '../components/motion-primitives/AnimatedBackground';
import { SlidingNumber } from '../components/motion-primitives/SlidingNumber';
import {
  PRIORITIES,
  PRIORITY_META,
  STATUSES,
  STATUS_META,
  formatDateShort,
  isTaskOverdue,
} from '../components/tasks/TaskConstants';

export default function TasksPage() {
  const toast = useToast();
  const {
    categories,
    refreshNonce,
    bumpRefresh,
    openCreateTask,
    openEditTask,
    requestDeleteTask,
    openCategoryModal,
  } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || 'all');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category_id') || 'all');
  const [dueFilter, setDueFilter] = useState(searchParams.get('due_filter') || 'all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const urlStatus = searchParams.get('status');
    const urlDue = searchParams.get('due_filter');
    if (urlStatus) setStatusFilter(urlStatus);
    if (urlDue) setDueFilter(urlDue);
  }, [searchParams]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        sort_by: sortBy,
        sort_dir: sortDir,
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      if (categoryFilter !== 'all') params.category_id = categoryFilter;
      if (dueFilter !== 'all') params.due_filter = dueFilter;

      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, categoryFilter, dueFilter, sortBy, sortDir, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks();
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchTasks, refreshNonce]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    categoryFilter !== 'all' ||
    dueFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setDueFilter('all');
    setSearchParams({});
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'To Do' : 'Completed';
    try {
      const { data } = await api.patch(`/tasks/${task.id}/status`, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)));
      toast.success(nextStatus === 'Completed' ? 'Completed!' : 'Moved back to To Do.');
      bumpRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleStatusChange = async (task, nextStatus) => {
    try {
      const { data } = await api.patch(`/tasks/${task.id}/status`, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)));
      toast.success(`Status updated to ${nextStatus}.`);
      bumpRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--border-hairline)' }}>
        <div>
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#C5FF4A]">
            02 // DIRECTIVE INDEX
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Task Explorer{' '}
            <span className="font-mono-tech ml-2 text-lg font-normal" style={{ color: 'var(--text-muted)' }}>
              [<SlidingNumber value={tasks.length} />]
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCategoryModal}
            className="inline-flex items-center gap-2 border px-3.5 py-2.5 text-xs font-semibold transition hover:border-[#A78BFA]"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-secondary)' }}
          >
            <Tag className="h-3.5 w-3.5 text-[#A78BFA]" />
            Categories
          </button>
          <button
            type="button"
            onClick={() => openCreateTask()}
            className="inline-flex items-center gap-2 bg-[#C5FF4A] px-4 py-2.5 text-xs font-bold text-[#101014] transition hover:brightness-105 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            Create Task
          </button>
        </div>
      </div>

      {/* Search & Multi-Axis Filters */}
      <div
        className="space-y-4 border p-4 sm:p-5"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-secondary)',
        }}
      >
        <div className="grid gap-3 lg:grid-cols-12">
          {/* Search Input */}
          <div className="relative lg:col-span-5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or description..."
              aria-label="Search tasks"
              className="w-full border py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-[#C5FF4A]"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>

          {/* Priority Filter */}
          <div className="lg:col-span-2">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
              className="w-full border px-3 py-2.5 text-xs font-medium outline-none focus:border-[#C5FF4A]"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full border px-3 py-2.5 text-xs font-medium outline-none focus:border-[#C5FF4A]"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">All Categories</option>
              <option value="uncategorized">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Due Filter */}
          <div className="lg:col-span-3">
            <select
              value={dueFilter}
              onChange={(e) => setDueFilter(e.target.value)}
              aria-label="Filter by deadline"
              className="w-full border px-3 py-2.5 text-xs font-medium outline-none focus:border-[#C5FF4A]"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">Any Deadline</option>
              <option value="overdue">Overdue Only</option>
              <option value="today">Due Today</option>
              <option value="upcoming">Upcoming</option>
              <option value="none">No Deadline</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
          {/* Status Pills */}
          <div
            className="flex flex-wrap border p-1"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
          >
            <AnimatedBackground
              defaultValue={statusFilter}
              onValueChange={(val) => val && setStatusFilter(val)}
              className="border border-[#C5FF4A]/45 bg-[#C5FF4A]/15"
              transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
            >
              {['all', ...STATUSES].map((s) => (
                <button
                  key={s}
                  type="button"
                  data-id={s}
                  className="font-mono-tech px-3 py-1.5 text-[11px] font-medium uppercase"
                  style={{ color: statusFilter === s ? 'var(--text-primary)' : 'var(--text-muted)' }}
                >
                  {s === 'all' ? 'All' : s}
                </button>
              ))}
            </AnimatedBackground>
          </div>

          {/* Sort + Clear */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort tasks by"
              className="border px-3 py-2 text-xs outline-none focus:border-[#C5FF4A]"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="created_at">Sort: Creation Date</option>
              <option value="due_date">Sort: Deadline</option>
              <option value="priority">Sort: Priority</option>
            </select>

            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="font-mono-tech inline-flex items-center gap-1.5 border px-3 py-2 text-xs uppercase transition hover:border-[#C5FF4A]"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-primary)' }}
              aria-label="Toggle sort direction"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortDir}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-mono-tech inline-flex items-center gap-1.5 border border-[#FF796C]/45 px-3 py-2 text-xs text-[#FF796C] transition hover:bg-[#FF796C]/15"
              >
                <FilterX className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Task Results List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse border"
              style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-secondary)' }}
            />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="border border-dashed px-6 py-16 text-center"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-secondary)' }}
        >
          <p className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#A78BFA]">
            EMPTY PROJECTION
          </p>
          <h3 className="font-display mt-2 text-2xl font-bold">
            {hasActiveFilters ? 'No tasks match active filters' : 'Your workspace queue is clear'}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: 'var(--text-muted)' }}>
            {hasActiveFilters
              ? 'Reset filters or adjust your search query to inspect other tasks.'
              : 'Initialize your first task to start tracking deadlines, Kanban velocity, and telemetry.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="border px-4 py-2 text-sm font-medium"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => openCreateTask()}
              className="bg-[#C5FF4A] px-5 py-2 text-sm font-bold text-[#101014]"
            >
              + New Task
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence mode="popLayout">
            {tasks.map((task) => {
              const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
              const sMeta = STATUS_META[task.status] || STATUS_META['To Do'];
              const overdue = isTaskOverdue(task);
              const isDone = task.status === 'Completed';

              return (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -24, scale: 0.97 }}
                  transition={{ duration: 0.22 }}
                  className="group flex flex-col justify-between gap-4 border p-4 transition hover:border-[#C5FF4A]/45 sm:flex-row sm:items-center"
                  style={{
                    borderColor: overdue ? 'rgba(255,121,108,0.45)' : 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-secondary)',
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onClick={() => handleToggleComplete(task)}
                      aria-label={`Toggle completion for ${task.title}`}
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border transition"
                      style={{
                        borderColor: isDone ? '#C5FF4A' : 'var(--border-strong)',
                        backgroundColor: isDone ? '#C5FF4A' : 'transparent',
                        color: '#101014',
                      }}
                    >
                      {isDone && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </motion.span>
                      )}
                    </motion.button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => openEditTask(task)}
                        className="block w-full text-left"
                      >
                        <h3
                          className={`font-display text-base font-semibold transition group-hover:text-[#C5FF4A] ${
                            isDone ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {task.title}
                        </h3>
                      </button>
                      {task.description && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                          {task.description}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-[11px]">
                        <span
                          className="font-mono-tech border px-2 py-0.5 text-[10px] uppercase"
                          style={{
                            borderColor: pMeta.border,
                            backgroundColor: pMeta.bg,
                            color: pMeta.color,
                          }}
                        >
                          {task.priority}
                        </span>

                        {task.category_name && (
                          <span
                            className="inline-flex items-center gap-1.5 border px-2 py-0.5"
                            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
                          >
                            <span
                              className="h-2 w-2"
                              style={{ backgroundColor: task.category_color || '#C5FF4A' }}
                            />
                            {task.category_name}
                          </span>
                        )}

                        <span
                          className="font-mono-tech inline-flex items-center gap-1"
                          style={{ color: overdue ? '#FF796C' : 'var(--text-muted)' }}
                        >
                          {overdue ? <AlertCircle className="h-3.5 w-3.5" /> : <Calendar className="h-3.5 w-3.5" />}
                          {formatDateShort(task.due_date)}
                          {overdue && ' (OVERDUE)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex shrink-0 items-center justify-end gap-2">
                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task, e.target.value)}
                      aria-label={`Change status for ${task.title}`}
                      className="font-mono-tech border px-2.5 py-1.5 text-[11px] outline-none focus:border-[#C5FF4A]"
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: 'var(--border-strong)',
                        color: sMeta.color,
                      }}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openEditTask(task)}
                      className="border p-2 opacity-75 transition hover:border-[#C5FF4A] hover:opacity-100"
                      style={{ borderColor: 'var(--border-hairline)' }}
                      aria-label={`Edit ${task.title}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => requestDeleteTask(task)}
                      className="border p-2 text-[#FF796C] opacity-75 transition hover:border-[#FF796C] hover:bg-[#FF796C]/10 hover:opacity-100"
                      style={{ borderColor: 'var(--border-hairline)' }}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
