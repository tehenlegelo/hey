import { Request, Response, NextFunction } from "express";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "tehenlegelo";

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const password = req.headers["x-admin-password"] as string | undefined;
  if (!password || password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Invalid admin password" });
    return;
  }
  next();
}
