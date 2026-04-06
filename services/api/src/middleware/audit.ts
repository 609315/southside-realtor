import { pool } from "../db/pool.js";

export async function writeAudit(input: {
  actorId: string | null;
  entityType: string;
  entityId: string;
  action: string;
  oldSnapshot?: unknown;
  newSnapshot?: unknown;
}) {
  await pool.query(
    `INSERT INTO audit_logs (actor_id, entity_type, entity_id, action, old_snapshot, new_snapshot)
     VALUES ($1,$2,$3::uuid,$4,$5::jsonb,$6::jsonb)`,
    [
      input.actorId,
      input.entityType,
      input.entityId,
      input.action,
      JSON.stringify(input.oldSnapshot ?? null),
      JSON.stringify(input.newSnapshot ?? null),
    ],
  );
}
