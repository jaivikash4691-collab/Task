import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Check,
  Clock,
  Flame,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../api/client';
import { AnimeProgressRing } from '../components/ui/AnimeProgressRing';
import SpotlightCard from '../components/reactbits/SpotlightCard';
import { BorderTrail } from '../components/motion-primitives/BorderTrail';
import { SlidingNumber } from '../components/motion-primitives/SlidingNumber';
import { TextEffect } from '../components/motion-primitives/TextEffect';
import {
  PRIORITIES,
  PRIORITY_META,
  formatDateShort,
  formatRelativeTime,
  isTaskOverdue,
} from '../components/tasks/TaskConstants';

function getGreetingPrefix(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="border px-3 py-2 text-xs shadow-xl backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border-strong)',
        color: 'var(--text-primary)',
      }}
    >
      <p className="font-mono-tech mb-1 text-[11px] font-semibold">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="flex items-center gap-2">
          <span className="h-2 w-2" style={{ backgroundColor: entry.color }} />
          <span style={{ color: 'var(--text-muted)' }}>{entry.name}:</span>
          <span className="font-mono-tech font-bold">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const toast = useToast();
  const { categories, refreshNonce, bumpRefresh, openEditTask } = useOutletContext();

  const [now, setNow] = useState(() => new Date());
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    in_progress: 0,
    pending: 0,
    overdue: 0,
    due_today: 0,
    completion_rate: 0,
  });
  const [analytics, setAnalytics] = useState({
    weekly: [],
    priority_distribution: [],
    status_distribution: [],
    category_distribution: [],
    upcoming_tasks: [],
  });
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Quick inline task bar
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('Medium');
  const [creatingQuick, setCreatingQuick] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      const [statsRes, analyticsRes, activityRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/analytics'),
        api.get('/dashboard/recent-activity'),
      ]);
      setStats(statsRes.data.stats);
      setAnalytics(analyticsRes.data.analytics);
      setActivities(activityRes.data.activities || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load dashboard telemetry.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard, refreshNonce]);

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setCreatingQuick(true);
    try {
      await api.post('/tasks', {
        title: quickTitle.trim(),
        priority: quickPriority,
        status: 'To Do',
        category_id: categories?.[0]?.id || null,
      });
      setQuickTitle('');
      toast.success('Directive queued.');
      bumpRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreatingQuick(false);
    }
  };

  const handleQuickComplete = async (task) => {
    try {
      const nextStatus = task.status === 'Completed' ? 'To Do' : 'Completed';
      await api.patch(`/tasks/${task.id}/status`, { status: nextStatus });
      toast.success(nextStatus === 'Completed' ? 'Task completed!' : 'Task reopened.');
      bumpRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const firstName = (user?.full_name || 'Architect').split(' ')[0];
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  let briefing = 'System calibrated. Queue your next high-leverage deliverable.';
  if (stats.overdue > 0) {
    briefing = `${stats.overdue} overdue directive${stats.overdue > 1 ? 's' : ''} ${
      stats.overdue === 1 ? 'requires' : 'require'
    } triage. Prioritize urgent lanes first.`;
  } else if (stats.in_progress > 0) {
    briefing = `${stats.in_progress} active stream${stats.in_progress > 1 ? 's' : ''} in flight at ${stats.completion_rate}% overall completion.`;
  } else if (stats.total > 0 && stats.completion_rate === 100) {
    briefing = 'Zero backlog remaining. All directives executed cleanly.';
  }

  const priorityColors = {
    Low: '#9999A8',
    Medium: '#A78BFA',
    High: '#C5FF4A',
    Urgent: '#FF796C',
  };

  const statusColors = {
    'To Do': '#9999A8',
    'In Progress': '#A78BFA',
    Completed: '#C5FF4A',
  };

  const actionColors = {
    created: '#A78BFA',
    updated: theme === 'dark' ? '#F5F1E8' : '#101014',
    completed: '#C5FF4A',
    reopened: '#FBBF24',
    status_changed: '#38BDF8',
    deleted: '#FF796C',
  };

  return (
    <div className="space-y-8">
      {/* A. PERSONAL GREETING + ANIMATED CLOCK + QUICK CAPTURE */}
      <section
        className="relative overflow-hidden border p-6 sm:p-8"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-secondary)',
        }}
      >
        <BorderTrail size={100} className="bg-gradient-to-r from-[#C5FF4A] to-[#A78BFA]" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#C5FF4A]">
                COMMAND BRIEFING
              </span>
              <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                // {formattedDate}
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
              {getGreetingPrefix(hours)},{' '}
              <span className="font-editorial italic font-normal text-[#A78BFA]">{firstName}</span>.
            </h1>

            <TextEffect
              key={briefing}
              per="word"
              preset="fade"
              className="max-w-2xl text-sm sm:text-base"
              style={{ color: 'var(--text-muted)' }}
            >
              {briefing}
            </TextEffect>
          </div>

          {/* Animated SlidingNumber Digital Clock */}
          <div
            className="inline-flex shrink-0 flex-col items-start border px-5 py-3.5 lg:items-end"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-primary)',
            }}
          >
            <span className="font-mono-tech text-[10px] tracking-[0.22em] uppercase" style={{ color: 'var(--text-muted)' }}>
              LOCAL TELEMETRY CLOCK
            </span>
            <div className="font-mono-tech mt-1 flex items-center gap-1 text-2xl font-semibold tracking-wider text-[#C5FF4A] sm:text-3xl">
              <SlidingNumber value={hours} padStart />
              <span className="opacity-50">:</span>
              <SlidingNumber value={minutes} padStart />
              <span className="opacity-50">:</span>
              <SlidingNumber value={seconds} padStart />
            </div>
          </div>
        </div>

        {/* Inline Quick Task Bar */}
        <form
          onSubmit={handleQuickCreate}
          className="relative z-10 mt-6 flex flex-col gap-2.5 border-t pt-5 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="relative flex-1">
            <Sparkles className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C5FF4A]" />
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Quick capture: type a directive and press Enter to persist..."
              className="w-full border py-3 pr-4 pl-10 text-sm outline-none transition focus:border-[#C5FF4A]"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value)}
              className="border px-3 py-3 text-xs font-semibold outline-none focus:border-[#C5FF4A]"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
              aria-label="Quick task priority"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} Priority
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creatingQuick || !quickTitle.trim()}
              className="inline-flex shrink-0 items-center gap-2 bg-[#C5FF4A] px-5 py-3 text-xs font-bold text-[#101014] transition hover:brightness-105 disabled:opacity-45 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              {creatingQuick ? 'Saving...' : 'Quick Add'}
            </button>
          </div>
        </form>
      </section>

      {/* B. NON-GENERIC ASYMMETRIC TASK OVERVIEW COMPOSITION */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Left Anchor: Velocity Ring + Total Footprint */}
        <div className="lg:col-span-5">
          <SpotlightCard
            theme={theme}
            spotlightColor="#C5FF4A"
            intensity={0.14}
            className="flex h-full flex-col justify-between rounded-none! border! p-6!"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono-tech text-[11px] tracking-[0.2em] uppercase text-[#C5FF4A]">
                  01 // WORKSPACE RATIO
                </p>
                <h2 className="font-display mt-1 text-xl font-bold">Execution Velocity</h2>
              </div>
              <Link
                to="/app/tasks"
                className="font-mono-tech inline-flex items-center gap-1 text-[11px] uppercase opacity-75 transition hover:text-[#C5FF4A] hover:opacity-100"
              >
                All Tasks <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="my-6 flex flex-wrap items-center justify-between gap-6">
              <AnimeProgressRing
                percentage={stats.completion_rate}
                size={140}
                strokeWidth={9}
                color="#C5FF4A"
                label="COMPLETE"
              />
              <div className="space-y-3 text-right sm:text-left">
                <div>
                  <span className="font-mono-tech text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                    TOTAL DIRECTIVES
                  </span>
                  <div className="font-display text-4xl font-bold sm:text-5xl">
                    <SlidingNumber value={stats.total} />
                  </div>
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  <strong className="text-[#C5FF4A]">{stats.completed}</strong> resolved ·{' '}
                  <strong className="text-[#A78BFA]">{stats.in_progress}</strong> in motion
                </p>
              </div>
            </div>

            {/* Proportional multi-segment progress bar */}
            <div className="space-y-2">
              <div
                className="flex h-2.5 w-full overflow-hidden"
                style={{ backgroundColor: 'var(--border-hairline)' }}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: stats.total ? `${(stats.completed / stats.total) * 100}%` : '0%',
                  }}
                  transition={{ duration: 0.7 }}
                  className="bg-[#C5FF4A]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: stats.total ? `${(stats.in_progress / stats.total) * 100}%` : '0%',
                  }}
                  transition={{ duration: 0.7, delay: 0.1 }}
                  className="bg-[#A78BFA]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: stats.total ? `${(stats.pending / stats.total) * 100}%` : '0%',
                  }}
                  transition={{ duration: 0.7, delay: 0.2 }}
                  className="bg-[#9999A8]/60"
                />
              </div>
              <div className="font-mono-tech flex justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
                <span>DONE ({stats.completed})</span>
                <span>ACTIVE ({stats.in_progress})</span>
                <span>PENDING ({stats.pending})</span>
              </div>
            </div>
          </SpotlightCard>
        </div>

        {/* Right Stepped Telemetry Matrix (Completed, In Progress, Pending, Overdue) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {[
            {
              title: 'Completed Tasks',
              code: 'RESOLVED',
              value: stats.completed,
              accent: '#C5FF4A',
              sub: 'Closed out deliverables',
              link: '/app/tasks?status=Completed',
            },
            {
              title: 'In Progress',
              code: 'IN FLIGHT',
              value: stats.in_progress,
              accent: '#A78BFA',
              sub: 'Active Kanban focus lane',
              link: '/app/tasks?status=In%20Progress',
            },
            {
              title: 'Pending Queue',
              code: 'TO DO',
              value: stats.pending,
              accent: theme === 'dark' ? '#F5F1E8' : '#101014',
              sub: 'Scheduled for execution',
              link: '/app/tasks?status=To%20Do',
            },
            {
              title: 'Overdue Alerts',
              code: 'ATTENTION',
              value: stats.overdue,
              accent: '#FF796C',
              sub: 'Past deadline & unfinished',
              link: '/app/tasks?due_filter=overdue',
            },
          ].map((item, index) => {
            const pct = stats.total > 0 ? Math.round((item.value / stats.total) * 100) : 0;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
              >
                <Link to={item.link} className="block h-full">
                  <SpotlightCard
                    theme={theme}
                    spotlightColor={item.accent}
                    intensity={0.13}
                    className="group flex h-full flex-col justify-between rounded-none! border! p-5! transition hover:border-white/30"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor:
                        item.code === 'ATTENTION' && item.value > 0
                          ? 'rgba(255, 121, 108, 0.5)'
                          : 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="font-mono-tech text-[10px] tracking-[0.2em]"
                        style={{ color: item.accent }}
                      >
                        {item.code}
                      </span>
                      <ArrowUpRight className="h-4 w-4 opacity-40 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                    </div>

                    <div className="my-4 flex items-baseline justify-between">
                      <span className="font-display text-4xl font-bold">
                        <SlidingNumber value={item.value} />
                      </span>
                      <span className="font-mono-tech text-xs" style={{ color: 'var(--text-muted)' }}>
                        {pct}% of total
                      </span>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="font-display text-sm font-semibold">{item.title}</h3>
                      </div>
                      <div className="h-1 w-full" style={{ backgroundColor: 'var(--border-hairline)' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(item.value > 0 ? 6 : 0, pct)}%` }}
                          transition={{ duration: 0.7 }}
                          className="h-full"
                          style={{ backgroundColor: item.accent }}
                        />
                      </div>
                      <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {item.sub}
                      </p>
                    </div>
                  </SpotlightCard>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* C. PRODUCTIVITY VISUALIZATION (RECHARTS + REAL MYSQL DATA) */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Weekly Productivity Stream */}
        <div
          className="border p-6 lg:col-span-7"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#C5FF4A]">
                02 // 7-DAY TELEMETRY
              </p>
              <h2 className="font-display mt-1 text-xl font-bold">Weekly Output vs Intake</h2>
            </div>
            <div className="font-mono-tech flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#C5FF4A]" /> Completed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#A78BFA]" /> Created
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {loading ? (
              <div className="flex h-full items-center justify-center font-mono-tech text-xs opacity-60">
                SYNCING TELEMETRY...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={analytics.weekly} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="nbLimeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C5FF4A" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#C5FF4A" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="nbLavGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A78BFA" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#A78BFA" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--grid-line)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#A78BFA"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#nbLavGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#C5FF4A"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#nbLimeGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Priority & Status Distribution */}
        <div
          className="flex flex-col justify-between border p-6 lg:col-span-5"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#A78BFA]">
                03 // PRIORITY SPECTRUM
              </p>
              <h2 className="font-display mt-1 text-xl font-bold">Load Distribution</h2>
            </div>
            <Flame className="h-4 w-4 text-[#FF796C]" />
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={analytics.priority_distribution} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--grid-line)" vertical={false} />
                <XAxis
                  dataKey="priority"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Tasks" radius={[2, 2, 0, 0]}>
                  {analytics.priority_distribution.map((entry) => (
                    <Cell key={entry.priority} fill={priorityColors[entry.priority] || '#C5FF4A'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Mini Status Donut + Category Chips */}
          <div
            className="mt-4 flex items-center justify-between gap-4 border-t pt-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="h-20 w-20 shrink-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={analytics.status_distribution}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={22}
                    outerRadius={36}
                    paddingAngle={3}
                  >
                    {analytics.status_distribution.map((s) => (
                      <Cell key={s.status} fill={statusColors[s.status] || '#9999A8'} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5">
              {analytics.category_distribution.slice(0, 3).map((cat) => (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 truncate">
                    <span className="h-2 w-2 shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="font-mono-tech font-semibold">{cat.count}</span>
                </div>
              ))}
              {analytics.category_distribution.length === 0 && (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Create tasks to populate category telemetry.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* D. UPCOMING TASKS + E. RECENT ACTIVITY */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Upcoming Tasks */}
        <div
          className="border p-6 lg:col-span-7"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#FF796C]">
                04 // NEXT HORIZON
              </p>
              <h2 className="font-display mt-1 text-xl font-bold">Upcoming Deadlines</h2>
            </div>
            <Link
              to="/app/calendar"
              className="font-mono-tech inline-flex items-center gap-1 text-[11px] uppercase opacity-75 transition hover:text-[#C5FF4A] hover:opacity-100"
            >
              Calendar <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {analytics.upcoming_tasks.length === 0 ? (
            <div
              className="border border-dashed py-10 text-center text-sm"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              No pending upcoming tasks. All clear!
            </div>
          ) : (
            <div className="space-y-2.5">
              {analytics.upcoming_tasks.map((task) => {
                const overdue = isTaskOverdue(task);
                const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
                return (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 border p-3.5 transition hover:border-[#C5FF4A]/45"
                    style={{
                      borderColor: overdue ? 'rgba(255,121,108,0.45)' : 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-primary)',
                    }}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleQuickComplete(task)}
                        className="flex h-5 w-5 shrink-0 items-center justify-center border transition hover:border-[#C5FF4A]"
                        style={{ borderColor: 'var(--border-strong)' }}
                        aria-label={`Complete ${task.title}`}
                      >
                        {task.status === 'Completed' && <Check className="h-3.5 w-3.5 text-[#C5FF4A]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditTask(task)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-semibold hover:underline">{task.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {task.category_name && (
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="h-2 w-2"
                                style={{ backgroundColor: task.category_color || '#C5FF4A' }}
                              />
                              {task.category_name}
                            </span>
                          )}
                          <span>· {task.status}</span>
                        </div>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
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
                      <span
                        className="font-mono-tech inline-flex items-center gap-1 text-[11px]"
                        style={{ color: overdue ? '#FF796C' : 'var(--text-muted)' }}
                      >
                        {overdue ? <AlertCircle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                        {formatDateShort(task.due_date)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activity Log */}
        <div
          className="border p-6 lg:col-span-5"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#A78BFA]">
                05 // AUDIT STREAM
              </p>
              <h2 className="font-display mt-1 text-xl font-bold">Recent Activity</h2>
            </div>
            <Activity className="h-4 w-4 text-[#A78BFA]" />
          </div>

          {activities.length === 0 ? (
            <p className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Activity logs will appear here as you manage tasks.
            </p>
          ) : (
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {activities.map((act) => {
                const badgeColor = actionColors[act.action] || '#9999A8';
                return (
                  <div
                    key={act.id}
                    className="flex items-start justify-between gap-3 border-l-2 pl-3.5"
                    style={{ borderColor: badgeColor }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono-tech text-[10px] font-semibold uppercase"
                          style={{ color: badgeColor }}
                        >
                          {act.action.replace('_', ' ')}
                        </span>
                        <span className="font-mono-tech text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {formatRelativeTime(act.created_at)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-medium">{act.task_title}</p>
                      {act.details && (
                        <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                          {act.details}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
