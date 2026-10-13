import { Router } from 'express';
import { db } from '../db/database.js';
import { authenticate, requirePermission, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/sync/status
router.get('/status', authenticate, (req, res) => {
  const config = db.getSyncConfig();
  res.json({
    ...config,
    databaseType: 'SQLite (Offline Primary) + MongoDB (Cloud Replica)',
    serverTimestamp: new Date().toISOString(),
  });
});

// POST /api/sync/trigger - Execute synchronization
router.post('/trigger', authenticate, requirePermission('system:sync'), (req: AuthenticatedRequest, res) => {
  const config = db.getSyncConfig();
  
  // Set status to syncing
  db.updateSyncConfig({ syncStatus: 'syncing' });

  // Simulate network synchronization with MongoDB Cloud Cluster
  setTimeout(() => {
    db.markSynced();
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'SYNC',
      entityType: 'System',
      entityId: 'MONGO_SYNC_EXEC',
      details: `Initiated bidirectional sync between local SQLite and remote MongoDB cluster (${config.mongoDbName})`,
      changes: {
        after: {
          pendingRecordsReconciled: config.pendingQueueCount,
          lastSyncTimestamp: new Date().toISOString(),
          status: 'idle',
        },
      },
      ipAddress: req.ip || '127.0.0.1',
    });
  }, 800);

  res.json({
    message: 'Synchronization process initiated in background',
    queuedRecords: config.pendingQueueCount,
    targetCluster: config.mongoDbName,
  });
});

// PUT /api/sync/config - Update sync settings
router.put('/config', authenticate, requirePermission('system:sync'), (req: AuthenticatedRequest, res) => {
  const { mongoUri, mongoDbName, autoSync, syncIntervalMinutes } = req.body;
  const updated = db.updateSyncConfig({
    ...(mongoUri ? { mongoUri } : {}),
    ...(mongoDbName ? { mongoDbName } : {}),
    ...(autoSync !== undefined ? { autoSync: Boolean(autoSync) } : {}),
    ...(syncIntervalMinutes ? { syncIntervalMinutes: Number(syncIntervalMinutes) } : {}),
  });

  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: 'UPDATE',
    entityType: 'System',
    entityId: 'SYNC_CONFIG',
    details: 'Updated MongoDB synchronization endpoint configuration',
    changes: {
      after: {
        mongoDbName: updated.mongoDbName,
        autoSync: updated.autoSync,
        syncIntervalMinutes: updated.syncIntervalMinutes,
      },
    },
    ipAddress: req.ip || '127.0.0.1',
  });

  res.json({ config: updated });
});

export default router;
