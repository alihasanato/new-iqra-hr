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

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

function vacationDays(startDate: string, endDate: string): number {
  const start = parseDate(startDate)!;
  const end = parseDate(endDate)!;
  return Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

function isActiveRequest(status: string): boolean {
  return status === "Pending" || status === "Approved";
}

function getUsedDays(employeeId: string, year: number, excludingId?: string) {
  return db
    .getVacationRequests()
    .filter(
      (request) =>
        request.employeeId === employeeId &&
        request.year === year &&
        request.id !== excludingId &&
        isActiveRequest(request.status),
    )
    .reduce((total, request) => total + request.days, 0);
}

function overlapsExisting(
  employeeId: string,
  startDate: string,
  endDate: string,
  excludingId?: string,
) {
  return db
    .getVacationRequests()
    .some(
      (request) =>
        request.employeeId === employeeId &&
        request.id !== excludingId &&
        isActiveRequest(request.status) &&
        startDate <= request.endDate &&
        endDate >= request.startDate,
    );
}

router.get(
  "/",
  authenticate,
  requirePermission("attendance:manage"),
  (req: AuthenticatedRequest, res) => {
    res.json({
      requests: filterByAccessibleEmployees(req, db.getVacationRequests()),
    });
  },
);

router.put(
  "/limits/:employeeId",
  authenticate,
  requirePermission("attendance:manage"),
  (req: AuthenticatedRequest, res) => {
    const days = Number(req.body?.annualVacationLimitDays);
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      res
        .status(400)
        .json({
          error: "Annual vacation limit must be a whole number from 0 to 365.",
        });
      return;
    }
    const existingEmployee = db.getRawEmployeeById(req.params.employeeId);
    if (!existingEmployee) {
      res.status(404).json({ error: "Employee not found." });
      return;
    }
    if (!canAccessEmployee(req, existingEmployee.id)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }
    const usageByYear = db
      .getVacationRequests()
      .filter(
        (request) =>
          request.employeeId === existingEmployee.id &&
          isActiveRequest(request.status),
      )
      .reduce(
        (usage, request) => {
          usage[request.year] = (usage[request.year] ?? 0) + request.days;
          return usage;
        },
        {} as Record<number, number>,
      );
    const exceededYear = Object.entries(usageByYear).find(
      ([, used]) => used > days,
    )?.[0];
    if (exceededYear) {
      res.status(400).json({
        error: `Annual limit cannot be lower than already approved or pending vacation days in ${exceededYear}.`,
      });
      return;
    }
    const employee = db.setEmployeeVacationLimit(req.params.employeeId, days);
    if (!employee) {
      res.status(404).json({ error: "Employee not found." });
      return;
    }
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "Employee",
      entityId: employee.id,
      details: `Updated annual vacation allowance for ${employee.fullName} to ${days} days`,
      changes: { after: { annualVacationLimitDays: days } },
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ employeeId: employee.id, annualVacationLimitDays: days });
  },
);

router.post(
  "/",
  authenticate,
  requirePermission("attendance:manage"),
  (req: AuthenticatedRequest, res) => {
    const { employeeId, startDate, endDate, reason } = req.body ?? {};
    const start = parseDate(startDate);
    const end = parseDate(endDate);
    if (
      typeof employeeId !== "string" ||
      !employeeId.trim() ||
      !start ||
      !end ||
      start.getTime() > end.getTime()
    ) {
      res
        .status(400)
        .json({
          error: "A valid employee, start date, and end date are required.",
        });
      return;
    }
    if (start.getUTCFullYear() !== end.getUTCFullYear()) {
      res
        .status(400)
        .json({
          error:
            "A vacation request must start and end within the same calendar year.",
        });
      return;
    }
    if (typeof reason !== "string" || !reason.trim() || reason.length > 500) {
      res
        .status(400)
        .json({
          error:
            "A vacation request reason is required and must not exceed 500 characters.",
        });
      return;
    }
    const employee = db.getRawEmployeeById(employeeId);
    if (!employee) {
      res.status(404).json({ error: "Employee not found." });
      return;
    }
    if (!canAccessEmployee(req, employee.id)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }
    const normalizedEmployeeId = employeeId.trim();
    if (overlapsExisting(normalizedEmployeeId, startDate, endDate)) {
      res
        .status(409)
        .json({
          error: "This vacation overlaps another pending or approved request.",
        });
      return;
    }
    const days = vacationDays(startDate, endDate);
    const year = start.getUTCFullYear();
    const annualLimit = employee.annualVacationLimitDays ?? 21;
    const usedDays = getUsedDays(normalizedEmployeeId, year);
    if (usedDays + days > annualLimit) {
      res.status(400).json({
        error: `Request exceeds the remaining annual vacation allowance of ${Math.max(0, annualLimit - usedDays)} days.`,
        annualLimit,
        usedDays,
        remainingDays: Math.max(0, annualLimit - usedDays),
      });
      return;
    }

    const request = db.addVacationRequest({
      employeeId: normalizedEmployeeId,
      employeeName: employee.fullName,
      startDate,
      endDate,
      days,
      year,
      reason: reason.trim(),
      status: "Pending",
      requestedBy: req.user!.fullName,
    });
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "Attendance",
      entityId: request.id,
      details: `Created a ${days}-day vacation request for ${employee.fullName} (${startDate} to ${endDate})`,
      changes: {
        after: {
          employeeId: normalizedEmployeeId,
          startDate,
          endDate,
          days,
          year,
          status: request.status,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });
    res.status(201).json({ request });
  },
);

router.patch(
  "/:id/status",
  authenticate,
  requirePermission("attendance:manage"),
  (req: AuthenticatedRequest, res) => {
    const { status } = req.body ?? {};
    if (status !== "Approved" && status !== "Rejected") {
      res
        .status(400)
        .json({
          error: "Vacation request status must be Approved or Rejected.",
        });
      return;
    }
    const request = db
      .getVacationRequests()
      .find((record) => record.id === req.params.id);
    if (!request) {
      res.status(404).json({ error: "Vacation request not found." });
      return;
    }
    if (!canAccessEmployee(req, request.employeeId)) {
      res.status(403).json({ error: "This request is outside your employee scope." });
      return;
    }
    if (request.status !== "Pending") {
      res
        .status(409)
        .json({ error: "Only pending vacation requests can be reviewed." });
      return;
    }
    if (status === "Approved") {
      const employee = db.getRawEmployeeById(request.employeeId);
      const annualLimit = employee?.annualVacationLimitDays ?? 21;
      const usedDays = getUsedDays(
        request.employeeId,
        request.year,
        request.id,
      );
      if (usedDays + request.days > annualLimit) {
        res.status(400).json({
          error: `Approval exceeds the employee's remaining annual vacation allowance of ${Math.max(0, annualLimit - usedDays)} days.`,
        });
        return;
      }
    }
    const updated = db.updateVacationRequest(request.id, {
      status,
      reviewedBy: req.user!.fullName,
      reviewedAt: new Date().toISOString(),
    });
    if (!updated) {
      res.status(404).json({ error: "Vacation request not found." });
      return;
    }
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "Attendance",
      entityId: updated.id,
      details: `${status} vacation request for ${updated.employeeName} (${updated.startDate} to ${updated.endDate})`,
      changes: { after: { status, reviewedBy: req.user!.fullName } },
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ request: updated });
  },
);

export default router;
