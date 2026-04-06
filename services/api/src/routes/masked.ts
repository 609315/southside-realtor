import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import type { UserRole } from "../middleware/rbac.js";
import { createVoiceAdapter } from "../integrations/voice/index.js";
import { requireManagerPlus } from "../middleware/rbac.js";

export const maskedRouter = Router();
maskedRouter.use(requireAuth);

const bindSchema = z.object({
  leadId: z.string().uuid(),
  customerPhone: z.string().min(5),
});

maskedRouter.post("/bindings", async (req, res) => {
  const parsed = bindSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const agentId = req.auth!.id;
  const { leadId, customerPhone } = parsed.data;
  const { rows: lead } = await pool.query(`SELECT * FROM leads WHERE id = $1::uuid`, [
    leadId,
  ]);
  if (!lead[0]) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }
  if (req.auth!.role === "agent" && lead[0].assigned_user_id !== agentId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const voice = createVoiceAdapter();
  const binding = await voice.createBinding({
    leadId,
    agentId,
    customerPhone,
  });
  const { rows } = await pool.query(
    `INSERT INTO masked_bindings (lead_id, agent_id, customer_phone, virtual_number, provider)
     VALUES ($1::uuid,$2::uuid,$3,$4,$5)
     ON CONFLICT (lead_id, customer_phone) DO UPDATE SET
       virtual_number = EXCLUDED.virtual_number,
       agent_id = EXCLUDED.agent_id,
       provider = EXCLUDED.provider
     RETURNING *`,
    [leadId, agentId, customerPhone, binding.virtualNumber, binding.provider],
  );
  res.status(201).json(rows[0]);
});

maskedRouter.get("/bindings", async (req, res) => {
  const role = req.auth!.role as UserRole;
  let querySql =
    `SELECT * FROM masked_bindings`;
  const params: unknown[] = [];
  if (role === "agent") {
    querySql += ` WHERE agent_id = $1::uuid ORDER BY created_at DESC`;
    params.push(req.auth!.id);
  } else {
    const agentId = req.query.agentId as string | undefined;
    if (agentId) {
      querySql += ` WHERE agent_id = $1::uuid ORDER BY created_at DESC`;
      params.push(agentId);
    } else {
      querySql += ` ORDER BY created_at DESC LIMIT 500`;
    }
  }
  const { rows } = await pool.query(querySql, params);
  res.json(rows);
});
