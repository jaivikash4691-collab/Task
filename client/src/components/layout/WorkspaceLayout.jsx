import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Columns3,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../api/client';
import { NeonBitLogo } from '../brand/NeonBitLogo';
import ClickSpark from '../reactbits/ClickSpark';
import Noise from '../reactbits/Noise';
import { Magnetic } from '../motion-primitives/Magnetic';
import { TaskModal } from '../tasks/TaskModal';
import { CategoryModal } from '../tasks/CategoryModal';
import { ConfirmDialog } from '../tasks/ConfirmDialog';

const NAV_ITEMS = [
  { to: '/app', label: 'Overview', code: '01', icon: LayoutDashboard, end: true },
  { to: '/app/tasks', label: 'Tasks', code: '02', icon: ListChecks },
  { to: '/app/kanban', label: 'Kanban', code: '03', icon: Columns3 },
  { to: '/app/calendar', label: 'Calendar', code: '04', icon: CalendarDays },
  { to: '/app/settings', label: 'Settings', code: '05', icon: Settings },
];

export function WorkspaceLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [refreshNonce, setRefreshNonce] = useState(0);

  // Shared modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [modalInitialStatus, setModalInitialStatus] = useState('To Do');
  const [modalInitialDueDate, setModalInitialDueDate] = useState('');
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load categories.'));
    }
  }, [toast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories, refreshNonce]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const bumpRefresh = useCallback(() => {
    setRefreshNonce((n) => n + 1);
  }, []);

  const openCreateTask = useCallback(({ status = 'To Do', dueDate = '' } = {}) => {
    setEditingTask(null);
    setModalInitialStatus(status);
    setModalInitialDueDate(dueDate);
    setTaskModalOpen(true);
  }, []);

  const openEditTask = useCallback((task) => {
    setEditingTask(task);
    setModalInitialStatus(task?.status || 'To Do');
    setModalInitialDueDate('');
    setTaskModalOpen(true);
  }, []);

  const requestDeleteTask = useCallback((task) => {
    setDeleteTarget(task);
  }, []);

  const confirmDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${deleteTarget.id}`);
      toast.success(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      bumpRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.info('Signed out safely.');
    navigate('/login');
  };

  const activeNav =
    NAV_ITEMS.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to))) ||
    NAV_ITEMS[0];

  const initials = (user?.full_name || 'NB')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <ClickSpark
      sparkColor={['#C5FF4A', '#A78BFA', '#FF796C']}
      sparkSize={10}
      sparkRadius={22}
      sparkCount={7}
      className="min-h-screen"
    >
      <div className="relative flex min-h-screen overflow-x-clip bg-arch-grid">
        <Noise opacity={theme === 'dark' ? 0.045 : 0.025} fps={10} fixed />

        {/* Desktop Structural Rail */}
        <aside
          className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r px-4 py-5 lg:flex"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div>
            <Link to="/app" className="mb-8 flex items-center justify-between px-2">
              <NeonBitLogo size="sm" />
              <span className="font-mono-tech border px-1.5 py-0.5 text-[9px] text-[#C5FF4A]" style={{ borderColor: 'rgba(197,255,74,0.35)' }}>
                V2.6
              </span>
            </Link>

            <div className="mb-3 px-2">
              <span className="font-mono-tech text-[10px] tracking-[0.22em] uppercase" style={{ color: 'var(--text-muted)' }}>
                WORKSPACES
              </span>
            </div>

            <nav className="space-y-1.5" aria-label="Workspace navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className="group relative flex items-center justify-between px-3 py-2.5 text-sm font-medium transition"
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="desktop-nav-indicator"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute inset-0 border-l-2 border-[#C5FF4A] bg-[#C5FF4A]/10"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-3">
                          <Icon
                            className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110 ${
                              isActive ? 'text-[#C5FF4A]' : 'opacity-70'
                            }`}
                          />
                          <span style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                            {item.label}
                          </span>
                        </span>
                        <span
                          className="font-mono-tech relative z-10 text-[10px]"
                          style={{ color: isActive ? '#C5FF4A' : 'var(--text-muted)' }}
                        >
                          {item.code}
                        </span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <div className="mt-7 border-t pt-5" style={{ borderColor: 'var(--border-hairline)' }}>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(true)}
                className="flex w-full items-center justify-between border px-3 py-2.5 text-xs font-medium transition hover:border-[#A78BFA]"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-primary)',
                }}
              >
                <span className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-[#A78BFA]" />
                  Categories
                </span>
                <span className="font-mono-tech text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {categories.length}
                </span>
              </button>
            </div>
          </div>

          {/* User Card + Logout */}
          <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
            <Link
              to="/app/settings"
              className="flex items-center gap-3 border p-2.5 transition hover:border-[#C5FF4A]/50"
              style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name}
                  className="h-9 w-9 shrink-0 object-cover"
                />
              ) : (
                <div className="font-display flex h-9 w-9 shrink-0 items-center justify-center bg-[#C5FF4A] text-xs font-bold text-[#101014]">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{user?.full_name}</p>
                <p className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {user?.role || 'Architect'}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 border py-2 text-xs font-medium transition hover:border-[#FF796C] hover:text-[#FF796C]"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
          {/* Top Command Header */}
          <header
            className="sticky top-0 z-30 border-b backdrop-blur-xl"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-glass)',
            }}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-7">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="border p-2 lg:hidden"
                  style={{ borderColor: 'var(--border-hairline)' }}
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="lg:hidden">
                  <NeonBitLogo size="sm" />
                </div>
                <div className="hidden items-center gap-2.5 lg:flex">
                  <span className="font-mono-tech text-xs text-[#C5FF4A]">{activeNav.code} //</span>
                  <span className="font-display text-sm font-semibold tracking-wide uppercase">
                    {activeNav.label}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(true)}
                  className="hidden items-center gap-1.5 border px-3 py-2 text-xs font-medium transition hover:border-[#A78BFA] sm:inline-flex lg:hidden"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <Tag className="h-3.5 w-3.5 text-[#A78BFA]" />
                  Categories
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className="border p-2.5 transition hover:border-[#C5FF4A]"
                  style={{ borderColor: 'var(--border-hairline)' }}
                  aria-label="Toggle color theme"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>

                <Magnetic intensity={0.25}>
                  <button
                    type="button"
                    onClick={() => openCreateTask()}
                    className="inline-flex items-center gap-2 bg-[#C5FF4A] px-3.5 py-2 text-xs font-bold text-[#101014] transition hover:brightness-105 sm:px-4 sm:text-sm"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">New Task</span>
                    <span className="sm:hidden">Task</span>
                  </button>
                </Magnetic>
              </div>
            </div>
          </header>

          {/* Animated Route View Outlet */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-7 sm:py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet
                  context={{
                    categories,
                    refreshNonce,
                    bumpRefresh,
                    openCreateTask,
                    openEditTask,
                    requestDeleteTask,
                    openCategoryModal: () => setCategoryModalOpen(true),
                  }}
                />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Mobile Slide-Over Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              className="fixed inset-0 z-50 flex lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                className="relative z-10 flex h-full w-72 flex-col justify-between border-r p-5"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <div>
                  <div className="mb-6 flex items-center justify-between">
                    <NeonBitLogo size="sm" />
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      className="border p-1.5"
                      style={{ borderColor: 'var(--border-hairline)' }}
                      aria-label="Close menu"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <nav className="space-y-1.5">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          className={({ isActive }) =>
                            `flex items-center justify-between border px-3.5 py-3 text-sm font-medium ${
                              isActive ? 'border-[#C5FF4A] bg-[#C5FF4A]/10' : 'border-transparent'
                            }`
                          }
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-4 w-4" />
                            {item.label}
                          </span>
                          <span className="font-mono-tech text-[10px] opacity-65">{item.code}</span>
                        </NavLink>
                      );
                    })}
                  </nav>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setCategoryModalOpen(true);
                    }}
                    className="mt-4 flex w-full items-center justify-between border px-3.5 py-3 text-sm font-medium"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <span className="flex items-center gap-3">
                      <Tag className="h-4 w-4 text-[#A78BFA]" />
                      Manage Categories
                    </span>
                    <span className="font-mono-tech text-xs">{categories.length}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 border border-[#FF796C]/45 py-2.5 text-sm font-medium text-[#FF796C]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Bottom Dock Navigation */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t backdrop-blur-xl lg:hidden"
          style={{
            backgroundColor: 'var(--bg-glass)',
            borderColor: 'var(--border-hairline)',
          }}
          aria-label="Mobile quick navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="mobile-dock-active"
                        className="absolute top-0 h-0.5 w-8 bg-[#C5FF4A]"
                      />
                    )}
                    <Icon className={`h-4 w-4 ${isActive ? 'text-[#C5FF4A]' : 'opacity-65'}`} />
                    <span style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Global Task / Category / Delete Modals */}
        <TaskModal
          open={taskModalOpen}
          task={editingTask}
          initialStatus={modalInitialStatus}
          initialDueDate={modalInitialDueDate}
          categories={categories}
          onClose={() => setTaskModalOpen(false)}
          onSaved={bumpRefresh}
          onDeleteRequest={requestDeleteTask}
        />

        <CategoryModal
          open={categoryModalOpen}
          categories={categories}
          onClose={() => setCategoryModalOpen(false)}
          onCategoriesChanged={bumpRefresh}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete Task"
          description={
            deleteTarget
              ? `Permanently delete "${deleteTarget.title}"? The deletion event will remain recorded in your recent activity feed.`
              : ''
          }
          loading={deleting}
          onConfirm={confirmDeleteTask}
          onClose={() => setDeleteTarget(null)}
        />
      </div>
    </ClickSpark>
  );
}
