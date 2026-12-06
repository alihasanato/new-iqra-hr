import { Router } from "express";
import { db } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();

function normalizePayPeriod(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const numericMonth = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (numericMonth) {
    const month = Number(numericMonth[2]);
    return month >= 1 && month <= 12 ? trimmed : null;
  }

  const namedMonth = /^([a-z]+)\s+(\d{4})$/i.exec(trimmed);
  if (!namedMonth) return null;
  const monthNames = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ];
  const month = monthNames.indexOf(namedMonth[1].toLowerCase());
  return month === -1
    ? null
    : `${namedMonth[2]}-${String(month + 1).padStart(2, "0")}`;
}

function getEmployeeBaseSalary(employeeId: string): number | null {
  const employee = db.getEmployeeById(employeeId, { decryptSensitive: true });
  if (!employee) return null;
  const salary = Number(employee.baseSalary.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(salary) && salary > 0 ? salary : null;
}

function getMonthlyAdvanceTotal(employeeId: string, payPeriod: string): number {
  return db
    .getAdvanceRecords()
    .filter(
      (record) =>
        record.employeeId === employeeId &&
        normalizePayPeriod(record.payPeriod) === payPeriod,
    )
    .reduce((total, record) => total + record.amount, 0);
}

// GET /api/salaries - List salary records
router.get("/", authenticate, (req: AuthenticatedRequest, res) => {
  const isAuthorized =
    req.user?.role === "super_admin" ||
    req.user?.role === "payroll_officer" ||
    req.user?.permissions.includes("salary:read_sensitive");

  if (!isAuthorized) {
    res.status(403).json({
      error:
        "Restricted: You do not have permission to view salary and compensation ledgers.",
      userRole: req.user?.role,
    });
    return;
  }

  const { employeeId, payPeriod, fromPeriod, toPeriod } = req.query;
  const hasPeriodRange = fromPeriod !== undefined || toPeriod !== undefined;
  const periodRange =
    typeof fromPeriod === "string" && typeof toPeriod === "string"
      ? { from: fromPeriod, to: toPeriod }
      : null;
  if (
    hasPeriodRange &&
    (!periodRange ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(periodRange.from) ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(periodRange.to) ||
      periodRange.from > periodRange.to)
  ) {
    res.status(400).json({
      error: "Provide a valid fromPeriod and toPeriod range in YYYY-MM format.",
    });
    return;
  }

  let salaries = db.getSalaries();

  if (employeeId && typeof employeeId === "string") {
    salaries = salaries.filter((s) => s.employeeId === employeeId);
  }

  if (payPeriod && typeof payPeriod === "string") {
    salaries = salaries.filter((s) => s.payPeriod === payPeriod);
  }

  if (periodRange) {
    salaries = salaries.filter((salary) => {
      const period = normalizePayPeriod(salary.payPeriod);
      return (
        period !== null &&
        period >= periodRange.from &&
        period <= periodRange.to
      );
    });
  }

  res.json({ salaries });
});

router.get("/settings", authenticate, (req: AuthenticatedRequest, res) => {
  const isAuthorized =
    req.user?.role === "super_admin" ||
    req.user?.role === "payroll_officer" ||
    req.user?.permissions.includes("salary:read_sensitive");
  if (!isAuthorized) {
    res
      .status(403)
      .json({ error: "You do not have permission to view payroll settings." });
    return;
  }
  res.json({ settings: db.getPayrollSettings() });
});

router.put(
  "/settings",
  authenticate,
  requirePermission("salary:write"),
  (req, res) => {
    const percentage = Number(req.body?.advanceLimitPercentage);
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      res
        .status(400)
        .json({ error: "Advance limit percentage must be between 0 and 100." });
      return;
    }
    const advanceTotals = new Map<
      string,
      { employeeId: string; payPeriod: string; total: number }
    >();
    for (const advance of db.getAdvanceRecords()) {
      const payPeriod = normalizePayPeriod(advance.payPeriod);
      if (!payPeriod) continue;
      const key = `${advance.employeeId}:${payPeriod}`;
      const entry = advanceTotals.get(key) ?? {
        employeeId: advance.employeeId,
        payPeriod,
        total: 0,
      };
      entry.total += advance.amount;
      advanceTotals.set(key, entry);
    }
    for (const entry of advanceTotals.values()) {
      const baseSalary = getEmployeeBaseSalary(entry.employeeId);
      const limit =
        baseSalary === null ? null : (baseSalary * percentage) / 100;
      if (
        limit !== null &&
        entry.total > limit + Number.EPSILON * Math.max(1, limit)
      ) {
        res.status(409).json({
          error: `The new limit would be lower than recorded advances for ${entry.employeeId} in ${entry.payPeriod}.`,
        });
        return;
      }
    }
    const settings = db.updatePayrollSettings({
      advanceLimitPercentage: percentage,
    });
    res.json({ settings });
  },
);

