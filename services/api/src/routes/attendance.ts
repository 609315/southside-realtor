import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { requireManagerPlus } from "../middleware/rbac.js";
import {
  computeDailySegments,
  totalHours,
} from "../services/attendanceHours.js";

export const attendanceRouter = Router();
attendanceRouter.use(requireAuth);

const clockSchema = z.object({
  eventType: z.enum(["clock_in", "clock_out"]),
  latitude: z.number(),
  longitude: z.number(),
  accuracyMeters: z.number().optional(),
});

attendanceRouter.post("/clock", async (req, res) => {
  const parsed = clockSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const userId = req.auth!.id;
  const { eventType, latitude, longitude, accuracyMeters } = parsed.data;

  if (eventType === "clock_in") {
    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const nextDay = new Date(dayStart);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const dup = await pool.query(
      `SELECT 1 FROM attendance_logs
       WHERE user_id = $1::uuid AND event_type = 'clock_in'
         AND occurred_at >= $2 AND occurred_at < $3
       LIMIT 1`,
      [userId, dayStart, nextDay],
    );
    if ((dup.rowCount ?? 0) > 0) {
      res.status(409).json({
        error: "Already clocked in today",
        code: "DUPLICATE_CLOCK_IN",
      });
      return;
    }
  }

  const ins = await pool.query(
    `INSERT INTO attendance_logs (user_id, event_type, latitude, longitude, accuracy_meters, source)
     VALUES ($1::uuid,$2,$3,$4,$5,'mobile')
     RETURNING id, occurred_at`,
    [userId, eventType, latitude, longitude, accuracyMeters ?? null],
  );
  res.status(201).json(ins.rows[0]);
});

function requireRange(q: Record<string, unknown>): { from: string; to: string } | null {
  const from = typeof q.from === "string" ? Date.parse(q.from) : NaN;
  const to = typeof q.to === "string" ? Date.parse(q.to) : NaN;
  if (Number.isNaN(from) || Number.isNaN(to)) return null;
  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
  };
}

attendanceRouter.get("/me", async (req, res) => {
  const range = requireRange(req.query as Record<string, unknown>);
  if (!range) {
    res.status(400).json({ error: "Query from and to (ISO dates) required" });
    return;
  }
  const { from, to } = range;
  const userId = req.auth!.id;
  const { rows } = await pool.query<{
    event_type: string;
    occurred_at: Date;
  }>(
    `SELECT event_type, occurred_at FROM attendance_logs
     WHERE user_id = $1::uuid AND occurred_at >= $2::timestamptz AND occurred_at <= $3::timestamptz
     ORDER BY occurred_at`,
    [userId, from, to],
  );
  const segs = computeDailySegments(rows);
  res.json({
    events: rows,
    segments: segs,
    totalHours: totalHours(segs),
  });
});

attendanceRouter.get("/report", requireManagerPlus, async (req, res) => {
  const range = requireRange(req.query as Record<string, unknown>);
  if (!range) {
    res.status(400).json({ error: "Query from and to (ISO dates) required" });
    return;
  }
  const { from, to } = range;
  const userId = req.query.userId as string | undefined;
  const params: unknown[] = [from, to];
  let filter = "";
  if (userId) {
    filter = ` AND user_id = $3::uuid`;
    params.push(userId);
  }
  const { rows } = await pool.query<{
    user_id: string;
    event_type: string;
    occurred_at: Date;
    full_name: string;
    email: string;
  }>(
    `SELECT a.user_id, a.event_type, a.occurred_at, u.full_name, u.email
     FROM attendance_logs a
     JOIN users u ON u.id = a.user_id
     WHERE a.occurred_at >= $1::timestamptz AND a.occurred_at <= $2::timestamptz ${filter}
     ORDER BY a.user_id, a.occurred_at`,
    params,
  );
  const byUser = new Map<
    string,
    { userId: string; fullName: string; email: string; events: typeof rows }
  >();
  for (const r of rows) {
    const ex =
      byUser.get(r.user_id) ??
      ({
        userId: r.user_id,
        fullName: r.full_name,
        email: r.email,
        events: [],
      } as const);
    if (!byUser.has(r.user_id)) byUser.set(r.user_id, { ...ex, events: [] });
    byUser.get(r.user_id)!.events.push(r);
  }
  const report = [...byUser.values()].map((u) => {
    const ev = u.events.map((e) => ({
      event_type: e.event_type,
      occurred_at: e.occurred_at,
    }));
    const segs = computeDailySegments(ev);
    return {
      userId: u.userId,
      fullName: u.fullName,
      email: u.email,
      totalHours: totalHours(segs),
      segments: segs,
    };
  });
  res.json(report);
});
