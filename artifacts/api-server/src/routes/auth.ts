import { Router, type IRouter } from "express";
import { db, accessKeysTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.post("/auth/validate", async (req, res): Promise<void> => {
  const { key } = req.body as { key?: string };
  if (!key) {
    res.status(400).json({ valid: false, error: "Key is required" });
    return;
  }

  const [row] = await db
    .select()
    .from(accessKeysTable)
    .where(and(eq(accessKeysTable.key, key), eq(accessKeysTable.isActive, true)))
    .limit(1);

  if (!row) {
    res.json({ valid: false });
    return;
  }

  if (row.expiresAt && new Date() > row.expiresAt) {
    res.json({ valid: false, reason: "expired" });
    return;
  }

  res.json({
    valid: true,
    type: row.type,
    expiresAt: row.expiresAt,
  });
});

export default router;
