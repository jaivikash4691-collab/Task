import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { requireAuth, USER_PUBLIC_COLUMNS } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { DEFAULT_CATEGORIES, isValidEmail } from '../utils/validators.js';

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { full_name, email, password, confirm_password } = req.body || {};

    if (!full_name || String(full_name).trim().length < 2) {
      throw new AppError(400, 'Full name must be at least 2 characters long.');
    }
    if (!isValidEmail(email)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    if (!password || String(password).length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters long.');
    }
    if (confirm_password !== undefined && password !== confirm_password) {
      throw new AppError(400, 'Passwords do not match.');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const cleanName = String(full_name).trim().slice(0, 120);

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [normalizedEmail]);
    if (existing.length) {
      throw new AppError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      const [result] = await conn.query(
        `INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)`,
        [cleanName, normalizedEmail, passwordHash]
      );
      const userId = result.insertId;

      for (const cat of DEFAULT_CATEGORIES) {
        await conn.query(
          `INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)`,
          [userId, cat.name, cat.color]
        );
      }

      const [users] = await conn.query(
        `SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
        [userId]
      );

      await conn.commit();

      const user = users[0];
      const token = signToken(user);

      res.status(201).json({
        message: 'Account created successfully.',
        token,
        user,
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!isValidEmail(email) || !password) {
      throw new AppError(400, 'Email and password are required.');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [rows] = await pool.query(
      `SELECT id, full_name, email, password_hash, role, avatar_url, theme_preference,
              notify_deadlines, notify_activity, notify_digest, created_at, updated_at
       FROM users WHERE email = ? LIMIT 1`,
      [normalizedEmail]
    );

    if (!rows.length) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const userRow = rows[0];
    const isMatch = await bcrypt.compare(String(password), userRow.password_hash);
    if (!isMatch) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const { password_hash: _removed, ...user } = userRow;
    const token = signToken(user);

    res.json({
      message: 'Signed in successfully.',
      token,
      user,
    });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

export default router;
