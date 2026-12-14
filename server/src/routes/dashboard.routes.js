import express from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { PRIORITIES, STATUSES } from '../utils/validators.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'To Do' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN due_date IS NOT NULL AND due_date < UTC_TIMESTAMP() AND status != 'Completed' THEN 1 ELSE 0 END) AS overdue,
        SUM(CASE WHEN due_date IS NOT NULL AND DATE(due_date) = UTC_DATE() AND status != 'Completed' THEN 1 ELSE 0 END) AS due_today,
        SUM(CASE WHEN priority = 'Urgent' AND status != 'Completed' THEN 1 ELSE 0 END) AS urgent_open,
        SUM(CASE WHEN status = 'Completed' AND completed_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS completed_week
      FROM tasks
      WHERE user_id = ?`,
      [req.user.id]
    );

    const row = rows[0] || {};
    const total = Number(row.total) || 0;
    const completed = Number(row.completed) || 0;
    const in_progress = Number(row.in_progress) || 0;
    const pending = Number(row.pending) || 0;
    const overdue = Number(row.overdue) || 0;
    const due_today = Number(row.due_today) || 0;
    const urgent_open = Number(row.urgent_open) || 0;
    const completed_week = Number(row.completed_week) || 0;
    const completion_rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    res.json({
      stats: {
        total,
        completed,
        in_progress,
        pending,
        overdue,
        due_today,
        urgent_open,
        completed_week,
        completion_rate,
      },
    });
  })
);

router.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const userId = req.user.id;

    // Build deterministic 7-day rolling window in UTC
    const days = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
      const isoDate = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      days.push({ date: isoDate, day: label, created: 0, completed: 0 });
    }

    const startDateStr = `${days[0].date} 00:00:00`;

    const [createdRows] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day_key, COUNT(*) AS cnt
       FROM tasks
       WHERE user_id = ? AND created_at >= ?
       GROUP BY day_key`,
      [userId, startDateStr]
    );

    const [completedRows] = await pool.query(
      `SELECT DATE_FORMAT(completed_at, '%Y-%m-%d') AS day_key, COUNT(*) AS cnt
       FROM tasks
       WHERE user_id = ? AND completed_at IS NOT NULL AND completed_at >= ?
       GROUP BY day_key`,
      [userId, startDateStr]
    );

    const dayMap = new Map(days.map((d) => [d.date, d]));
    for (const r of createdRows) {
      const entry = dayMap.get(r.day_key);
      if (entry) entry.created = Number(r.cnt) || 0;
    }
    for (const r of completedRows) {
      const entry = dayMap.get(r.day_key);
      if (entry) entry.completed = Number(r.cnt) || 0;
    }

    const [priorityRows] = await pool.query(
      `SELECT priority, COUNT(*) AS cnt FROM tasks WHERE user_id = ? GROUP BY priority`,
      [userId]
    );
    const priorityMap = new Map(priorityRows.map((r) => [r.priority, Number(r.cnt) || 0]));
    const priority_distribution = PRIORITIES.map((priority) => ({
      priority,
      count: priorityMap.get(priority) || 0,
    }));

    const [statusRows] = await pool.query(
      `SELECT status, COUNT(*) AS cnt FROM tasks WHERE user_id = ? GROUP BY status`,
      [userId]
    );
    const statusMap = new Map(statusRows.map((r) => [r.status, Number(r.cnt) || 0]));
    const status_distribution = STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) || 0,
    }));

    const [categoryRows] = await pool.query(
      `SELECT COALESCE(c.name, 'Uncategorized') AS name, COALESCE(c.color, '#9999A8') AS color, COUNT(t.id) AS count
       FROM tasks t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ?
       GROUP BY c.id, c.name, c.color
       ORDER BY count DESC`,
      [userId]
    );

    const [upcomingTasks] = await pool.query(
      `SELECT
        t.id, t.category_id, t.title, t.description, t.priority, t.status,
        t.due_date, t.completed_at, t.created_at, t.updated_at,
        c.name AS category_name, c.color AS category_color
       FROM tasks t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ? AND t.status != 'Completed'
       ORDER BY (t.due_date IS NULL) ASC, t.due_date ASC, FIELD(t.priority, 'Urgent', 'High', 'Medium', 'Low') ASC
       LIMIT 6`,
      [userId]
    );

    res.json({
      analytics: {
        weekly: days,
        priority_distribution,
        status_distribution,
        category_distribution: categoryRows.map((r) => ({
          name: r.name,
          color: r.color,
          count: Number(r.count) || 0,
        })),
        upcoming_tasks: upcomingTasks,
      },
    });
  })
);

router.get(
  '/recent-activity',
  asyncHandler(async (req, res) => {
    const [logs] = await pool.query(
      `SELECT id, task_id, action, task_title, details, created_at
       FROM activity_logs
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 20`,
      [req.user.id]
    );

    res.json({ activities: logs });
  })
);

export default router;
