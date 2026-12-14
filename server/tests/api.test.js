import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { initSchema } from '../src/db/initSchema.js';
import { pool } from '../src/config/db.js';

let server;
let baseUrl;
const createdEmails = [];

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test.before(async () => {
  await initSchema();
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  for (const email of createdEmails) {
    await pool.query('DELETE FROM users WHERE email = ?', [email]);
  }
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('Full Neon.bit API lifecycle: auth, isolation, categories, tasks, dashboard, profile', async () => {
  // 1. Health
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.database, 'connected');

  // 2. Unauthorized guard
  const unauth = await api('/api/tasks');
  assert.equal(unauth.status, 401);

  // 3. Validation on register
  const suffix = Date.now();
  const emailA = `tester_a_${suffix}@neonbit.test`;
  const emailB = `tester_b_${suffix}@neonbit.test`;
  createdEmails.push(emailA, emailB);

  const mismatch = await api('/api/auth/register', {
    method: 'POST',
    body: {
      full_name: 'Tester Alpha',
      email: emailA,
      password: 'Password1!',
      confirm_password: 'WrongPassword',
    },
  });
  assert.equal(mismatch.status, 400);

  // 4. Register User A & User B
  const regA = await api('/api/auth/register', {
    method: 'POST',
    body: {
      full_name: 'Tester Alpha',
      email: emailA,
      password: 'Password1!',
      confirm_password: 'Password1!',
    },
  });
  assert.equal(regA.status, 201);
  assert.ok(regA.data.token);
  const tokenA = regA.data.token;

  const regB = await api('/api/auth/register', {
    method: 'POST',
    body: {
      full_name: 'Tester Beta',
      email: emailB,
      password: 'Password2!',
      confirm_password: 'Password2!',
    },
  });
  assert.equal(regB.status, 201);
  const tokenB = regB.data.token;

  // 5. Duplicate registration rejected
  const dup = await api('/api/auth/register', {
    method: 'POST',
    body: {
      full_name: 'Tester Alpha Dup',
      email: emailA,
      password: 'Password1!',
      confirm_password: 'Password1!',
    },
  });
  assert.equal(dup.status, 409);

  // 6. Auth /me
  const me = await api('/api/auth/me', { token: tokenA });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, emailA);

  // 7. Categories CRUD
  const catList = await api('/api/categories', { token: tokenA });
  assert.equal(catList.status, 200);
  assert.ok(catList.data.categories.length >= 4);

  const catCreate = await api('/api/categories', {
    method: 'POST',
    token: tokenA,
    body: { name: 'R&D Lab', color: '#C5FF4A' },
  });
  assert.equal(catCreate.status, 201);
  const customCatId = catCreate.data.category.id;

  const catUpdate = await api(`/api/categories/${customCatId}`, {
    method: 'PUT',
    token: tokenA,
    body: { name: 'Motion Lab', color: '#A78BFA' },
  });
  assert.equal(catUpdate.status, 200);
  assert.equal(catUpdate.data.category.name, 'Motion Lab');

  // 8. Tasks CRUD + filtering + sorting
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const task1Res = await api('/api/tasks', {
    method: 'POST',
    token: tokenA,
    body: {
      title: 'Build Anime SVG Logo',
      description: 'Vector stroke draw timeline',
      priority: 'Urgent',
      status: 'To Do',
      category_id: customCatId,
      due_date: yesterday,
    },
  });
  assert.equal(task1Res.status, 201);
  const task1Id = task1Res.data.task.id;

  const task2Res = await api('/api/tasks', {
    method: 'POST',
    token: tokenA,
    body: {
      title: 'Wire Recharts Telemetry',
      description: 'Weekly created vs completed stream',
      priority: 'Medium',
      status: 'In Progress',
      due_date: tomorrow,
    },
  });
  assert.equal(task2Res.status, 201);
  const task2Id = task2Res.data.task.id;

  // Isolation: User B cannot view or mutate User A's task
  const crossGet = await api(`/api/tasks/${task1Id}`, { token: tokenB });
  assert.equal(crossGet.status, 404);
  const crossDel = await api(`/api/tasks/${task1Id}`, { method: 'DELETE', token: tokenB });
  assert.equal(crossDel.status, 404);

  // Search & Filter
  const searchRes = await api('/api/tasks?search=Anime&priority=Urgent', { token: tokenA });
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.data.tasks.length, 1);
  assert.equal(searchRes.data.tasks[0].id, task1Id);

  // Status PATCH (Kanban transition)
  const patchRes = await api(`/api/tasks/${task1Id}/status`, {
    method: 'PATCH',
    token: tokenA,
    body: { status: 'Completed', position: 0 },
  });
  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.data.task.status, 'Completed');
  assert.ok(patchRes.data.task.completed_at);

  // Task PUT edit
  const putRes = await api(`/api/tasks/${task2Id}`, {
    method: 'PUT',
    token: tokenA,
    body: { title: 'Wire Recharts Analytics v2', priority: 'High' },
  });
  assert.equal(putRes.status, 200);
  assert.equal(putRes.data.task.title, 'Wire Recharts Analytics v2');
  assert.equal(putRes.data.task.priority, 'High');

  // Dashboard Stats & Analytics & Recent Activity
  const stats = await api('/api/dashboard/stats', { token: tokenA });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.stats.total, 2);
  assert.equal(stats.data.stats.completed, 1);
  assert.equal(stats.data.stats.in_progress, 1);

  const analytics = await api('/api/dashboard/analytics', { token: tokenA });
  assert.equal(analytics.status, 200);
  assert.equal(analytics.data.analytics.weekly.length, 7);
  assert.equal(analytics.data.analytics.priority_distribution.length, 4);

  // Delete Task 2 & verify deleted log remains
  const delRes = await api(`/api/tasks/${task2Id}`, { method: 'DELETE', token: tokenA });
  assert.equal(delRes.status, 200);

  const activity = await api('/api/dashboard/recent-activity', { token: tokenA });
  assert.equal(activity.status, 200);
  assert.ok(activity.data.activities.some((a) => a.action === 'deleted'));
  assert.ok(activity.data.activities.some((a) => a.action === 'completed'));

  // Delete Category
  const catDel = await api(`/api/categories/${customCatId}`, { method: 'DELETE', token: tokenA });
  assert.equal(catDel.status, 200);

  // Profile & Password change
  const profUpd = await api('/api/users/profile', {
    method: 'PUT',
    token: tokenA,
    body: { full_name: 'Alpha Updated', theme_preference: 'light', notify_digest: true },
  });
  assert.equal(profUpd.status, 200);
  assert.equal(profUpd.data.profile.full_name, 'Alpha Updated');
  assert.equal(profUpd.data.profile.theme_preference, 'light');

  const pwUpd = await api('/api/users/change-password', {
    method: 'PUT',
    token: tokenA,
    body: {
      current_password: 'Password1!',
      new_password: 'NewPassword2!',
      confirm_password: 'NewPassword2!',
    },
  });
  assert.equal(pwUpd.status, 200);

  const loginNew = await api('/api/auth/login', {
    method: 'POST',
    body: { email: emailA, password: 'NewPassword2!' },
  });
  assert.equal(loginNew.status, 200);
  assert.ok(loginNew.data.token);
});
