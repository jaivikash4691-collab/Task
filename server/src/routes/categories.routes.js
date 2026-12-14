import express from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { isValidHexColor } from '../utils/validators.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [categories] = await pool.query(
      `SELECT c.id, c.name, c.color, c.created_at, COUNT(t.id) AS task_count
       FROM categories c
       LEFT JOIN tasks t ON t.category_id = c.id AND t.user_id = c.user_id
       WHERE c.user_id = ?
       GROUP BY c.id
       ORDER BY c.created_at ASC`,
      [req.user.id]
    );
    res.json({
      categories: categories.map((c) => ({ ...c, task_count: Number(c.task_count) || 0 })),
    });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, color = '#C5FF4A' } = req.body || {};
    if (!name || !String(name).trim()) {
      throw new AppError(400, 'Category name is required.');
    }
    const cleanName = String(name).trim().slice(0, 80);
    const cleanColor = isValidHexColor(color) ? color.trim() : '#C5FF4A';

    const [dup] = await pool.query(
      'SELECT id FROM categories WHERE user_id = ? AND LOWER(name) = LOWER(?) LIMIT 1',
      [req.user.id, cleanName]
    );
    if (dup.length) {
      throw new AppError(409, 'A category with this name already exists.');
    }

    const [result] = await pool.query(
      'INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)',
      [req.user.id, cleanName, cleanColor]
    );

    const [rows] = await pool.query('SELECT id, name, color, created_at FROM categories WHERE id = ?', [
      result.insertId,
    ]);

    res.status(201).json({
      message: 'Category created.',
      category: { ...rows[0], task_count: 0 },
    });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new AppError(400, 'Invalid category ID.');
    }

    const [existing] = await pool.query(
      'SELECT id, name, color FROM categories WHERE id = ? AND user_id = ? LIMIT 1',
      [categoryId, req.user.id]
    );
    if (!existing.length) {
      throw new AppError(404, 'Category not found.');
    }

    const { name, color } = req.body || {};
    const nextName = name !== undefined ? String(name).trim().slice(0, 80) : existing[0].name;
    if (!nextName) {
      throw new AppError(400, 'Category name cannot be empty.');
    }
    const nextColor =
      color !== undefined && isValidHexColor(color) ? color.trim() : existing[0].color;

    const [dup] = await pool.query(
      'SELECT id FROM categories WHERE user_id = ? AND LOWER(name) = LOWER(?) AND id != ? LIMIT 1',
      [req.user.id, nextName, categoryId]
    );
    if (dup.length) {
      throw new AppError(409, 'Another category already uses that name.');
    }

    await pool.query('UPDATE categories SET name = ?, color = ? WHERE id = ? AND user_id = ?', [
      nextName,
      nextColor,
      categoryId,
      req.user.id,
    ]);

    const [rows] = await pool.query('SELECT id, name, color, created_at FROM categories WHERE id = ?', [
      categoryId,
    ]);

    res.json({
      message: 'Category updated.',
      category: rows[0],
    });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new AppError(400, 'Invalid category ID.');
    }

    const [result] = await pool.query('DELETE FROM categories WHERE id = ? AND user_id = ?', [
      categoryId,
      req.user.id,
    ]);
    if (!result.affectedRows) {
      throw new AppError(404, 'Category not found.');
    }

    res.json({ message: 'Category deleted.', deletedId: categoryId });
  })
);

export default router;
