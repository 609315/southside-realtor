import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/rbac.js";

export const projectsRouter = Router();
projectsRouter.use(requireAuth);

projectsRouter.get("/", async (_req, res) => {
  const { rows } = await pool.query(`SELECT * FROM projects ORDER BY name`);
  res.json(rows);
});

projectsRouter.get("/:id/units", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM project_units WHERE project_id = $1::uuid ORDER BY code`,
    [req.params.id],
  );
  res.json(rows);
});

const projectBody = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  region: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

projectsRouter.post("/", requireAdmin, async (req, res) => {
  const parsed = projectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const b = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO projects (name, slug, region, metadata)
     VALUES ($1,$2,$3,$4::jsonb) RETURNING *`,
    [b.name, b.slug, b.region ?? null, JSON.stringify(b.metadata ?? {})],
  );
  res.status(201).json(rows[0]);
});

projectsRouter.patch("/:id", requireAdmin, async (req, res) => {
  const parsed = projectBody.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const b = parsed.data;
  const { rows } = await pool.query(
    `UPDATE projects SET
       name = COALESCE($2, name),
       slug = COALESCE($3, slug),
       region = COALESCE($4, region),
       metadata = COALESCE($5::jsonb, metadata),
       updated_at = now()
     WHERE id = $1::uuid RETURNING *`,
    [
      req.params.id,
      b.name ?? null,
      b.slug ?? null,
      b.region ?? null,
      b.metadata !== undefined ? JSON.stringify(b.metadata) : null,
    ],
  );
  if (!rows[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(rows[0]);
});

const unitBody = z.object({
  code: z.string().min(1),
  status: z.enum(["available", "held", "sold"]),
  priceAmount: z.number(),
  currency: z.string().optional(),
  availableFrom: z.string().optional(),
  availableTo: z.string().optional(),
});

projectsRouter.post("/:id/units", requireAdmin, async (req, res) => {
  const parsed = unitBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const b = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO project_units (project_id, code, status, price_amount, currency, available_from, available_to)
     VALUES ($1::uuid,$2,$3,$4,$5,$6::date,$7::date) RETURNING *`,
    [
      req.params.id,
      b.code,
      b.status,
      b.priceAmount,
      b.currency ?? "INR",
      b.availableFrom ?? null,
      b.availableTo ?? null,
    ],
  );
  res.status(201).json(rows[0]);
});

const patchUnit = unitBody.partial();

projectsRouter.patch("/units/:unitId", requireAdmin, async (req, res) => {
  const parsed = patchUnit.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const b = parsed.data;
  const { rows } = await pool.query(
    `UPDATE project_units SET
       code = COALESCE($2, code),
       status = COALESCE($3, status),
       price_amount = COALESCE($4, price_amount),
       currency = COALESCE($5, currency),
       available_from = COALESCE($6::date, available_from),
       available_to = COALESCE($7::date, available_to),
       updated_at = now()
     WHERE id = $1::uuid RETURNING *`,
    [
      req.params.unitId,
      b.code ?? null,
      b.status ?? null,
      b.priceAmount ?? null,
      b.currency ?? null,
      b.availableFrom ?? null,
      b.availableTo ?? null,
    ],
  );
  if (!rows[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(rows[0]);
});
