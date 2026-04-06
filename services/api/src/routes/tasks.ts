import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";

export const tasksRouter = Router();
tasksRouter.use(requireAuth);

tasksRouter.get("/", async (req, res) => {
  const assigneeId =
    req.auth!.role === "agent"
      ? req.auth!.id
      : (req.query.assigneeId as string | undefined);
  const status = req.query.status as string | undefined;
  const cond: string[] = [];
  const params: unknown[] = [];
  let n = 1;
  if (assigneeId) {
    cond.push(`t.assignee_id = $${n++}::uuid`);
    params.push(assigneeId);
  }
  if (status) {
    cond.push(`t.status = $${n++}`);
    params.push(status);
  }
  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";
  const { rows } = await pool.query(
    `SELECT t.* FROM tasks t ${where} ORDER BY t.created_at DESC LIMIT 500`,
    params,
  );
  res.json(rows);
});

const createTask = z.object({
  leadId: z.string().uuid(),
  title: z.string().min(1),
  dueAt: z.string().optional(),
  assigneeId: z.string().uuid().optional(),
});

tasksRouter.post("/", async (req, res) => {
  const parsed = createTask.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  let assignee = parsed.data.assigneeId ?? req.auth!.id;
  if (req.auth!.role === "agent") assignee = req.auth!.id;
  const { rows } = await pool.query(
    `INSERT INTO tasks (lead_id, assignee_id, title, due_at, status)
     VALUES ($1::uuid,$2::uuid,$3,$4::timestamptz,'pending')
     RETURNING *`,
    [
      parsed.data.leadId,
      assignee,
      parsed.data.title,
      parsed.data.dueAt ?? null,
    ],
  );
  res.status(201).json(rows[0]);
});

const patchTask = z.object({
  status: z
    .enum(["pending", "in_progress", "done", "cancelled"])
    .optional(),
  title: z.string().optional(),
  dueAt: z.string().nullable().optional(),
});

tasksRouter.patch("/:id", async (req, res) => {
  const parsed = patchTask.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const id = req.params.id;
  const { rows: cur } = await pool.query(`SELECT * FROM tasks WHERE id = $1::uuid`, [
    id,
  ]);
  const t = cur[0];
  if (!t) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (req.auth!.role === "agent" && t.assignee_id !== req.auth!.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const b = parsed.data;
  const status = b.status ?? t.status;
  const title = b.title ?? t.title;
  const dueAt =
    b.dueAt !== undefined ? b.dueAt : t.due_at;
  const { rows } = await pool.query(
    `UPDATE tasks SET status = $2, title = $3, due_at = $4::timestamptz, updated_at = now()
     WHERE id = $1::uuid RETURNING *`,
    [id, status, title, dueAt],
  );
  res.json(rows[0]);
});
