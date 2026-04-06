import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/rbac.js";
import { createMessagingAdapter } from "../integrations/messaging/index.js";
import { config } from "../config.js";
import { writeAudit } from "../middleware/audit.js";

export const campaignsRouter = Router();
campaignsRouter.use(requireAuth);

campaignsRouter.get("/", requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM campaigns ORDER BY created_at DESC LIMIT 200`,
  );
  res.json(rows);
});

const filterSchema = z.object({
  status: z.string().optional(),
  assignedUserId: z.string().uuid().optional(),
  projectInterest: z.string().optional(),
});

const createCampaign = z.object({
  name: z.string().min(1),
  channel: z.enum(["whatsapp", "sms", "both"]),
  filter: filterSchema,
  templateBody: z.string().min(1),
});

async function fetchLeadIds(filter: z.infer<typeof filterSchema>): Promise<
  { id: string; phone: string | null }[]
> {
  const cond: string[] = ["phone IS NOT NULL"];
  const params: unknown[] = [];
  let n = 1;
  if (filter.status) {
    cond.push(`status = $${n++}`);
    params.push(filter.status);
  }
  if (filter.assignedUserId) {
    cond.push(`assigned_user_id = $${n++}::uuid`);
    params.push(filter.assignedUserId);
  }
  if (filter.projectInterest) {
    cond.push(`project_interest ILIKE $${n++}`);
    params.push(`%${filter.projectInterest}%`);
  }
  const { rows } = await pool.query<{ id: string; phone: string | null }>(
    `SELECT id, phone FROM leads WHERE ${cond.join(" AND ")} LIMIT 5000`,
    params,
  );
  return rows;
}

campaignsRouter.post("/", requireAdmin, async (req, res) => {
  const parsed = createCampaign.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const b = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO campaigns (name, channel, filter_json, template_body, status, created_by)
     VALUES ($1,$2,$3::jsonb,$4,'draft',$5::uuid)
     RETURNING *`,
    [
      b.name,
      b.channel,
      JSON.stringify(b.filter),
      b.templateBody,
      req.auth!.id,
    ],
  );
  res.status(201).json(rows[0]);
});

campaignsRouter.post("/:id/queue", requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { rows: camp } = await pool.query(`SELECT * FROM campaigns WHERE id = $1::uuid`, [
    id,
  ]);
  const c = camp[0];
  if (!c) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const filter = filterSchema.parse(c.filter_json ?? {});
  const leads = await fetchLeadIds(filter);
  const channel: string = c.channel;
  let inserted = 0;
  for (const L of leads) {
    if (!L.phone) continue;
    const channels =
      channel === "both" ? (["whatsapp", "sms"] as const) : ([channel] as const);
    for (const ch of channels) {
      const r = await pool.query(
        `INSERT INTO campaign_recipients (campaign_id, lead_id, channel, status)
         VALUES ($1::uuid, $2::uuid, $3, 'pending')
         ON CONFLICT (campaign_id, lead_id, channel) DO NOTHING`,
        [id, L.id, ch],
      );
      inserted += r.rowCount ?? 0;
    }
  }
  res.json({ ok: true, audienceSize: leads.length, recipientsInserted: inserted });
});

campaignsRouter.post("/:id/send", requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { rows: camp } = await pool.query(`SELECT * FROM campaigns WHERE id = $1::uuid`, [
    id,
  ]);
  const c = camp[0];
  if (!c) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const adapter = createMessagingAdapter();
  const { rows: recipients } = await pool.query<{
    id: string;
    lead_id: string;
    channel: string;
    status: string;
  }>(
    `SELECT id, lead_id, channel, status FROM campaign_recipients
     WHERE campaign_id = $1::uuid AND status = 'pending' ORDER BY created_at`,
    [id],
  );
  let sent = 0;
  let failed = 0;
  for (const rec of recipients) {
    const { rows: leadRows } = await pool.query<{ phone: string | null }>(
      `SELECT phone FROM leads WHERE id = $1::uuid`,
      [rec.lead_id],
    );
    const phone = leadRows[0]?.phone;
    if (!phone) {
      await pool.query(
        `UPDATE campaign_recipients SET status = 'failed', error_message = 'no phone' WHERE id = $1::uuid`,
        [rec.id],
      );
      failed++;
      continue;
    }
    await pool.query(
      `UPDATE campaign_recipients SET status = 'sending' WHERE id = $1::uuid`,
      [rec.id],
    );
    const result = await adapter.send({
      to: phone,
      body: c.template_body,
      channel: rec.channel as "whatsapp" | "sms",
    });
    if (result.ok) {
      await pool.query(
        `UPDATE campaign_recipients SET status = 'sent', provider_message_id = $2 WHERE id = $1::uuid`,
        [rec.id, result.providerMessageId ?? null],
      );
      sent++;
    } else {
      await pool.query(
        `UPDATE campaign_recipients SET status = 'failed', error_message = $2 WHERE id = $1::uuid`,
        [rec.id, result.error ?? "error"],
      );
      failed++;
      await pool
        .query(
          `INSERT INTO outbound_jobs (kind, payload, status, last_error)
           VALUES ($1, $2::jsonb, 'pending', $3)`,
          [
            "campaign_message",
            JSON.stringify({
              recipientId: rec.id,
              campaignId: id,
              channel: rec.channel,
            }),
            result.error ?? "send_failed",
          ],
        )
        .catch(() => {});
    }
    await new Promise((r) => setTimeout(r, config.campaignSendDelayMs));
  }
  await pool.query(`UPDATE campaigns SET status = 'sent', updated_at = now() WHERE id = $1::uuid`, [
    id,
  ]);
  await writeAudit({
    actorId: req.auth!.id,
    entityType: "campaign",
    entityId: id,
    action: "send",
    newSnapshot: { sent, failed, total: recipients.length },
  });
  res.json({ ok: true, sent, failed, total: recipients.length });
});
