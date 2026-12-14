import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AnimatedBackground } from '../components/motion-primitives/AnimatedBackground';
import {
  PRIORITY_META,
  isTaskOverdue,
  toDateInputValue,
} from '../components/tasks/TaskConstants';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonthGridDays(anchorDate) {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const startDate = new Date(year, month, 1 - startOffset);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      date: d,
      ymd: formatYmd(d),
      inCurrentMonth: d.getMonth() === month,
    });
  }
  return cells;
}

function getWeekDays(anchorDate) {
  const day = anchorDate.getDay();
  const start = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - day);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return {
      date: d,
      ymd: formatYmd(d),
      inCurrentMonth: true,
    };
  });
}

export default function CalendarPage() {
  const toast = useToast();
  const { refreshNonce, bumpRefresh, openCreateTask, openEditTask, requestDeleteTask } =
    useOutletContext();

  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week'
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [selectedYmd, setSelectedYmd] = useState(() => formatYmd(new Date()));
  const [direction, setDirection] = useState(1);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async () => {
    try {
      const { data } = await api.get('/tasks', { params: { sort_by: 'due_date', sort_dir: 'asc' } });
      setTasks(data.tasks || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load calendar tasks.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, refreshNonce]);

  const tasksByDate = useMemo(() => {
    const map = new Map();
    for (const task of tasks) {
      const ymd = toDateInputValue(task.due_date);
      if (!ymd) continue;
      if (!map.has(ymd)) map.set(ymd, []);
      map.get(ymd).push(task);
    }
    return map;
  }, [tasks]);

  const todayYmd = formatYmd(new Date());
  const gridCells = useMemo(
    () => (viewMode === 'month' ? getMonthGridDays(anchorDate) : getWeekDays(anchorDate)),
    [viewMode, anchorDate]
  );

  const selectedTasks = tasksByDate.get(selectedYmd) || [];

  const stepPeriod = (delta) => {
    setDirection(delta);
    setAnchorDate((prev) => {
      if (viewMode === 'month') {
        return new Date(prev.getFullYear(), prev.getMonth() + delta, 1);
      }
      return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + delta * 7);
    });
  };

  const jumpToToday = () => {
    const now = new Date();
    setDirection(0);
    setAnchorDate(now);
    setSelectedYmd(formatYmd(now));
  };

  const handleToggleComplete = async (task) => {
    try {
      const nextStatus = task.status === 'Completed' ? 'To Do' : 'Completed';
      await api.patch(`/tasks/${task.id}/status`, { status: nextStatus });
      toast.success(nextStatus === 'Completed' ? 'Task completed!' : 'Task reopened.');
      bumpRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const headerTitle =
    viewMode === 'month'
      ? anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `Week of ${gridCells[0].date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })} – ${gridCells[6].date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`;

  const periodKey = `${viewMode}-${anchorDate.getFullYear()}-${anchorDate.getMonth()}-${
    viewMode === 'week' ? anchorDate.getDate() : 0
  }`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div>
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#C5FF4A]">
            04 // TEMPORAL MATRIX
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Schedule Calendar
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Month / Week Toggle */}
          <div
            className="flex border p-1"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-secondary)' }}
          >
            <AnimatedBackground
              defaultValue={viewMode}
              onValueChange={(val) => val && setViewMode(val)}
              className="border border-[#C5FF4A]/45 bg-[#C5FF4A]/15"
              transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
            >
              <button
                type="button"
                data-id="month"
                className="font-mono-tech px-3.5 py-1.5 text-xs font-semibold uppercase"
              >
                Monthly
              </button>
              <button
                type="button"
                data-id="week"
                className="font-mono-tech px-3.5 py-1.5 text-xs font-semibold uppercase"
              >
                Weekly
              </button>
            </AnimatedBackground>
          </div>

          <button
            type="button"
            onClick={() => openCreateTask({ dueDate: selectedYmd })}
            className="inline-flex items-center gap-2 bg-[#C5FF4A] px-4 py-2.5 text-xs font-bold text-[#101014] transition hover:brightness-105 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            Add on {selectedYmd}
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Calendar Surface */}
        <div
          className="border p-4 sm:p-5 xl:col-span-8"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          {/* Calendar Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold sm:text-2xl">{headerTitle}</h2>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={jumpToToday}
                className="font-mono-tech border px-3 py-1.5 text-xs uppercase transition hover:border-[#C5FF4A]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => stepPeriod(-1)}
                className="border p-2 transition hover:border-[#C5FF4A]"
                style={{ borderColor: 'var(--border-strong)' }}
                aria-label="Previous period"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => stepPeriod(1)}
                className="border p-2 transition hover:border-[#C5FF4A]"
                style={{ borderColor: 'var(--border-strong)' }}
                aria-label="Next period"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 border-b pb-2 text-center" style={{ borderColor: 'var(--border-hairline)' }}>
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="font-mono-tech text-[10px] font-semibold tracking-widest uppercase sm:text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Animated Grid Transition */}
          <div className="overflow-hidden pt-2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={periodKey}
                initial={{ opacity: 0, x: direction * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -direction * 24 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-7 gap-1 sm:gap-1.5"
              >
                {gridCells.map((cell) => {
                  const dayTasks = tasksByDate.get(cell.ymd) || [];
                  const isSelected = cell.ymd === selectedYmd;
                  const isToday = cell.ymd === todayYmd;

                  return (
                    <button
                      key={cell.ymd}
                      type="button"
                      onClick={() => setSelectedYmd(cell.ymd)}
                      className={`group flex flex-col items-start justify-between border p-1.5 text-left transition sm:p-2 ${
                        viewMode === 'week' ? 'min-h-[150px]' : 'min-h-[68px] sm:min-h-[96px]'
                      }`}
                      style={{
                        borderColor: isSelected
                          ? '#C5FF4A'
                          : isToday
                            ? 'rgba(167,139,250,0.6)'
                            : 'var(--border-hairline)',
                        backgroundColor: isSelected
                          ? 'rgba(197, 255, 74, 0.08)'
                          : cell.inCurrentMonth
                            ? 'var(--bg-primary)'
                            : 'transparent',
                        opacity: cell.inCurrentMonth ? 1 : 0.42,
                      }}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`font-mono-tech text-xs font-semibold ${
                            isToday ? 'text-[#A78BFA]' : ''
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>
                        {dayTasks.length > 0 && (
                          <span
                            className="font-mono-tech text-[10px]"
                            style={{ color: isSelected ? '#C5FF4A' : 'var(--text-muted)' }}
                          >
                            {dayTasks.length}
                          </span>
                        )}
                      </div>

                      {/* Desktop Task Pills / Mobile Color Dots */}
                      <div className="mt-1.5 w-full space-y-1">
                        <div className="flex flex-wrap gap-1 sm:hidden">
                          {dayTasks.slice(0, 4).map((t) => (
                            <span
                              key={t.id}
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: PRIORITY_META[t.priority]?.color || '#C5FF4A' }}
                            />
                          ))}
                        </div>

                        <div className="hidden space-y-1 sm:block">
                          {dayTasks.slice(0, viewMode === 'week' ? 5 : 2).map((t) => {
                            const pColor = PRIORITY_META[t.priority]?.color || '#C5FF4A';
                            return (
                              <div
                                key={t.id}
                                className={`truncate border-l-2 px-1.5 py-0.5 text-[10px] font-medium ${
                                  t.status === 'Completed' ? 'line-through opacity-55' : ''
                                }`}
                                style={{
                                  borderColor: pColor,
                                  backgroundColor: 'var(--bg-secondary)',
                                }}
                              >
                                {t.title}
                              </div>
                            );
                          })}
                          {dayTasks.length > (viewMode === 'week' ? 5 : 2) && (
                            <div className="font-mono-tech text-[9px]" style={{ color: 'var(--text-muted)' }}>
                              +{dayTasks.length - (viewMode === 'week' ? 5 : 2)} more
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Selected Date Agenda Panel */}
        <div
          className="flex flex-col justify-between border p-5 xl:col-span-4"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div>
            <div
              className="mb-4 flex items-center justify-between border-b pb-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#A78BFA]">
                  SELECTED DATE
                </p>
                <h3 className="font-display mt-1 text-xl font-bold">
                  {new Date(`${selectedYmd}T12:00:00`).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h3>
              </div>
              <CalendarIcon className="h-5 w-5 text-[#C5FF4A]" />
            </div>

            {loading ? (
              <div className="py-10 text-center font-mono-tech text-xs opacity-60">LOADING...</div>
            ) : selectedTasks.length === 0 ? (
              <div
                className="border border-dashed px-4 py-10 text-center"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <p className="text-sm font-medium">No deadlines on this date</p>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Schedule a directive directly onto {selectedYmd}.
                </p>
                <button
                  type="button"
                  onClick={() => openCreateTask({ dueDate: selectedYmd })}
                  className="mt-4 inline-flex items-center gap-1.5 bg-[#C5FF4A] px-4 py-2 text-xs font-bold text-[#101014]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Task for {selectedYmd}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedTasks.map((task) => {
                  const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
                  const overdue = isTaskOverdue(task);
                  const isDone = task.status === 'Completed';

                  return (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border p-3.5"
                      style={{
                        borderColor: overdue ? 'rgba(255,121,108,0.45)' : 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-primary)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleToggleComplete(task)}
                            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border"
                            style={{
                              borderColor: isDone ? '#C5FF4A' : 'var(--border-strong)',
                              backgroundColor: isDone ? '#C5FF4A' : 'transparent',
                              color: '#101014',
                            }}
                            aria-label={`Toggle ${task.title}`}
                          >
                            {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-semibold ${
                                isDone ? 'line-through opacity-55' : ''
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <span
                                className="font-mono-tech border px-1.5 py-0.5 text-[9px] uppercase"
                                style={{
                                  borderColor: pMeta.border,
                                  color: pMeta.color,
                                }}
                              >
                                {task.priority}
                              </span>
                              <span className="font-mono-tech text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                {task.status}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTask(task)}
                            className="p-1 opacity-65 hover:text-[#C5FF4A] hover:opacity-100"
                            aria-label={`Edit ${task.title}`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteTask(task)}
                            className="p-1 text-[#FF796C] opacity-65 hover:opacity-100"
                            aria-label={`Delete ${task.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          <div
            className="mt-6 border-t pt-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <p className="font-mono-tech mb-2 text-[10px] tracking-[0.18em] uppercase" style={{ color: 'var(--text-muted)' }}>
              PRIORITY LEGEND
            </p>
            <div className="flex flex-wrap gap-3 text-[11px]">
              {Object.entries(PRIORITY_META).map(([name, meta]) => (
                <span key={name} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5" style={{ backgroundColor: meta.color }} />
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
