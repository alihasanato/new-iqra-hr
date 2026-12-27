import { Router } from "express";
import { db } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
  filterByAccessibleEmployees,
  canAccessEmployee,
} from "../middleware/auth.js";

const router = Router();

// GET /api/attendance
router.get("/", authenticate, (req: AuthenticatedRequest, res) => {
  const { employeeId, date } = req.query;
  let records = filterByAccessibleEmployees(req, db.getAttendance());

  if (employeeId && typeof employeeId === "string") {
    records = records.filter((r) => r.employeeId === employeeId);
  }

  if (date && typeof date === "string") {
    records = records.filter((r) => r.date === date);
  }

  res.json({ attendance: records });
});

// POST /api/attendance - Log attendance
router.post(
  "/",
  authenticate,
  requirePermission("attendance:manage"),
  (req: AuthenticatedRequest, res) => {
    const { employeeId, date, checkIn, checkOut, status, notes } = req.body;

    if (!employeeId || !date || !status) {
      res
        .status(400)
        .json({ error: "employeeId, date, and status are required" });
      return;
    }

    const employee = db.getRawEmployeeById(employeeId);
    if (!employee) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }
    if (!canAccessEmployee(req, employeeId)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }

    // Calculate hours worked if times provided
    let hours = 8;
    if (checkIn && checkOut) {
      const [h1, m1] = checkIn.split(":").map(Number);
      const [h2, m2] = checkOut.split(":").map(Number);
      const diff = h2 * 60 + m2 - (h1 * 60 + m1);
      if (diff > 0) {
        hours = Math.round((diff / 60) * 10) / 10;
      }
    }

    const record = db.addAttendance({
      employeeId,
      employeeName: employee.fullName,
      date,
      checkIn: checkIn || "08:00",
      checkOut: checkOut || "16:00",
      status,
      hoursWorked: hours,
      notes: notes || "",
      recordedBy: req.user!.fullName,
    });

    // Audit log
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "Attendance",
      entityId: record.id,
      details: `Logged ${status} attendance for ${employee.fullName} on ${date}`,
      changes: {
        after: {
          date,
          status,
          checkIn: record.checkIn,
          checkOut: record.checkOut,
          hoursWorked: hours,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.status(201).json({ record });
  },
);

export default router;
