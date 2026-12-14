/**
 * Persists an audit trail entry in activity_logs.
 */
export async function logActivity(executor, { userId, taskId = null, action, taskTitle, details = null }) {
  await executor.query(
    `INSERT INTO activity_logs (user_id, task_id, action, task_title, details)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, taskId, action, String(taskTitle).slice(0, 200), details ? String(details).slice(0, 500) : null]
  );
}
