import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { config } from "../config.js";
import { signToken, requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/rbac.js";
import type { UserRole } from "../middleware/rbac.js";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
  role: z.enum(["admin", "manager", "agent"]).optional(),
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { email, password } = parsed.data;
  const u = await pool.query<{
    id: string;
    email: string;
    password_hash: string;
    full_name: string;
    role: UserRole;
    is_active: boolean;
  }>(
    `SELECT id, email, password_hash, full_name, role, is_active FROM users WHERE email = $1`,
    [email.toLowerCase()],
  );
  const row = u.rows[0];
  if (!row || !row.is_active) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const ok = await bcrypt.compare(password, row.password_hash);
  if (!ok) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const accessToken = signToken({
    id: row.id,
    email: row.email,
    role: row.role,
  });
  res.json({
    accessToken,
    user: {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role,
      isActive: row.is_active,
    },
  });
});

authRouter.post("/register", requireAuth, requireAdmin, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { email, password, fullName, role } = parsed.data;
  const r = (role ?? "agent") as UserRole;
  const hash = await bcrypt.hash(password, 10);
  try {
    const ins = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ($1,$2,$3,$4)
       RETURNING id`,
      [email.toLowerCase(), hash, fullName, r],
    );
    const id = ins.rows[0]!.id;
    res.status(201).json({
      id,
      email: email.toLowerCase(),
      fullName,
      role: r,
    });
  } catch (e: unknown) {
    const err = e as { code?: string };
    if (err.code === "23505") {
      res.status(409).json({ error: "Email already exists" });
      return;
    }
    throw e;
  }
});
