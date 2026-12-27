import { Router } from "express";
import { db } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  type AuthenticatedRequest,
  canAccessEmployee,
  getAccessibleEmployeeIds,
} from "../middleware/auth.js";
import type {
  ClearanceApprovalRole,
  ClearanceForm,
} from "@/src/types/index.js";

const router = Router();

const booleanFields = [
  "idReturned",
  "stampReturned",
  "devicesReturned",
  "docsReturned",
  "snsReturned",
  "wpTgGroupsLeft",
  "privacyConsent",
  "numbersEmailsReturned",
  "cashInvoicesReturned",
  "paidOrgDebt",
  "employeeRightsReceived",
] as const;

const signatoryRoles = {
  representative: {
    employeeIdField: "representativeEmployeeId",
    userIdField: "representativeUserId",
    nameField: "representativeName",
  },
  administrativeAffairs: {
    employeeIdField: "administrativeAffairsEmployeeId",
    userIdField: "administrativeAffairsUserId",
    nameField: "administrativeAffairsName",
  },
  accountant: {
    employeeIdField: "accountantEmployeeId",
    userIdField: "accountantUserId",
    nameField: "accountantName",
  },
} as const;

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isApprover(req: AuthenticatedRequest, form: ClearanceForm): boolean {
  return (
    req.user?.role === "super_admin" ||
    req.user?.permissions.includes("employees:write") === true ||
    form.issuerId === req.user?.id ||
    Object.values(signatoryRoles).some(
      ({ userIdField }) => form[userIdField] === req.user?.id,
    )
  );
}

router.get(
  "/options",
  authenticate,
  requirePermission("employees:write"),
  (req: AuthenticatedRequest, res) => {
    const accessibleIds = getAccessibleEmployeeIds(req);
    const activeEmployees = db
      .getEmployees()
      .filter(
        (employee) =>
          employee.status !== "Terminated" &&
          (!accessibleIds || accessibleIds.has(employee.id)),
      )
      .map((employee) => ({
        id: employee.id,
        fullName: employee.fullName,
        workingStartDate: employee.workingStartDate,
      }));
    const activeAccounts = db
      .getUsers()
      .filter((user) => user.isActive && user.employeeId)
      .flatMap((user) => {
        const employee = activeEmployees.find(
          (item) => item.id === user.employeeId,
        );
        return employee
          ? [{ employeeId: employee.id, fullName: employee.fullName }]
          : [];
      });

    res.json({ employees: activeEmployees, signatories: activeAccounts });
  },
);

router.get("/", authenticate, (req: AuthenticatedRequest, res) => {
  const forms = db
    .getClearanceForms()
    .filter(
      (form) =>
        isApprover(req, form) &&
        canAccessEmployee(req, form.employeeId),
    );
  res.json({ forms });
});