router.get("/advances", authenticate, (req: AuthenticatedRequest, res) => {
  const isAuthorized =
    req.user?.role === "super_admin" ||
    req.user?.role === "payroll_officer" ||
    req.user?.permissions.includes("salary:read_sensitive");
  if (!isAuthorized) {
    res
      .status(403)
      .json({ error: "You do not have permission to view salary advances." });
    return;
  }
  const employeeId =
    typeof req.query.employeeId === "string" ? req.query.employeeId : "";
  const payPeriod = normalizePayPeriod(req.query.payPeriod);
  if (!employeeId || !payPeriod) {
    res
      .status(400)
      .json({
        error: "employeeId and a valid payPeriod (YYYY-MM) are required.",
      });
    return;
  }

  const baseSalary = getEmployeeBaseSalary(employeeId);
  if (baseSalary === null) {
    res
      .status(404)
      .json({ error: "Employee not found or has no valid base salary." });
    return;
  }
  const { advanceLimitPercentage } = db.getPayrollSettings();
  const limit = (baseSalary * advanceLimitPercentage) / 100;
  const total = getMonthlyAdvanceTotal(employeeId, payPeriod);
  const advances = db
    .getAdvanceRecords()
    .filter(
      (record) =>
        record.employeeId === employeeId &&
        normalizePayPeriod(record.payPeriod) === payPeriod,
    );
  res.json({
    payPeriod,
    baseSalary,
    advanceLimitPercentage,
    limit,
    total,
    remaining: Math.max(0, limit - total),
    advances,
  });
});

router.post(
  "/advances",
  authenticate,
  requirePermission("salary:write"),
  (req: AuthenticatedRequest, res) => {
    const {
      employeeId,
      payPeriod: rawPayPeriod,
      amount,
      notes,
    } = req.body ?? {};
    const payPeriod = normalizePayPeriod(rawPayPeriod);
    const advanceAmount = Number(amount);
    if (typeof employeeId !== "string" || !employeeId.trim() || !payPeriod) {
      res
        .status(400)
        .json({
          error: "employeeId and a valid payPeriod (YYYY-MM) are required.",
        });
      return;
    }
    if (!Number.isFinite(advanceAmount) || advanceAmount <= 0) {
      res
        .status(400)
        .json({ error: "Advance amount must be greater than zero." });
      return;
    }
    const employee = db.getEmployeeById(employeeId, { decryptSensitive: true });
    if (!employee) {
      res.status(404).json({ error: "Employee not found." });
      return;
    }
    const baseSalary = getEmployeeBaseSalary(employeeId);
    if (baseSalary === null) {
      res
        .status(400)
        .json({
          error:
            "Employee must have a valid base salary before recording an advance.",
        });
      return;
    }
    if (
      db
        .getSalaries()
        .some(
          (record) =>
            record.employeeId === employeeId &&
            normalizePayPeriod(record.payPeriod) === payPeriod,
        )
    ) {
      res
        .status(409)
        .json({
          error:
            "An advance cannot be recorded after the salary voucher for this month has been generated.",
        });
      return;
    }
    const employeeSection = db.getRawEmployeeById(employeeId)?.section;
    const payrollSubmission = employeeSection
      ? db.getDepartmentPayrollSubmission(employeeSection, payPeriod)
      : undefined;
    if (
      payrollSubmission?.status === "Submitted" ||
      payrollSubmission?.status === "Approved"
    ) {
      res
        .status(409)
        .json({
          error:
            "Advances are locked after the department payroll is submitted. Ask finance to reject it if changes are needed.",
        });
      return;
    }
    if (
      typeof notes !== "undefined" &&
      (typeof notes !== "string" || notes.length > 300)
    ) {
      res
        .status(400)
        .json({
          error: "Advance notes must be text no longer than 300 characters.",
        });
      return;
    }

    const { advanceLimitPercentage } = db.getPayrollSettings();
    const limit = (baseSalary * advanceLimitPercentage) / 100;
    const total = getMonthlyAdvanceTotal(employeeId, payPeriod);
    if (total + advanceAmount > limit + Number.EPSILON * Math.max(1, limit)) {
      res.status(400).json({
        error: `Advance exceeds the remaining monthly limit of ${Math.max(0, limit - total).toFixed(2)}.`,
        limit,
        total,
        remaining: Math.max(0, limit - total),
      });
      return;
    }

    const advance = db.addAdvanceRecord({
      employeeId,
      employeeName: employee.fullName,
      payPeriod,
      amount: advanceAmount,
      notes: typeof notes === "string" ? notes.trim() : "",
      recordedBy: req.user!.fullName,
    });
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "Salary",
      entityId: advance.id,
      details: `Recorded advance of ${advanceAmount} for ${employee.fullName} (${payPeriod})`,
      changes: { after: { employeeId, payPeriod, amount: advanceAmount } },
      ipAddress: req.ip || "127.0.0.1",
    });
    res
      .status(201)
      .json({
        advance,
        total: total + advanceAmount,
        limit,
        remaining: Math.max(0, limit - total - advanceAmount),
      });
  },
);

