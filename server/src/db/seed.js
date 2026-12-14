import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { pool } from '../config/db.js';
import { initSchema } from './initSchema.js';

function offsetUtcDateTime(dayOffset, hour = 14) {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayOffset, hour, 0, 0)
  );
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

export async function seedDemoAccount({ force = false } = {}) {
  const demoEmail = 'demo@neonbit.io';
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [demoEmail]);

  if (existing.length && !force) {
    return { skipped: true, userId: existing[0].id };
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (existing.length && force) {
      await conn.query('DELETE FROM users WHERE id = ?', [existing[0].id]);
    }

    const passwordHash = await bcrypt.hash('NeonBit#2026', 10);
    const [userRes] = await conn.query(
      `INSERT INTO users (full_name, email, password_hash, role, theme_preference, notify_deadlines, notify_activity, notify_digest)
       VALUES (?, ?, ?, ?, 'dark', 1, 1, 1)`,
      ['Avery Vance', demoEmail, passwordHash, 'Principal Motion Architect']
    );
    const userId = userRes.insertId;

    const categorySeed = [
      { name: 'Architecture', color: '#C5FF4A' },
      { name: 'Design System', color: '#A78BFA' },
      { name: 'Frontend Motion', color: '#FF796C' },
      { name: 'API & Data', color: '#F5F1E8' },
    ];

    const categoryIds = {};
    for (const cat of categorySeed) {
      const [res] = await conn.query(
        'INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)',
        [userId, cat.name, cat.color]
      );
      categoryIds[cat.name] = res.insertId;
    }

    const tasksSeed = [
      {
        title: 'Calibrate spring physics on Kanban lane transitions',
        description: 'Fine-tune stiffness and damping parameters so card drag-release snaps into destination lanes smoothly at 60fps.',
        priority: 'Urgent',
        status: 'In Progress',
        category: 'Frontend Motion',
        due_date: offsetUtcDateTime(0, 19),
        created_at: offsetUtcDateTime(-5, 10),
        completed_at: null,
        position: 0,
      },
      {
        title: 'Harden JWT verification & parameterized SQL guardrails',
        description: 'Verify strict user_id ownership checks across all task, category, and dashboard endpoints.',
        priority: 'High',
        status: 'In Progress',
        category: 'API & Data',
        due_date: offsetUtcDateTime(1, 17),
        created_at: offsetUtcDateTime(-4, 11),
        completed_at: null,
        position: 1,
      },
      {
        title: 'Audit responsive breakpoint grid at 375px and 768px',
        description: 'Eliminate horizontal scroll on calendar matrix and stack asymmetric bento blocks cleanly on mobile.',
        priority: 'Medium',
        status: 'To Do',
        category: 'Design System',
        due_date: offsetUtcDateTime(2, 15),
        created_at: offsetUtcDateTime(-3, 9),
        completed_at: null,
        position: 0,
      },
      {
        title: 'Ship Anime.js vector stroke intro for Neon.bit emblem',
        description: 'Sequence path drawing and node ignition using createScope so unmount cleanly reverts all timelines.',
        priority: 'High',
        status: 'To Do',
        category: 'Frontend Motion',
        due_date: offsetUtcDateTime(-1, 16), // 1 realistic overdue task
        created_at: offsetUtcDateTime(-6, 12),
        completed_at: null,
        position: 1,
      },
      {
        title: 'Draft zero-latency calendar quick-create drawer',
        description: 'Clicking any calendar cell opens the pre-filled date modal with smooth scale-blur entrance.',
        priority: 'Medium',
        status: 'To Do',
        category: 'Architecture',
        due_date: offsetUtcDateTime(4, 18),
        created_at: offsetUtcDateTime(-2, 13),
        completed_at: null,
        position: 2,
      },
      {
        title: 'Document REST contract and database indexing strategy',
        description: 'Add composite indexes on (user_id, status), (user_id, priority), and (user_id, due_date) inside database.sql.',
        priority: 'Low',
        status: 'To Do',
        category: 'API & Data',
        due_date: offsetUtcDateTime(6, 12),
        created_at: offsetUtcDateTime(-1, 15),
        completed_at: null,
        position: 3,
      },
      {
        title: 'Establish Neon.bit typography & color token system',
        description: 'Pair Space Grotesk headings, Playfair Display italic accents, DM Sans body, and IBM Plex Mono telemetry.',
        priority: 'High',
        status: 'Completed',
        category: 'Design System',
        due_date: offsetUtcDateTime(-4, 18),
        created_at: offsetUtcDateTime(-6, 9),
        completed_at: offsetUtcDateTime(-5, 16),
        position: 0,
      },
      {
        title: 'Implement MySQL connection pool & activity audit log',
        description: 'Ensure every create, edit, status change, and deletion persists cleanly in activity_logs.',
        priority: 'Urgent',
        status: 'Completed',
        category: 'API & Data',
        due_date: offsetUtcDateTime(-3, 18),
        created_at: offsetUtcDateTime(-5, 11),
        completed_at: offsetUtcDateTime(-4, 15),
        position: 1,
      },
      {
        title: 'Integrate React Bits BlurText & DecryptedText primitives',
        description: 'Adapt character reveals to match warm editorial contrast and respect reduced-motion preferences.',
        priority: 'Medium',
        status: 'Completed',
        category: 'Frontend Motion',
        due_date: offsetUtcDateTime(-2, 18),
        created_at: offsetUtcDateTime(-4, 10),
        completed_at: offsetUtcDateTime(-3, 17),
        position: 2,
      },
      {
        title: 'Configure Recharts productivity telemetry stream',
        description: 'Connect weekly created vs completed area series and priority distribution directly to MySQL queries.',
        priority: 'High',
        status: 'Completed',
        category: 'Architecture',
        due_date: offsetUtcDateTime(-1, 18),
        created_at: offsetUtcDateTime(-3, 14),
        completed_at: offsetUtcDateTime(-2, 18),
        position: 3,
      },
      {
        title: 'Add Motion Primitives SlidingNumber live clock',
        description: 'Build an animated mechanical ticker readout in the personal greeting banner.',
        priority: 'Low',
        status: 'Completed',
        category: 'Frontend Motion',
        due_date: offsetUtcDateTime(0, 12),
        created_at: offsetUtcDateTime(-2, 10),
        completed_at: offsetUtcDateTime(-1, 16),
        position: 4,
      },
      {
        title: 'Verify bcrypt password rotation & profile persistence',
        description: 'Test profile name, role, avatar upload, and theme preference persistence across sessions.',
        priority: 'Medium',
        status: 'Completed',
        category: 'API & Data',
        due_date: offsetUtcDateTime(0, 15),
        created_at: offsetUtcDateTime(-1, 9),
        completed_at: offsetUtcDateTime(0, 10),
        position: 5,
      },
    ];

    for (const item of tasksSeed) {
      const [res] = await conn.query(
        `INSERT INTO tasks
          (user_id, category_id, title, description, priority, status, position, due_date, completed_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          categoryIds[item.category],
          item.title,
          item.description,
          item.priority,
          item.status,
          item.position,
          item.due_date,
          item.completed_at,
          item.created_at,
        ]
      );

      await conn.query(
        `INSERT INTO activity_logs (user_id, task_id, action, task_title, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          res.insertId,
          item.status === 'Completed' ? 'completed' : 'created',
          item.title,
          item.status === 'Completed'
            ? `Completed in ${item.category}`
            : `Initialized in ${item.status} · ${item.priority}`,
          item.completed_at || item.created_at,
        ]
      );
    }

    await conn.query(
      `INSERT INTO activity_logs (user_id, task_id, action, task_title, details, created_at)
       VALUES (?, NULL, 'deleted', ?, ?, ?)`,
      [
        userId,
        'Legacy bootstrap template grid',
        'Deleted (Completed · Low)',
        offsetUtcDateTime(-1, 13),
      ]
    );

    await conn.commit();
    return { skipped: false, userId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function seedDemoIfEmpty() {
  const [rows] = await pool.query('SELECT COUNT(*) AS cnt FROM users');
  if ((Number(rows[0]?.cnt) || 0) === 0) {
    await seedDemoAccount();
  }
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  initSchema()
    .then(() => seedDemoAccount({ force: process.argv.includes('--force') }))
    .then((res) => {
      console.log('Seed completed:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
