import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { AppError } from './errorHandler.js';

export const USER_PUBLIC_COLUMNS = `
  id, full_name, email, role, avatar_url, theme_preference,
  notify_deadlines, notify_activity, notify_digest, created_at, updated_at
`;

/**
 * Verifies the JWT Bearer token and attaches the user record to req.user.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required. Please log in.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Invalid authorization token.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError(401, 'Session expired or invalid token. Please log in again.');
    }

    const [rows] = await pool.query(
      `SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
      [decoded.sub]
    );

    if (!rows.length) {
      throw new AppError(401, 'User account no longer exists.');
    }

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}
