import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { requireManagerPlus } from "../middleware/rbac.js";
import { writeAudit } from "../middleware/audit.js";

export const leadsRouter = Router();
leadsRouter.use(requireAuth);

leadsRouter.get("/", async (req, res) => {
  const status = req.query.status as string | undefined;
  const assignedUserId = req.query.assignedUserId as string | undefined;
  const from = req.query.from as string | undefined;
  const to = req.query.to as string | undefined;
  const conditions: string[] = [];
  const params: unknown[] = [];
  let n = 1;
  if (req.auth!.role === "agent") {
    conditions.push(`assigned_user_id = $${n++}::uuid`);
    params.push(req.auth!.id);
  }
  if (status) {
    conditions.push(`status = $${n++}`);
    params.push(status);
  }
  if (assignedUserId && req.auth!.role !== "agent") {
    conditions.push(`assigned_user_id = $${n++}::uuid`);
    params.push(assignedUserId);
  }
  if (from) {
    conditions.push(`created_at >= $${n++}::timestamptz`);
    params.push(from);
  }
  if (to) {
    conditions.push(`created_at <= $${n++}::timestamptz`);
    params.push(to);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const { rows } = await pool.query(
    `SELECT * FROM leads ${where} ORDER BY created_at DESC LIMIT 500`,
    params,
  );
  res.json(rows);
});

leadsRouter.get("/:id", async (req, res) => {
  const id = req.params.id;
  const { rows } = await pool.query(`SELECT * FROM leads WHERE id = $1::uuid`, [id]);
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (req.auth!.role === "agent" && row.assigned_user_id !== req.auth!.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  res.json(row);
});

const patchLeadSchema = z.object({
  fullName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  status: z
    .enum(["new", "contacted", "qualified", "won", "lost"])
    .optional(),
  projectInterest: z.string().optional(),
});

leadsRouter.patch("/:id", async (req, res) => {
  const parsed = patchLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const id = req.params.id;
  const { rows: existing } = await pool.query(`SELECT * FROM leads WHERE id = $1::uuid`, [
    id,
  ]);
  const old = existing[0];
  if (!old) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (req.auth!.role === "agent" && old.assigned_user_id !== req.auth!.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const b = parsed.data;
  const { rows } = await pool.query(
    `UPDATE leads SET
       full_name = COALESCE($2, full_name),
       phone = COALESCE($3, phone),
       email = COALESCE($4, email),
       status = COALESCE($5, status),
       project_interest = COALESCE($6, project_interest),
       updated_at = now()
     WHERE id = $1::uuid
     RETURNING *`,
    [
      id,
      b.fullName ?? null,
      b.phone ?? null,
      b.email ?? null,
      b.status ?? null,
      b.projectInterest ?? null,
    ],
  );
  const updated = rows[0];
  await writeAudit({
    actorId: req.auth!.id,
    entityType: "lead",
    entityId: id,
    action: "update",
    oldSnapshot: old,
    newSnapshot: updated,
  });
  res.json(updated);
});

const reassignSchema = z.object({ userId: z.string().uuid() });

leadsRouter.post("/:id/reassign", requireManagerPlus, async (req, res) => {
  const parsed = reassignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const id = req.params.id;
  const { rows } = await pool.query(
    `UPDATE leads SET assigned_user_id = $2::uuid, updated_at = now() WHERE id = $1::uuid RETURNING *`,
    [id, parsed.data.userId],
  );
  if (!rows[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(rows[0]);
});
