import { Router } from "express";
import { db, type DepartmentPayrollRow } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import {
  flattenOrganizationNodes,
  getDescendantOrganizationNodeIds,
} from "../../src/utils/organizationTree.js";

const router = Router();

function validPayPeriod(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function normalizeDepartment(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function isFinanceUser(req: AuthenticatedRequest): boolean {
  return (
    req.user?.role === "super_admin" || req.user?.role === "payroll_officer"
  );
}

function isDepartmentManager(req: AuthenticatedRequest): boolean {
  return (
    req.user?.role === "department_manager" || req.user?.role === "super_admin"
  );
}

function departmentEmployees(department: string) {
  const nodes = db.getOrganizationNodes();
  const nodeExists = flattenOrganizationNodes(nodes).some(
    (option) => option.id === department,
  );
  if (!nodeExists) return [];
  const assignedNodeIds = getDescendantOrganizationNodeIds(nodes, [department]);
  return db
    .getEmployees({ decryptSensitive: true })
    .filter(
      (employee) =>
        employee.organizationNodeId !== undefined &&
        assignedNodeIds.has(employee.organizationNodeId) &&
        employee.status !== "Terminated",
    );
}

function baseSalaryNumber(value: string): number | null {
  const salary = Number(value.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(salary) && salary >= 0 ? salary : null;
}

function getAdvanceTotal(employeeId: string, payPeriod: string): number {
  return db
    .getAdvanceRecords()
    .filter(
      (record) =>
        record.employeeId === employeeId && record.payPeriod === payPeriod,
    )
    .reduce((total, record) => total + record.amount, 0);
}

function canAccessSubmission(
  req: AuthenticatedRequest,
  department: string,
): boolean {
  if (isFinanceUser(req)) return true;
  return (
    req.user?.role === "department_manager" &&
    !!req.user.department &&
    normalizeDepartment(req.user.department) === normalizeDepartment(department)
  );
}

router.get("/", authenticate, (req: AuthenticatedRequest, res) => {
  if (!isFinanceUser(req) && req.user?.role !== "department_manager") {
    res.status(403).json({
      error: "You do not have permission to access department payroll.",
    });
    return;
  }
  const payPeriod = req.query.payPeriod;
  if (payPeriod !== undefined && !validPayPeriod(payPeriod)) {
    res.status(400).json({ error: "payPeriod must be a valid YYYY-MM month." });
    return;
  }
  const submissions = db
    .getDepartmentPayrollSubmissions()
    .filter(
      (submission) =>
        (payPeriod === undefined || submission.payPeriod === payPeriod) &&
        canAccessSubmission(req, submission.department),
    );
  const employees =
    req.user?.role === "department_manager" && req.user.department
      ? departmentEmployees(req.user.department).map((employee) => ({
          id: employee.id,
          fullName: employee.fullName,
          jobTitle: employee.jobTitle,
          officeProject: employee.officeProject,
          baseSalary: baseSalaryNumber(employee.baseSalary) ?? 0,
        }))
      : [];
  res.json({ submissions, employees });
});

router.post(
  "/",
  authenticate,
  requirePermission("department_payroll:manage"),
  (req: AuthenticatedRequest, res) => {
    if (!isDepartmentManager(req)) {
      res.status(403).json({
        error:
          "Only a department manager can prepare a department payroll sheet.",
      });
      return;
    }
    const { payPeriod, rows, action } = req.body ?? {};
    const department =
      req.user?.role === "department_manager"
        ? req.user.department
        : req.body?.department;
    if (!validPayPeriod(payPeriod)) {
      res
        .status(400)
        .json({ error: "A valid payPeriod in YYYY-MM format is required." });
      return;
    }
    if (
      typeof department !== "string" ||
      !department.trim() ||
      department.trim().length > 120
    ) {
      res.status(400).json({ error: "A department is required." });
      return;
    }
    if (!Array.isArray(rows) || (action !== "draft" && action !== "submit")) {
      res.status(400).json({
        error: "Provide payroll rows and an action of draft or submit.",
      });
      return;
    }
    const cleanDepartment = department.trim();
    if (
      !flattenOrganizationNodes(db.getOrganizationNodes()).some(
        (option) => option.id === cleanDepartment,
      )
    ) {
      res.status(400).json({ error: "Select a valid organization level." });
      return;
    }
    if (!canAccessSubmission(req, cleanDepartment)) {
      res.status(403).json({
        error: "You can only prepare payroll for your assigned department.",
      });
      return;
    }
    const existing = db.getDepartmentPayrollSubmission(
      cleanDepartment,
      payPeriod,
    );
    if (existing?.status === "Submitted" || existing?.status === "Approved") {
      res.status(409).json({
        error:
          "This monthly payroll sheet has already been sent to finance and is locked.",
      });
      return;
    }

    const employees = departmentEmployees(cleanDepartment);
    const employeesById = new Map(
      employees.map((employee) => [employee.id, employee]),
    );
    const seen = new Set<string>();
    const normalizedRows: DepartmentPayrollRow[] = [];

    for (const [index, row] of rows.entries()) {
      if (
        !row ||
        typeof row.employeeId !== "string" ||
        seen.has(row.employeeId)
      ) {
        res.status(400).json({
          error: `Row ${index + 1} has a missing or duplicate employee.`,
        });
        return;
      }
      const employee = employeesById.get(row.employeeId);
      if (!employee) {
        res.status(400).json({
          error: `Row ${index + 1} refers to an employee outside this department.`,
        });
        return;
      }
      const baseSalary = baseSalaryNumber(employee.baseSalary);
      if (baseSalary === null) {
        res.status(400).json({
          error: `${employee.fullName} has no valid base salary on their employee record.`,
        });
        return;
      }
      const bonus = Number(row.financialBonus);
      const allowance = Number(row.responsibilityAllowance);
      const absence = Number(row.absenceDeduction);
      const other = Number(row.otherDeduction);
      if (
        ![bonus, allowance, absence, other].every(
          (value) => Number.isFinite(value) && value >= 0,
        )
      ) {
        res.status(400).json({
          error: `Row ${index + 1} has an invalid or negative amount.`,
        });
        return;
      }
      if (typeof row.notes !== "string" || row.notes.length > 500) {
        res.status(400).json({
          error: `Row ${index + 1} notes must be no longer than 500 characters.`,
        });
        return;
      }
      seen.add(employee.id);
      const advance = getAdvanceTotal(employee.id, payPeriod);
      normalizedRows.push({
        employeeId: employee.id,
        employeeName: employee.fullName,
        jobTitle: employee.jobTitle,
        officeProject: employee.officeProject,
        baseSalary,
        financialBonus: bonus,
        responsibilityAllowance: allowance,
        absenceDeduction: absence,
        advanceDeduction: advance,
        otherDeduction: other,
        netSalary: baseSalary + bonus + allowance - absence - advance - other,
        notes: row.notes.trim(),
      });
    }

    if (action === "submit") {
      const missingEmployees = employees.filter(
        (employee) => !seen.has(employee.id),
      );
      if (missingEmployees.length) {
        res.status(400).json({
          error: `Cannot submit: ${missingEmployees.length} employee(s) in this department are missing from the payroll sheet.`,
          missingEmployees: missingEmployees.map(
            (employee) => employee.fullName,
          ),
        });
        return;
      }
      if (normalizedRows.some((row) => row.netSalary < 0)) {
        res.status(400).json({
          error: "Cannot submit: a row has deductions greater than its salary.",
        });
        return;
      }
    }

    const submission = db.saveDepartmentPayrollSubmission({
      payPeriod,
      department: cleanDepartment,
      rows: normalizedRows,
      status: action === "submit" ? "Submitted" : "Draft",
      createdBy: existing?.createdBy ?? req.user!.fullName,
      submittedBy: action === "submit" ? req.user!.fullName : undefined,
      submittedAt: action === "submit" ? new Date().toISOString() : undefined,
      reviewedBy: undefined,
      reviewedAt: undefined,
      reviewNotes: undefined,
    });
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: action === "submit" ? "CREATE" : "UPDATE",
      entityType: "Salary",
      entityId: submission.id,
      details: `${action === "submit" ? "Submitted" : "Saved draft"} department payroll for ${cleanDepartment} (${payPeriod})`,
      changes: {
        after: {
          department: cleanDepartment,
          payPeriod,
          status: submission.status,
          rowCount: normalizedRows.length,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });
    res.status(200).json({ submission });
  },
);

router.patch(
  "/:id/review",
  authenticate,
  requirePermission("salary:write"),
  (req: AuthenticatedRequest, res) => {
    if (!isFinanceUser(req)) {
      res.status(403).json({
        error: "Only finance users can approve or reject department payroll.",
      });
      return;
    }
    const { status, reviewNotes } = req.body ?? {};
    if (status !== "Approved" && status !== "Rejected") {
      res
        .status(400)
        .json({ error: "Review status must be Approved or Rejected." });
      return;
    }
    if (
      reviewNotes !== undefined &&
      (typeof reviewNotes !== "string" || reviewNotes.length > 500)
    ) {
      res.status(400).json({
        error: "Review notes must be text no longer than 500 characters.",
      });
      return;
    }
    const submission = db
      .getDepartmentPayrollSubmissions()
      .find((record) => record.id === req.params.id);
    if (!submission) {
      res
        .status(404)
        .json({ error: "Department payroll submission not found." });
      return;
    }
    if (submission.status !== "Submitted") {
      res
        .status(409)
        .json({ error: "Only submitted department payroll can be reviewed." });
      return;
    }
    const updated = db.updateDepartmentPayrollSubmission(submission.id, {
      status,
      reviewedBy: req.user!.fullName,
      reviewedAt: new Date().toISOString(),
      reviewNotes: typeof reviewNotes === "string" ? reviewNotes.trim() : "",
    });
    if (!updated) {
      res
        .status(404)
        .json({ error: "Department payroll submission not found." });
      return;
    }
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "Salary",
      entityId: updated.id,
      details: `${status} department payroll for ${updated.department} (${updated.payPeriod})`,
      changes: { after: { status, reviewNotes: updated.reviewNotes } },
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ submission: updated });
  },
);

export default router;
