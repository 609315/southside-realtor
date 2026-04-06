import type { Request, Response, NextFunction } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { config } from "../config.js";
import type { UserRole } from "./rbac.js";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing bearer token" });
    return;
  }
  const token = h.slice(7);
  try {
    const payload = jwt.verify(token, config.jwtSecret) as {
      sub: string;
      email: string;
      role: UserRole;
    };
    req.auth = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

export function signToken(user: { id: string; email: string; role: UserRole }) {
  return jwt.sign(
    { email: user.email, role: user.role },
    config.jwtSecret,
    {
      subject: user.id,
      expiresIn: config.jwtExpiresIn as SignOptions["expiresIn"],
    },
  );
}
