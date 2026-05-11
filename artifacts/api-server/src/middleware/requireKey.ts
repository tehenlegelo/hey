import { Request, Response, NextFunction } from "express";
import { db, accessKeysTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

export async function requireKey(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers["authorization"];
  const directKey = req.headers["x-access-key"] as string | undefined;

  let key: string | null = null;

  if (authHeader?.startsWith("Bearer ")) {
    key = authHeader.slice(7).trim();
  } else if (directKey) {
    key = directKey.trim();
  }

  if (!key) {
    res.status(401).json({ error: "Access key required" });
    return;
  }

  const [row] = await db
    .select()
    .from(accessKeysTable)
    .where(and(eq(accessKeysTable.key, key), eq(accessKeysTable.isActive, true)))
    .limit(1);

  if (!row) {
    res.status(401).json({ error: "Invalid or inactive access key" });
    return;
  }

  if (row.expiresAt && new Date() > row.expiresAt) {
    res.status(401).json({ error: "Access key has expired" });
    return;
  }

  // Increment usage count in the background — don't block the request
  db.update(accessKeysTable)
    .set({
      usageCount: sql`${accessKeysTable.usageCount} + 1`,
      lastUsedAt: new Date(),
    })
    .where(eq(accessKeysTable.id, row.id))
    .catch(() => {/* ignore */});

  next();
}
