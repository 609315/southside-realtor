import express from "express";
import cors from "cors";
import helmet from "helmet";
import pino from "pino";
import pinoHttp from "pino-http";
import { config } from "./config.js";
import { authRouter } from "./routes/auth.js";
import { usersRouter } from "./routes/users.js";
import { attendanceRouter } from "./routes/attendance.js";
import { leadsRouter } from "./routes/leads.js";
import { tasksRouter } from "./routes/tasks.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { campaignsRouter } from "./routes/campaigns.js";
import { maskedRouter } from "./routes/masked.js";
import { projectsRouter } from "./routes/projects.js";
import { metaWebhookRouter } from "./routes/metaWebhook.js";

const logger = pino({ level: config.nodeEnv === "production" ? "info" : "debug" });

export function createApp() {
  const app = express();
  app.use(
    cors({
      origin:
        config.corsOrigin === "*"
          ? true
          : config.corsOrigin.split(",").map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(helmet());
  app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "southside-api" });
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/attendance", attendanceRouter);
  app.use("/api/v1/leads", leadsRouter);
  app.use("/api/v1/tasks", tasksRouter);
  app.use("/api/v1/dashboard", dashboardRouter);
  app.use("/api/v1/campaigns", campaignsRouter);
  app.use("/api/v1/masked", maskedRouter);
  app.use("/api/v1/projects", projectsRouter);
  app.use("/api/v1/integrations/meta", metaWebhookRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
