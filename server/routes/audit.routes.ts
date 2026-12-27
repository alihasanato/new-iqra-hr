import { Router } from "express";
import { db } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
  getAccessibleEmployeeIds,
} from "../middleware/auth.js";
import { generateAuditHash } from "../services/crypto.js";

const router = Router();

// GET /api/audit-logs
router.get(
  "/",
  authenticate,
  requirePermission("audit:read"),
  (req: AuthenticatedRequest, res) => {
    const { action, entityType, actorId, search } = req.query;
    let logs = db.getAuditLogs();
    const accessibleIds = getAccessibleEmployeeIds(req);
    if (accessibleIds) {
      const names = new Set(
        db
          .getEmployees()
          .filter((employee) => accessibleIds.has(employee.id))
          .map((employee) => employee.fullName.toLocaleLowerCase()),
      );
      logs = logs.filter(
        (log) =>
          accessibleIds.has(log.entityId) ||
          [...names].some((name) => log.details.toLocaleLowerCase().includes(name)),
      );
    }

    if (action && typeof action === "string") {
      logs = logs.filter((l) => l.action === action);
    }

    if (entityType && typeof entityType === "string") {
      logs = logs.filter((l) => l.entityType === entityType);
    }

    if (actorId && typeof actorId === "string") {
      logs = logs.filter((l) => l.actorId === actorId);
    }

    if (search && typeof search === "string") {
      const q = search.toLowerCase();
      logs = logs.filter(
        (l) =>
          l.details.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          l.entityId.toLowerCase().includes(q),
      );
    }

    res.json({
      logs: logs.slice(0, 100), // Return latest 100
      total: logs.length,
    });
  },
);

// GET /api/audit-logs/verify - Verify tamper-evident cryptographic HMAC integrity
router.get(
  "/verify",
  authenticate,
  requirePermission("audit:read"),
  (req, res) => {
    const logs = db.getAuditLogs();
    let verifiedCount = 0;
    const corruptedIds: string[] = [];

    for (const log of logs) {
      const { integrityHash, ...rest } = log;
      const computed = generateAuditHash(JSON.stringify(rest));
      if (computed === integrityHash) {
        verifiedCount++;
      } else {
        corruptedIds.push(log.id);
      }
    }

    res.json({
      totalAudited: logs.length,
      verifiedCount,
      isTamperFree: corruptedIds.length === 0,
      corruptedIds,
      verifiedAt: new Date().toISOString(),
      algorithm: "HMAC-SHA256 with Hardware-Keyed Salt",
    });
  },
);

export default router;
