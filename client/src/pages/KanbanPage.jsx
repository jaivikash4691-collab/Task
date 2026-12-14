import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Edit3,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { SlidingNumber } from '../components/motion-primitives/SlidingNumber';
import {
  PRIORITY_META,
  STATUSES,
  formatDateShort,
  isTaskOverdue,
} from '../components/tasks/TaskConstants';

const COLUMNS = [
  { id: 'To Do', label: 'TO DO', code: '01', accent: '#9999A8' },
  { id: 'In Progress', label: 'IN PROGRESS', code: '02', accent: '#A78BFA' },
  { id: 'Completed', label: 'COMPLETED', code: '03', accent: '#C5FF4A' },
];

export default function KanbanPage() {
  const toast = useToast();
  const { refreshNonce, bumpRefresh, openCreateTask, openEditTask, requestDeleteTask } =
    useOutletContext();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const loadTasks = useCallback(async () => {
    try {
      const { data } = await api.get('/tasks', { params: { sort_by: 'position', sort_dir: 'asc' } });
      setTasks(data.tasks || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load Kanban board.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, refreshNonce]);

  const moveTaskToStatus = async (taskId, targetStatus) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    const prevTasks = tasks;
    // Optimistic transition with Motion layoutId animation
    setTasks((curr) =>
      curr.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: targetStatus,
              completed_at: targetStatus === 'Completed' ? new Date().toISOString() : null,
            }
          : t
      )
    );

    try {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status: targetStatus });
      setTasks((curr) => curr.map((t) => (t.id === taskId ? data.task : t)));
      toast.success(
        targetStatus === 'Completed'
          ? `"${task.title}" completed!`
          : `Moved "${task.title}" → ${targetStatus}`
      );
      bumpRefresh();
    } catch (err) {
      setTasks(prevTasks);
      toast.error(getErrorMessage(err, 'Could not move task.'));
    }
  };

  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', String(taskId));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colId) {
      setDragOverColumn(colId);
    }
  };

  const handleDrop = (e, colId) => {
    e.preventDefault();
    const rawId = e.dataTransfer.getData('text/plain');
    const id = Number(rawId || draggedTaskId);
    setDraggedTaskId(null);
    setDragOverColumn(null);
    if (id) {
      moveTaskToStatus(id, colId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div>
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#A78BFA]">
            03 // SPATIAL KANBAN BOARD
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Workflow Lanes
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Drag cards between lanes or use quick directional arrows on mobile to persist status transitions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateTask()}
          className="inline-flex items-center gap-2 bg-[#C5FF4A] px-4 py-2.5 text-xs font-bold text-[#101014] transition hover:brightness-105 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          New Card
        </button>
      </div>

      {/* 3-Column Responsive Kanban Matrix */}
      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const isOver = dragOverColumn === col.id;
          const colIndex = STATUSES.indexOf(col.id);

          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => handleDrop(e, col.id)}
              className="flex min-h-[420px] flex-col border transition-colors duration-200"
              style={{
                borderColor: isOver ? col.accent : 'var(--border-strong)',
                backgroundColor: isOver ? 'rgba(197, 255, 74, 0.04)' : 'var(--bg-secondary)',
              }}
            >
              {/* Column Header */}
              <div
                className="flex items-center justify-between border-b px-4 py-3.5"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5" style={{ backgroundColor: col.accent }} />
                  <span className="font-mono-tech text-xs font-bold tracking-[0.18em]">
                    {col.label}
                  </span>
                  <span
                    className="font-mono-tech border px-2 py-0.5 text-[11px]"
                    style={{ borderColor: 'var(--border-hairline)', color: col.accent }}
                  >
                    <SlidingNumber value={colTasks.length} />
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openCreateTask({ status: col.id })}
                  className="border p-1.5 opacity-70 transition hover:border-[#C5FF4A] hover:opacity-100"
                  style={{ borderColor: 'var(--border-hairline)' }}
                  aria-label={`Add task to ${col.id}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Cards Container */}
              <div className="flex-1 space-y-3 p-3.5">
                {loading ? (
                  <div className="h-28 animate-pulse border" style={{ borderColor: 'var(--border-hairline)' }} />
                ) : colTasks.length === 0 ? (
                  <div
                    className="flex h-44 flex-col items-center justify-center border border-dashed p-4 text-center"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
                  >
                    <span className="font-mono-tech text-[11px] uppercase">DROP CARD HERE</span>
                    <button
                      type="button"
                      onClick={() => openCreateTask({ status: col.id })}
                      className="mt-3 text-xs font-semibold underline underline-offset-4"
                      style={{ color: col.accent }}
                    >
                      + Initialize in {col.id}
                    </button>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {colTasks.map((task) => {
                      const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
                      const overdue = isTaskOverdue(task);
                      const isDone = task.status === 'Completed';

                      return (
                        <motion.article
                          key={task.id}
                          layout
                          layoutId={`kanban-card-${task.id}`}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          whileHover={{ y: -2 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverColumn(null);
                          }}
                          className={`group relative cursor-grab border p-4 active:cursor-grabbing ${
                            draggedTaskId === task.id ? 'opacity-45' : ''
                          }`}
                          style={{
                            borderColor: isDone
                              ? 'rgba(197, 255, 74, 0.35)'
                              : overdue
                                ? 'rgba(255, 121, 108, 0.5)'
                                : 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-primary)',
                          }}
                        >
                          {/* Priority Top Bar */}
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <GripVertical className="h-3.5 w-3.5 opacity-35 group-hover:opacity-80" />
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
                            </div>

                            <div className="flex items-center gap-1">
                              {isDone && (
                                <motion.span
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="flex h-5 w-5 items-center justify-center bg-[#C5FF4A] text-[#101014]"
                                >
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </motion.span>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditTask(task)}
                                className="p-1 opacity-55 transition hover:text-[#C5FF4A] hover:opacity-100"
                                aria-label={`Edit ${task.title}`}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDeleteTask(task)}
                                className="p-1 text-[#FF796C] opacity-55 transition hover:opacity-100"
                                aria-label={`Delete ${task.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => openEditTask(task)}
                            className="block w-full text-left"
                          >
                            <h3
                              className={`font-display text-sm leading-snug font-semibold ${
                                isDone ? 'line-through opacity-65' : ''
                              }`}
                            >
                              {task.title}
                            </h3>
                          </button>

                          {task.description && (
                            <p
                              className="mt-1.5 line-clamp-2 text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {task.description}
                            </p>
                          )}

                          <div
                            className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              {task.category_name && (
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className="h-2 w-2"
                                    style={{ backgroundColor: task.category_color || '#C5FF4A' }}
                                  />
                                  <span className="max-w-[100px] truncate">{task.category_name}</span>
                                </span>
                              )}
                              <span
                                className="font-mono-tech inline-flex items-center gap-1"
                                style={{ color: overdue ? '#FF796C' : 'var(--text-muted)' }}
                              >
                                {overdue ? (
                                  <AlertCircle className="h-3 w-3" />
                                ) : (
                                  <Calendar className="h-3 w-3" />
                                )}
                                {formatDateShort(task.due_date)}
                              </span>
                            </div>

                            {/* Accessible / Touch Lane Switch Controls */}
                            <div className="flex items-center gap-1">
                              {colIndex > 0 && (
                                <button
                                  type="button"
                                  onClick={() => moveTaskToStatus(task.id, STATUSES[colIndex - 1])}
                                  className="border p-1 transition hover:border-[#A78BFA]"
                                  style={{ borderColor: 'var(--border-hairline)' }}
                                  title={`Move to ${STATUSES[colIndex - 1]}`}
                                  aria-label={`Move ${task.title} to ${STATUSES[colIndex - 1]}`}
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                              )}
                              {colIndex < STATUSES.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => moveTaskToStatus(task.id, STATUSES[colIndex + 1])}
                                  className="border p-1 transition hover:border-[#C5FF4A]"
                                  style={{ borderColor: 'var(--border-hairline)' }}
                                  title={`Move to ${STATUSES[colIndex + 1]}`}
                                  aria-label={`Move ${task.title} to ${STATUSES[colIndex + 1]}`}
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
