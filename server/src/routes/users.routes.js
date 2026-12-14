import express from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { requireAuth, USER_PUBLIC_COLUMNS } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { isValidEmail } from '../utils/validators.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    const [statsRows] = await pool.query(
      `SELECT
        COUNT(*) AS total_tasks,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_tasks
       FROM tasks WHERE user_id = ?`,
      [req.user.id]
    );

    res.json({
      profile: req.user,
      account_stats: {
        total_tasks: Number(statsRows[0]?.total_tasks) || 0,
        completed_tasks: Number(statsRows[0]?.completed_tasks) || 0,
      },
    });
  })
);

router.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const nextName =
      body.full_name !== undefined ? String(body.full_name).trim().slice(0, 120) : req.user.full_name;
    if (!nextName || nextName.length < 2) {
      throw new AppError(400, 'Full name must be at least 2 characters.');
    }

    let nextEmail = req.user.email;
    if (body.email !== undefined) {
      if (!isValidEmail(body.email)) {
        throw new AppError(400, 'Please enter a valid email address.');
      }
      nextEmail = String(body.email).trim().toLowerCase();
      if (nextEmail !== req.user.email) {
        const [dup] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1', [
          nextEmail,
          req.user.id,
        ]);
        if (dup.length) {
          throw new AppError(409, 'Email address is already in use.');
        }
      }
    }

    const nextRole =
      body.role !== undefined ? String(body.role).trim().slice(0, 80) || 'Productive Architect' : req.user.role;

    let nextAvatar = req.user.avatar_url;
    if (body.avatar_url !== undefined) {
      if (body.avatar_url === null || body.avatar_url === '') {
        nextAvatar = null;
      } else {
        const str = String(body.avatar_url);
        if (str.length > 2_500_000) {
          throw new AppError(400, 'Profile image is too large (max ~1.8 MB).');
        }
        nextAvatar = str;
      }
    }

    const nextTheme =
      body.theme_preference === 'light' || body.theme_preference === 'dark'
        ? body.theme_preference
        : req.user.theme_preference;

    const notifyDeadlines =
      body.notify_deadlines !== undefined ? (body.notify_deadlines ? 1 : 0) : req.user.notify_deadlines;
    const notifyActivity =
      body.notify_activity !== undefined ? (body.notify_activity ? 1 : 0) : req.user.notify_activity;
    const notifyDigest =
      body.notify_digest !== undefined ? (body.notify_digest ? 1 : 0) : req.user.notify_digest;

    await pool.query(
      `UPDATE users
       SET full_name = ?, email = ?, role = ?, avatar_url = ?, theme_preference = ?,
           notify_deadlines = ?, notify_activity = ?, notify_digest = ?
       WHERE id = ?`,
      [
        nextName,
        nextEmail,
        nextRole,
        nextAvatar,
        nextTheme,
        notifyDeadlines,
        notifyActivity,
        notifyDigest,
        req.user.id,
      ]
    );

    const [rows] = await pool.query(
      `SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
      [req.user.id]
    );

    res.json({
      message: 'Profile preferences saved.',
      profile: rows[0],
    });
  })
);

router.put(
  '/change-password',
  asyncHandler(async (req, res) => {
    const { current_password, new_password, confirm_password } = req.body || {};

    if (!current_password || !new_password) {
      throw new AppError(400, 'Current password and new password are required.');
    }
    if (String(new_password).length < 6) {
      throw new AppError(400, 'New password must be at least 6 characters.');
    }
    if (confirm_password !== undefined && new_password !== confirm_password) {
      throw new AppError(400, 'New passwords do not match.');
    }

    const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [
      req.user.id,
    ]);
    if (!rows.length) {
      throw new AppError(404, 'User not found.');
    }

    const valid = await bcrypt.compare(String(current_password), rows[0].password_hash);
    if (!valid) {
      throw new AppError(400, 'Current password is incorrect.');
    }

    const newHash = await bcrypt.hash(String(new_password), 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    res.json({ message: 'Password updated successfully.' });
  })
);

export default router;
