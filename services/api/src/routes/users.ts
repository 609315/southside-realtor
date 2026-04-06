import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/rbac.js";
import type { UserRole } from "../middleware/rbac.js";

export const usersRouter = Router();

usersRouter.use(requireAuth, requireAdmin);

usersRouter.get("/", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, email, full_name, role, is_active, created_at FROM users ORDER BY created_at`,
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      email: r.email,
      fullName: r.full_name,
      role: r.role,
      isActive: r.is_active,
      createdAt: r.created_at,
    })),
  );
});

const patchSchema = z.object({
  fullName: z.string().min(1).optional(),
  role: z.enum(["admin", "manager", "agent"]).optional(),
  isActive: z.boolean().optional(),
});

usersRouter.patch("/:id", async (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const id = req.params.id;
  const b = parsed.data;
  const { rows } = await pool.query<{
    id: string;
    email: string;
    full_name: string;
    role: UserRole;
    is_active: boolean;
  }>(
    `UPDATE users SET
       full_name = COALESCE($2, full_name),
       role = COALESCE($3, role),
       is_active = COALESCE($4, is_active),
       updated_at = now()
     WHERE id = $1::uuid
     RETURNING id, email, full_name, role, is_active`,
    [id, b.fullName ?? null, b.role ?? null, b.isActive ?? null],
  );
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    isActive: row.is_active,
  });
});
