import { Router, type IRouter } from "express";
import { db, accessKeysTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "../middleware/requireAdmin";
import crypto from "crypto";

const router: IRouter = Router();

router.use(requireAdmin);

router.get("/admin/keys", async (_req, res): Promise<void> => {
  const keys = await db
    .select()
    .from(accessKeysTable)
    .orderBy(desc(accessKeysTable.createdAt));
  res.json(keys);
});

router.post("/admin/keys", async (req, res): Promise<void> => {
  const { type, label } = req.body as { type?: string; label?: string };

  if (type !== "temporary" && type !== "master") {
    res.status(400).json({ error: "type must be 'temporary' or 'master'" });
    return;
  }

  const key = crypto.randomBytes(20).toString("hex");
  const expiresAt = type === "temporary" ? new Date(Date.now() + 12 * 60 * 60 * 1000) : null;

  const [created] = await db
    .insert(accessKeysTable)
    .values({ key, type, label: label ?? null, expiresAt, isActive: true })
    .returning();

  res.status(201).json(created);
});

router.delete("/admin/keys/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  await db
    .update(accessKeysTable)
    .set({ isActive: false })
    .where(eq(accessKeysTable.id, id));

  res.sendStatus(204);
});

router.delete("/admin/keys/:id/permanent", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  await db.delete(accessKeysTable).where(eq(accessKeysTable.id, id));
  res.sendStatus(204);
});

export default router;
