import { Router } from "express";
import { config } from "../config.js";
import { pool } from "../db/pool.js";
import { normalizeMetaLeadPayload } from "../integrations/meta/normalizeLead.js";
import { assignNextAgent } from "../services/assignment.js";
import { logIntegrationEvent } from "../observability/integrationLog.js";

export const metaWebhookRouter = Router();

metaWebhookRouter.post("/leads", async (req, res) => {
  const secret = req.headers["x-webhook-secret"];
  if (secret !== config.metaWebhookSecret) {
    res.status(401).json({ error: "Invalid webhook secret" });
    return;
  }
  try {
    const norm = normalizeMetaLeadPayload(req.body);
    const dup = await pool.query<{ id: string }>(
      `SELECT id FROM leads WHERE source = 'meta' AND external_id = $1`,
      [norm.externalId],
    );
    if (dup.rows[0]) {
      await logIntegrationEvent({
        provider: "meta",
        eventType: "lead_duplicate",
        payload: { externalId: norm.externalId, leadId: dup.rows[0].id },
      });
      res.json({ ok: true, duplicate: true, leadId: dup.rows[0].id });
      return;
    }
    const agentId = await assignNextAgent();
    const ins = await pool.query<{ id: string }>(
      `INSERT INTO leads (external_id, source, full_name, phone, email, project_interest, assigned_user_id, raw_payload, status)
       VALUES ($1,'meta',$2,$3,$4,$5,$6,$7::jsonb,'new')
       ON CONFLICT (source, external_id) DO NOTHING
       RETURNING id`,
      [
        norm.externalId,
        norm.fullName,
        norm.phone,
        norm.email,
        norm.projectInterest,
        agentId,
        JSON.stringify(norm.raw),
      ],
    );
    let leadId = ins.rows[0]?.id;
    if (!leadId) {
      const again = await pool.query<{ id: string }>(
        `SELECT id FROM leads WHERE source = 'meta' AND external_id = $1`,
        [norm.externalId],
      );
      leadId = again.rows[0]?.id;
      if (!leadId) {
        res.status(500).json({ error: "Insert race: lead not found" });
        return;
      }
      res.json({ ok: true, duplicate: true, leadId });
      return;
    }
    await pool.query(
      `INSERT INTO lead_events (lead_id, type, payload) VALUES ($1::uuid,'ingested',$2::jsonb)`,
      [leadId, JSON.stringify({ externalId: norm.externalId })],
    );
    if (agentId) {
      await pool.query(
        `INSERT INTO tasks (lead_id, assignee_id, title, status)
         VALUES ($1::uuid, $2::uuid, $3, 'pending')`,
        [leadId, agentId, "Initial follow-up"],
      );
    }
    await logIntegrationEvent({
      provider: "meta",
      eventType: "lead_ingested",
      payload: { leadId },
    });
    res.status(201).json({ ok: true, leadId });
  } catch (e: unknown) {
    console.error(e);
    await logIntegrationEvent({
      provider: "meta",
      eventType: "lead_error",
      payload: { error: String(e) },
    });
    res.status(400).json({ error: "Ingestion failed", detail: String(e) });
  }
});
