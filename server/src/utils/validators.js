export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const STATUSES = ['To Do', 'In Progress', 'Completed'];

export const DEFAULT_CATEGORIES = [
  { name: 'Architecture', color: '#C5FF4A' },
  { name: 'Engineering', color: '#A78BFA' },
  { name: 'Design', color: '#FF796C' },
  { name: 'Operations', color: '#F5F1E8' },
];

export function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidHexColor(color) {
  return typeof color === 'string' && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color.trim());
}

/**
 * Normalizes a date/datetime string into MySQL DATETIME format (UTC 'YYYY-MM-DD HH:MM:SS').
 * Returns null if input is null/empty. Returns undefined if invalid.
 */
export function toMysqlDateTime(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const str = String(value).trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(str)
    ? new Date(`${str}T18:00:00.000Z`)
    : new Date(str);

  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed.toISOString().slice(0, 19).replace('T', ' ');
}

export function nowMysqlDateTime() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}
