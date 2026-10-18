import { Router } from "express";
import { MongoClient } from "mongodb";
import { db, type SyncRecord } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();
const COLLECTION_NAME = "iqra_hr_sync_records";

// GET /api/sync/status
router.get("/status", authenticate, (_req, res) => {
  const config = db.getSyncConfig();
  res.json({
    ...config,
    databaseType: "Local JSON database + MongoDB cloud sync",
    serverTimestamp: new Date().toISOString(),
  });
});

// POST /api/sync/trigger - Synchronize local records with MongoDB
router.post(
  "/trigger",
  authenticate,
  requirePermission("system:sync"),
  async (req: AuthenticatedRequest, res) => {
    const config = db.getSyncConfig();
    if (!config.mongoUri.trim() || !config.mongoDbName.trim()) {
      res.status(400).json({
        error: "Configure a MongoDB connection URI and database name first.",
      });
      return;
    }
    if (config.syncStatus === "syncing") {
      res
        .status(409)
        .json({ error: "A synchronization is already in progress." });
      return;
    }

    db.updateSyncConfig({ syncStatus: "syncing" });
    let client: MongoClient | undefined;

    try {
      client = new MongoClient(config.mongoUri.trim(), {
        serverSelectionTimeoutMS: 10000,
      });
      await client.connect();
      const collection = client
        .db(config.mongoDbName.trim())
        .collection<SyncRecord>(COLLECTION_NAME);
      const cloudRecords = await collection.find({}).toArray();

      db.mergeSyncRecords(cloudRecords);
      const mergedRecords = db.getSyncRecords();
      for (let offset = 0; offset < mergedRecords.length; offset += 500) {
        const batch = mergedRecords.slice(offset, offset + 500);
        if (batch.length > 0) {
          await collection.bulkWrite(
            batch.map((record) => ({
              replaceOne: {
                filter: { _id: record._id },
                replacement: record,
                upsert: true,
              },
            })),
            { ordered: false },
          );
        }
      }

      db.markSynced();
      db.logAudit({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: "SYNC",
        entityType: "System",
        entityId: "MONGO_SYNC_EXEC",
        details: `Synchronized ${mergedRecords.length} records with MongoDB database ${config.mongoDbName}`,
        changes: {
          after: {
            synchronizedRecords: mergedRecords.length,
            lastSyncTimestamp: new Date().toISOString(),
            status: "idle",
          },
        },
        ipAddress: req.ip || "127.0.0.1",
      });

      res.json({
        message: "Synchronization completed.",
        synchronizedRecords: mergedRecords.length,
        targetDatabase: config.mongoDbName,
        collection: COLLECTION_NAME,
      });
    } catch (error) {
      db.updateSyncConfig({ syncStatus: "error" });
      console.error("MongoDB synchronization failed:", error);
      res.status(502).json({
        error:
          "MongoDB synchronization failed. Check the connection URI, network access, database permissions, and server logs.",
      });
    } finally {
      if (client) {
        try {
          await client.close();
        } catch (error) {
          console.error("Failed to close MongoDB connection:", error);
        }
      }
    }
  },
);

// PUT /api/sync/config - Update sync settings
router.put(
  "/config",
  authenticate,
  requirePermission("system:sync"),
  (req: AuthenticatedRequest, res) => {
    const { mongoUri, mongoDbName, autoSync, syncIntervalMinutes } = req.body;
    if (
      (mongoUri !== undefined && typeof mongoUri !== "string") ||
      (mongoDbName !== undefined &&
        (typeof mongoDbName !== "string" || !mongoDbName.trim())) ||
      (syncIntervalMinutes !== undefined &&
        (!Number.isInteger(Number(syncIntervalMinutes)) ||
          Number(syncIntervalMinutes) < 1 ||
          Number(syncIntervalMinutes) > 60))
    ) {
      res
        .status(400)
        .json({ error: "Invalid MongoDB synchronization settings." });
      return;
    }

    const updated = db.updateSyncConfig({
      ...(typeof mongoUri === "string" ? { mongoUri: mongoUri.trim() } : {}),
      ...(typeof mongoDbName === "string"
        ? { mongoDbName: mongoDbName.trim() }
        : {}),
      ...(autoSync !== undefined ? { autoSync: Boolean(autoSync) } : {}),
      ...(syncIntervalMinutes !== undefined
        ? { syncIntervalMinutes: Number(syncIntervalMinutes) }
        : {}),
    });

    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "System",
      entityId: "SYNC_CONFIG",
      details: "Updated MongoDB synchronization endpoint configuration",
      changes: {
        after: {
          mongoDbName: updated.mongoDbName,
          autoSync: updated.autoSync,
          syncIntervalMinutes: updated.syncIntervalMinutes,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.json({ config: updated });
  },
);

export default router;