// POST /api/salaries - Add salary compensation entry
router.post(
  "/",
  authenticate,
  requirePermission("salary:write"),
  (req: AuthenticatedRequest, res) => {
    const { employeeId, payPeriod, currency, paymentStatus, notes } = req.body;

    const normalizedPayPeriod = normalizePayPeriod(payPeriod);
    if (
      typeof employeeId !== "string" ||
      !employeeId.trim() ||
      !normalizedPayPeriod
    ) {
      res
        .status(400)
        .json({
          error: "employeeId and a valid payPeriod (YYYY-MM) are required.",
        });
      return;
    }

    const employee = db.getEmployeeById(employeeId, { decryptSensitive: true });
    if (!employee) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }
    if (
      db
        .getSalaries()
        .some(
          (record) =>
            record.employeeId === employeeId &&
            normalizePayPeriod(record.payPeriod) === normalizedPayPeriod,
        )
    ) {
      res
        .status(409)
        .json({
          error: "A salary voucher already exists for this employee and month.",
        });
      return;
    }

    const submission = db.getDepartmentPayrollSubmission(
      employee.section,
      normalizedPayPeriod,
    );
    if (!submission || submission.status !== "Approved") {
      res
        .status(409)
        .json({
          error:
            "A finance-approved department payroll sheet is required before generating this employee’s voucher.",
        });
      return;
    }
    const approvedRow = submission.rows.find(
      (row) => row.employeeId === employeeId,
    );
    if (!approvedRow || !approvedRow.employeeName.trim()) {
      res
        .status(409)
        .json({
          error:
            "This employee is not included by name in the approved department payroll sheet.",
        });
      return;
    }

    const base = approvedRow.baseSalary;
    const finBonus = approvedRow.financialBonus;
    const respAllow = approvedRow.responsibilityAllowance;
    const absDed = approvedRow.absenceDeduction;
    const otherDed = approvedRow.otherDeduction;
    const advDed = getMonthlyAdvanceTotal(employeeId, normalizedPayPeriod);
    if (Math.abs(advDed - approvedRow.advanceDeduction) > 0.005) {
      res
        .status(409)
        .json({
          error:
            "Recorded advances changed after payroll approval. Resubmit the department payroll sheet before creating vouchers.",
        });
      return;
    }
    const { advanceLimitPercentage } = db.getPayrollSettings();
    const advanceLimit = (base * advanceLimitPercentage) / 100;
    if (advDed > advanceLimit + Number.EPSILON * Math.max(1, advanceLimit)) {
      res
        .status(400)
        .json({
          error:
            "Recorded advances exceed the current monthly limit. Adjust the limit or correct the advance records before generating the voucher.",
        });
      return;
    }
    const net = base + finBonus + respAllow - absDed - advDed - otherDed;
    if (net < 0) {
      res
        .status(400)
        .json({ error: "Deductions cannot exceed the total salary." });
      return;
    }
    const allow = finBonus + respAllow;
    const ded = absDed + advDed + otherDed;

    const newRecord = db.addSalaryRecord({
      employeeId,
      employeeName: employee.fullName,
      payPeriod: normalizedPayPeriod,
      baseSalary: base,
      financialBonus: finBonus,
      responsibilityAllowance: respAllow,
      absenceDeduction: absDed,
      advanceDeduction: advDed,
      otherDeduction: otherDed,
      total: net,
      allowances: allow,
      deductions: ded,
      netSalary: net,
      currency:
        typeof currency === "string" && currency.trim()
          ? currency.trim()
          : "USD",
      paymentStatus:
        paymentStatus === "Paid" || paymentStatus === "Processing"
          ? paymentStatus
          : "Pending",
      paymentDate:
        paymentStatus === "Paid"
          ? new Date().toISOString().split("T")[0]
          : undefined,
      notes:
        typeof notes === "string" && notes.trim()
          ? notes.trim()
          : approvedRow.notes,
      approvedBy: req.user!.fullName,
    });

    // Audit log
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "Salary",
      entityId: newRecord.id,
      details: `Generated payroll record for ${employee.fullName} (${payPeriod}) - Base: ${base}, Bonus: ${finBonus}, Allowance: ${respAllow}, AbsDed: ${absDed}, AdvDed: ${advDed}, Total: ${newRecord.currency} ${net}`,
      changes: {
        after: {
          employeeId,
          payPeriod,
          baseSalary: base,
          financialBonus: finBonus,
          responsibilityAllowance: respAllow,
          absenceDeduction: absDed,
          advanceDeduction: advDed,
          otherDeduction: otherDed,
          total: net,
          netSalary: net,
          paymentStatus: newRecord.paymentStatus,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.status(201).json({ salary: newRecord });
  },
);

export default router;
