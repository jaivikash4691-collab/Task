export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const STATUSES = ['To Do', 'In Progress', 'Completed'];

export const PRIORITY_META = {
  Low: {
    color: '#9999A8',
    bg: 'rgba(153, 153, 168, 0.14)',
    border: 'rgba(153, 153, 168, 0.32)',
    code: 'P4',
  },
  Medium: {
    color: '#A78BFA',
    bg: 'rgba(167, 139, 250, 0.14)',
    border: 'rgba(167, 139, 250, 0.38)',
    code: 'P3',
  },
  High: {
    color: '#C5FF4A',
    bg: 'rgba(197, 255, 74, 0.14)',
    border: 'rgba(197, 255, 74, 0.42)',
    code: 'P2',
  },
  Urgent: {
    color: '#FF796C',
    bg: 'rgba(255, 121, 108, 0.16)',
    border: 'rgba(255, 121, 108, 0.48)',
    code: 'P1',
  },
};

export const STATUS_META = {
  'To Do': {
    color: '#9999A8',
    accent: '#F5F1E8',
    code: '01',
    short: 'TO DO',
  },
  'In Progress': {
    color: '#A78BFA',
    accent: '#A78BFA',
    code: '02',
    short: 'ACTIVE',
  },
  Completed: {
    color: '#C5FF4A',
    accent: '#C5FF4A',
    code: '03',
    short: 'DONE',
  },
};

export const CATEGORY_COLOR_SWATCHES = [
  '#C5FF4A',
  '#A78BFA',
  '#FF796C',
  '#F5F1E8',
  '#38BDF8',
  '#FBBF24',
  '#34D399',
];

export function isTaskOverdue(task) {
  if (!task?.due_date || task.status === 'Completed') return false;
  return new Date(task.due_date).getTime() < Date.now();
}

export function formatDateShort(dateVal) {
  if (!dateVal) return 'No deadline';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return 'No deadline';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTimeShort(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toDateInputValue(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatRelativeTime(dateVal) {
  if (!dateVal) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateVal).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDateShort(dateVal);
}
