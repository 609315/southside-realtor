import type { PoolClient } from "pg";
import { pool } from "../db/pool.js";

/**
 * Pick next agent in round-robin from active agents (serializable via transaction).
 */
export async function assignNextAgent(): Promise<string | null> {
  return withTransaction(async (q) => {
    const agents = await q.query<{ id: string }>(
      `SELECT id FROM users WHERE role = 'agent' AND is_active ORDER BY created_at ASC`,
    );
    if (!agents.rowCount || agents.rowCount === 0) return null;
    const list = agents.rows;
    const st = await q.query<{ last_agent_index: number }>(
      `SELECT last_agent_index FROM assignment_state WHERE id = 1 FOR UPDATE`,
    );
    let idx = (st.rows[0]?.last_agent_index ?? -1) + 1;
    if (idx >= list.length) idx = 0;
    const agentId = list[idx]!.id;
    await q.query(`UPDATE assignment_state SET last_agent_index = $1 WHERE id = 1`, [
      idx,
    ]);
    return agentId;
  });
}

export async function withTransaction<T>(
  fn: (c: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const r = await fn(client);
    await client.query("COMMIT");
    return r;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
