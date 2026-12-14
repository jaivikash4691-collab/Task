import express from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { PRIORITIES, STATUSES, nowMysqlDateTime, toMysqlDateTime } from '../utils/validators.js';
import { logActivity } from '../utils/activityLogger.js';

const router = express.Router();
router.use(requireAuth);

const TASK_SELECT = `
  SELECT
    t.id,
    t.user_id,
    t.category_id,
    c.name AS category_name,
    c.color AS category_color,
    t.title,
    t.description,
    t.priority,
    t.status,
    t.position,
    t.due_date,
    t.completed_at,
    t.created_at,
    t.updated_at
  FROM tasks t
  LEFT JOIN categories c ON t.category_id = c.id
`;

async function getOwnedTask(executor, taskId, userId) {
  const [rows] = await executor.query(
    `${TASK_SELECT} WHERE t.id = ? AND t.user_id = ? LIMIT 1`,
    [taskId, userId]
  );
  return rows[0] || null;
}

async function verifyOwnedCategory(executor, categoryId, userId) {
  if (categoryId === null || categoryId === undefined || categoryId === '') {
    return null;
  }
  const parsedId = Number(categoryId);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new AppError(400, 'Invalid category ID.');
  }
  const [rows] = await executor.query(
    'SELECT id FROM categories WHERE id = ? AND user_id = ? LIMIT 1',
    [parsedId, userId]
  );
  if (!rows.length) {
    throw new AppError(400, 'Selected category does not exist.');
  }
  return parsedId;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      search = '',
      status = '',
      priority = '',
      category_id = '',
      due_filter = '',
      due_from = '',
      due_to = '',
      sort_by = 'created_at',
      sort_dir = 'desc',
    } = req.query;

    const conditions = ['t.user_id = ?'];
    const params = [req.user.id];

    if (search && String(search).trim()) {
      const pattern = `%${String(search).trim().toLowerCase()}%`;
      conditions.push(`(LOWER(t.title) LIKE ? OR LOWER(COALESCE(t.description, '')) LIKE ?)`);
      params.push(pattern, pattern);
    }

    if (status && status !== 'all') {
      const statusList = String(status)
        .split(',')
        .map((s) => s.trim())
        .filter((s) => STATUSES.includes(s));
      if (statusList.length) {
        conditions.push(`t.status IN (${statusList.map(() => '?').join(',')})`);
        params.push(...statusList);
      }
    }

    if (priority && priority !== 'all') {
      const priorityList = String(priority)
        .split(',')
        .map((p) => p.trim())
        .filter((p) => PRIORITIES.includes(p));
      if (priorityList.length) {
        conditions.push(`t.priority IN (${priorityList.map(() => '?').join(',')})`);
        params.push(...priorityList);
      }
    }

    if (category_id && category_id !== 'all') {
      if (category_id === 'uncategorized') {
        conditions.push('t.category_id IS NULL');
      } else {
        const parsedCat = Number(category_id);
        if (Number.isInteger(parsedCat) && parsedCat > 0) {
          conditions.push('t.category_id = ?');
          params.push(parsedCat);
        }
      }
    }

    if (due_filter && due_filter !== 'all') {
      if (due_filter === 'overdue') {
        conditions.push(`t.due_date IS NOT NULL AND t.due_date < UTC_TIMESTAMP() AND t.status != 'Completed'`);
      } else if (due_filter === 'today') {
        conditions.push(`t.due_date IS NOT NULL AND DATE(t.due_date) = UTC_DATE()`);
      } else if (due_filter === 'upcoming') {
        conditions.push(`t.due_date IS NOT NULL AND t.due_date >= UTC_TIMESTAMP() AND t.status != 'Completed'`);
      } else if (due_filter === 'none') {
        conditions.push('t.due_date IS NULL');
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(String(due_filter))) {
        conditions.push('DATE(t.due_date) = ?');
        params.push(String(due_filter));
      }
    }

    if (due_from && /^\d{4}-\d{2}-\d{2}/.test(String(due_from))) {
      conditions.push('t.due_date >= ?');
      params.push(`${String(due_from).slice(0, 10)} 00:00:00`);
    }
    if (due_to && /^\d{4}-\d{2}-\d{2}/.test(String(due_to))) {
      conditions.push('t.due_date <= ?');
      params.push(`${String(due_to).slice(0, 10)} 23:59:59`);
    }

    const dir = String(sort_dir).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    let orderClause = `t.created_at ${dir}`;
    if (sort_by === 'due_date') {
      orderClause = `(t.due_date IS NULL) ASC, t.due_date ${dir}, t.created_at DESC`;
    } else if (sort_by === 'priority') {
      orderClause = `FIELD(t.priority, 'Low', 'Medium', 'High', 'Urgent') ${dir}, t.created_at DESC`;
    } else if (sort_by === 'position') {
      orderClause = `t.position ASC, t.created_at DESC`;
    }

    const sql = `${TASK_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY ${orderClause}`;
    const [tasks] = await pool.query(sql, params);

    res.json({ tasks });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new AppError(400, 'Invalid task ID.');
    }

    const task = await getOwnedTask(pool, taskId, req.user.id);
    if (!task) {
      throw new AppError(404, 'Task not found.');
    }

    res.json({ task });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const {
      title,
      description = '',
      priority = 'Medium',
      status = 'To Do',
      category_id = null,
      due_date = null,
    } = req.body || {};

    if (!title || !String(title).trim()) {
      throw new AppError(400, 'Task title is required.');
    }
    if (!PRIORITIES.includes(priority)) {
      throw new AppError(400, `Priority must be one of: ${PRIORITIES.join(', ')}`);
    }
    if (!STATUSES.includes(status)) {
      throw new AppError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    }

    const parsedDue = toMysqlDateTime(due_date);
    if (parsedDue === undefined) {
      throw new AppError(400, 'Invalid due date format.');
    }

    const cleanTitle = String(title).trim().slice(0, 200);
    const cleanDesc = description ? String(description).trim() : null;
    const completedAt = status === 'Completed' ? nowMysqlDateTime() : null;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const validCategoryId = await verifyOwnedCategory(conn, category_id, req.user.id);
      const [posRows] = await conn.query(
        'SELECT COALESCE(MAX(position), -1) + 1 AS nextPos FROM tasks WHERE user_id = ? AND status = ?',
        [req.user.id, status]
      );
      const nextPos = posRows[0]?.nextPos ?? 0;

      const [result] = await conn.query(
        `INSERT INTO tasks
          (user_id, category_id, title, description, priority, status, position, due_date, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, validCategoryId, cleanTitle, cleanDesc, priority, status, nextPos, parsedDue, completedAt]
      );

      await logActivity(conn, {
        userId: req.user.id,
        taskId: result.insertId,
        action: 'created',
        taskTitle: cleanTitle,
        details: `Created in ${status} · ${priority} priority`,
      });

      const created = await getOwnedTask(conn, result.insertId, req.user.id);
      await conn.commit();

      res.status(201).json({
        message: 'Task created successfully.',
        task: created,
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new AppError(400, 'Invalid task ID.');
    }

    const existing = await getOwnedTask(pool, taskId, req.user.id);
    if (!existing) {
      throw new AppError(404, 'Task not found.');
    }

    const body = req.body || {};
    const nextTitle = body.title !== undefined ? String(body.title).trim().slice(0, 200) : existing.title;
    if (!nextTitle) {
      throw new AppError(400, 'Task title cannot be empty.');
    }

    const nextDesc =
      body.description !== undefined
        ? body.description
          ? String(body.description).trim()
          : null
        : existing.description;

    const nextPriority = body.priority !== undefined ? body.priority : existing.priority;
    if (!PRIORITIES.includes(nextPriority)) {
      throw new AppError(400, `Priority must be one of: ${PRIORITIES.join(', ')}`);
    }

    const nextStatus = body.status !== undefined ? body.status : existing.status;
    if (!STATUSES.includes(nextStatus)) {
      throw new AppError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    }

    let nextDueDate = existing.due_date ? toMysqlDateTime(existing.due_date) : null;
    if (body.due_date !== undefined) {
      nextDueDate = toMysqlDateTime(body.due_date);
      if (nextDueDate === undefined) {
        throw new AppError(400, 'Invalid due date format.');
      }
    }

    let nextCompletedAt = existing.completed_at ? toMysqlDateTime(existing.completed_at) : null;
    if (existing.status !== 'Completed' && nextStatus === 'Completed') {
      nextCompletedAt = nowMysqlDateTime();
    } else if (existing.status === 'Completed' && nextStatus !== 'Completed') {
      nextCompletedAt = null;
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const nextCategoryId =
        body.category_id !== undefined
          ? await verifyOwnedCategory(conn, body.category_id, req.user.id)
          : existing.category_id;

      await conn.query(
        `UPDATE tasks
         SET category_id = ?, title = ?, description = ?, priority = ?, status = ?, due_date = ?, completed_at = ?
         WHERE id = ? AND user_id = ?`,
        [nextCategoryId, nextTitle, nextDesc, nextPriority, nextStatus, nextDueDate, nextCompletedAt, taskId, req.user.id]
      );

      let action = 'updated';
      let details = 'Updated task details';
      if (existing.status !== nextStatus) {
        if (nextStatus === 'Completed') {
          action = 'completed';
          details = `Completed from ${existing.status}`;
        } else if (existing.status === 'Completed') {
          action = 'reopened';
          details = `Moved back to ${nextStatus}`;
        } else {
          action = 'status_changed';
          details = `Moved ${existing.status} → ${nextStatus}`;
        }
      }

      await logActivity(conn, {
        userId: req.user.id,
        taskId,
        action,
        taskTitle: nextTitle,
        details,
      });

      const updated = await getOwnedTask(conn, taskId, req.user.id);
      await conn.commit();

      res.json({
        message: 'Task updated successfully.',
        task: updated,
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  })
);

router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new AppError(400, 'Invalid task ID.');
    }

    const { status, position } = req.body || {};
    if (!STATUSES.includes(status)) {
      throw new AppError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    }

    const existing = await getOwnedTask(pool, taskId, req.user.id);
    if (!existing) {
      throw new AppError(404, 'Task not found.');
    }

    let nextCompletedAt = existing.completed_at ? toMysqlDateTime(existing.completed_at) : null;
    if (existing.status !== 'Completed' && status === 'Completed') {
      nextCompletedAt = nowMysqlDateTime();
    } else if (existing.status === 'Completed' && status !== 'Completed') {
      nextCompletedAt = null;
    }

    const nextPosition = Number.isInteger(Number(position)) ? Number(position) : existing.position;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE tasks SET status = ?, position = ?, completed_at = ? WHERE id = ? AND user_id = ?`,
        [status, nextPosition, nextCompletedAt, taskId, req.user.id]
      );

      if (existing.status !== status) {
        let action = 'status_changed';
        let details = `Moved ${existing.status} → ${status}`;
        if (status === 'Completed') {
          action = 'completed';
          details = `Completed from ${existing.status}`;
        } else if (existing.status === 'Completed') {
          action = 'reopened';
          details = `Reopened to ${status}`;
        }

        await logActivity(conn, {
          userId: req.user.id,
          taskId,
          action,
          taskTitle: existing.title,
          details,
        });
      }

      const updated = await getOwnedTask(conn, taskId, req.user.id);
      await conn.commit();

      res.json({
        message: 'Task status updated.',
        task: updated,
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new AppError(400, 'Invalid task ID.');
    }

    const existing = await getOwnedTask(pool, taskId, req.user.id);
    if (!existing) {
      throw new AppError(404, 'Task not found.');
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query('DELETE FROM tasks WHERE id = ? AND user_id = ?', [taskId, req.user.id]);

      await logActivity(conn, {
        userId: req.user.id,
        taskId: null,
        action: 'deleted',
        taskTitle: existing.title,
        details: `Deleted (${existing.status} · ${existing.priority})`,
      });

      await conn.commit();

      res.json({
        message: 'Task deleted successfully.',
        deletedId: taskId,
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  })
);

export default router;
