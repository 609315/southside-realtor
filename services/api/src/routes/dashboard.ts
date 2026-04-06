import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { requireManagerPlus } from "../middleware/rbac.js";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth, requireManagerPlus);

dashboardRouter.get("/performance", async (req, res) => {
  const from =
    typeof req.query.from === "string" ? req.query.from : null;
  const to = typeof req.query.to === "string" ? req.query.to : null;
  if (!from || !to) {
    res.status(400).json({ error: "from and to ISO required" });
    return;
  }
  const { rows: agents } = await pool.query<{ id: string; full_name: string }>(
    `SELECT id, full_name FROM users WHERE role = 'agent'`,
  );
  const out = [];
  for (const a of agents) {
    const leads = await pool.query(
      `SELECT COUNT(*)::int AS c FROM leads WHERE assigned_user_id = $1::uuid AND created_at BETWEEN $2::timestamptz AND $3::timestamptz`,
      [a.id, from, to],
    );
    const tasks = await pool.query(
      `SELECT COUNT(*)::int AS c FROM tasks WHERE assignee_id = $1::uuid AND status = 'done' AND updated_at BETWEEN $2::timestamptz AND $3::timestamptz`,
      [a.id, from, to],
    );
    const att = await pool.query(
      `SELECT COUNT(DISTINCT date_trunc('day', occurred_at AT TIME ZONE 'UTC'))::int AS c
       FROM attendance_logs WHERE user_id = $1::uuid AND event_type = 'clock_in'
         AND occurred_at BETWEEN $2::timestamptz AND $3::timestamptz`,
      [a.id, from, to],
    );
    out.push({
      userId: a.id,
      fullName: a.full_name,
      leadsAssigned: leads.rows[0]?.c ?? 0,
      tasksCompleted: tasks.rows[0]?.c ?? 0,
      attendanceDays: att.rows[0]?.c ?? 0,
    });
  }
  res.json({ period: { from, to }, agents: out });
});
