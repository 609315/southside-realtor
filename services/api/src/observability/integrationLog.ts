import { pool } from "../db/pool.js";

export async function logIntegrationEvent(input: {
  provider: string;
  eventType: string;
  payload: unknown;
}) {
  try {
    await pool.query(
      `INSERT INTO integration_logs (provider, event_type, payload) VALUES ($1,$2,$3::jsonb)`,
      [input.provider, input.eventType, JSON.stringify(input.payload)],
    );
  } catch {
    /* avoid breaking request flow */
  }
}
