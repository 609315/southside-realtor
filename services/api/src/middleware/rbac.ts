import type { Request, Response, NextFunction } from "express";

export type UserRole = "admin" | "manager" | "agent";

const rank: Record<UserRole, number> = {
  admin: 3,
  manager: 2,
  agent: 1,
};

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!roles.includes(req.auth.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}

/** Manager or admin */
export function requireManagerPlus(req: Request, res: Response, next: NextFunction) {
  if (!req.auth) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (rank[req.auth.role] < rank.manager) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  return requireRole("admin")(req, res, next);
}