router.post(
  "/",
  authenticate,
  requirePermission("employees:write"),
  (req: AuthenticatedRequest, res) => {
    const data = req.body ?? {};
    const employee =
      typeof data.employeeId === "string"
        ? db.getRawEmployeeById(data.employeeId)
        : undefined;
    if (!employee || employee.status === "Terminated") {
      res.status(400).json({ error: "Select an active employee." });
      return;
    }
    if (!canAccessEmployee(req, employee.id)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }

    if (
      !isValidDate(data.workStartDate) ||
      !isValidDate(data.workEndDate) ||
      data.workStartDate > data.workEndDate
    ) {
      res
        .status(400)
        .json({ error: "Provide valid work start and end dates." });
      return;
    }
    if (
      typeof data.droppingReason !== "string" ||
      !data.droppingReason.trim() ||
      data.droppingReason.trim().length > 1000
    ) {
      res.status(400).json({
        error: "Provide a clearance reason of no more than 1000 characters.",
      });
      return;
    }
    if (booleanFields.some((field) => typeof data[field] !== "boolean")) {
      res.status(400).json({ error: "Answer every clearance checklist item." });
      return;
    }

    const selectedSignatories = {} as Record<
      keyof typeof signatoryRoles,
      { employeeId: string; userId: string; name: string }
    >;
    for (const [role, fields] of Object.entries(signatoryRoles) as [
      keyof typeof signatoryRoles,
      (typeof signatoryRoles)[keyof typeof signatoryRoles],
    ][]) {
      const employeeId = data[fields.employeeIdField];
      if (typeof employeeId !== "string" || !employeeId) {
        res.status(400).json({ error: "Select all required approvers." });
        return;
      }
      const employeeApprover = db.getRawEmployeeById(employeeId);
      const account = db
        .getUsers()
        .find(
          (user) =>
            user.isActive && user.employeeId === employeeId && employeeApprover,
        );
      if (!employeeApprover || !account) {
        res.status(400).json({
          error:
            "Each approver must have an active portal account linked to their employee record.",
        });
        return;
      }
      selectedSignatories[role] = {
        employeeId,
        userId: account.id,
        name: employeeApprover.fullName,
      };
    }

    const now = new Date().toISOString();
    const newForm = db.addClearanceForm({
      employeeId: employee.id,
      employeeName: employee.fullName,
      issuerId: req.user!.id,
      issuerName: req.user!.fullName,
      workStartDate: data.workStartDate,
      workEndDate: data.workEndDate,
      droppingReason: data.droppingReason.trim(),
      idReturned: data.idReturned,
      stampReturned: data.stampReturned,
      devicesReturned: data.devicesReturned,
      docsReturned: data.docsReturned,
      snsReturned: data.snsReturned,
      wpTgGroupsLeft: data.wpTgGroupsLeft,
      privacyConsent: data.privacyConsent,
      numbersEmailsReturned: data.numbersEmailsReturned,
      cashInvoicesReturned: data.cashInvoicesReturned,
      paidOrgDebt: data.paidOrgDebt,
      employeeRightsReceived: data.employeeRightsReceived,
      representativeEmployeeId: selectedSignatories.representative.employeeId,
      representativeUserId: selectedSignatories.representative.userId,
      representativeName: selectedSignatories.representative.name,
      administrativeAffairsEmployeeId:
        selectedSignatories.administrativeAffairs.employeeId,
      administrativeAffairsUserId:
        selectedSignatories.administrativeAffairs.userId,
      administrativeAffairsName: selectedSignatories.administrativeAffairs.name,
      accountantEmployeeId: selectedSignatories.accountant.employeeId,
      accountantUserId: selectedSignatories.accountant.userId,
      accountantName: selectedSignatories.accountant.name,
      clearanceDate: now.slice(0, 10),
      approvals: {
        employee: {
          userId: req.user!.id,
          userName: req.user!.fullName,
          approvedAt: now,
          onBehalfOfEmployee: true,
        },
      },
    });

    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "Clearance",
      entityId: newForm.id,
      details: `Created clearance form for '${employee.fullName}'.`,
      ipAddress: req.ip || "127.0.0.1",
    });
    res.status(201).json({ form: newForm });
  },
);

router.post("/:id/approve", authenticate, (req: AuthenticatedRequest, res) => {
  const role = req.body?.role as ClearanceApprovalRole;
  if (
    role !== "representative" &&
    role !== "administrativeAffairs" &&
    role !== "accountant"
  ) {
    res.status(400).json({ error: "Select a valid approval step." });
    return;
  }
  const form = db
    .getClearanceForms()
    .find((record) => record.id === req.params.id);
  if (!form) {
    res.status(404).json({ error: "Clearance form not found." });
    return;
  }
  const assignment = signatoryRoles[role];
  if (
    !req.user ||
    form[assignment.userIdField] !== req.user.id ||
    form[assignment.employeeIdField] !== req.user.employeeId
  ) {
    res.status(403).json({
      error:
        "Only the selected employee's linked account can approve this step.",
    });
    return;
  }
  if (form.approvals[role]) {
    res.status(409).json({ error: "This clearance step is already approved." });
    return;
  }

  const approvedAt = new Date().toISOString();
  const updated = db.approveClearanceForm(form.id, role, {
    userId: req.user.id,
    userName: req.user.fullName,
    approvedAt,
  });
  if (!updated) {
    res.status(404).json({ error: "Clearance form not found." });
    return;
  }
  db.logAudit({
    actorId: req.user.id,
    actorName: req.user.fullName,
    actorRole: req.user.role,
    action: "UPDATE",
    entityType: "Clearance",
    entityId: form.id,
    details: `Approved clearance step '${role}' for '${form.employeeName}'.`,
    ipAddress: req.ip || "127.0.0.1",
  });
  res.json({ form: updated });
});

export default router;
