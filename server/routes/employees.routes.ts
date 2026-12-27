import { Router } from "express";
import QRCode from "qrcode";
import crypto from "crypto";
import { db, OrganizationSubProject } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
  getAccessibleEmployeeIds,
  canAccessEmployee,
} from "../middleware/auth.js";
import { calculateWeeklyWorkingHours } from "../../src/utils/workingHours.js";
import {
  parseProjectManagerAssignmentKey,
  projectManagerAssignmentKey,
} from "../../src/utils/projectManagerAssignments.js";

const router = Router();

// Helper to determine if user can see sensitive fields
function canViewSensitive(req: AuthenticatedRequest): boolean {
  if (!req.user) return false;
  return (
    req.user.role === "super_admin" ||
    req.user.role === "payroll_officer" ||
    req.user.permissions.includes("salary:read_sensitive")
  );
}

function validateManagedProjectAssignments(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const assignmentKeys = value.filter(
    (key): key is string => typeof key === "string",
  );
  if (assignmentKeys.length !== value.length) return null;
  const assignments = assignmentKeys.map(parseProjectManagerAssignmentKey);
  if (
    assignments.some(
      (assignment, index) =>
        !assignment ||
        projectManagerAssignmentKey(assignment) !== assignmentKeys[index],
    )
  ) {
    return null;
  }
  if (new Set(assignmentKeys).size !== assignmentKeys.length) return null;
  const projects = db.getProjects();
  const isSubProjectId = (
    subProjectId: string,
    items: OrganizationSubProject[] = [],
  ): boolean =>
    items.some(
      (item) =>
        item.id === subProjectId ||
        isSubProjectId(subProjectId, item.children ?? []),
    );
  return assignments.every((assignment) => {
    if (!assignment) return false;
    const project = projects.find(
      (item) => item.id === assignment.projectId,
    );
    if (!project) return false;
    return (
      assignment.type === "project" ||
      isSubProjectId(assignment.subProjectId, project.subProjects)
    );
  })
    ? assignmentKeys
    : null;
}

function saveManagedProjectAssignments(
  employeeId: string,
  managedProjectAssignments: string[],
): void {
  const selectedAssignments = new Set(managedProjectAssignments);
  const linkedEmployeeIds = new Map(
    db
      .getUsers()
      .filter((user) => user.employeeId)
      .map((user) => [user.id, user.employeeId!]),
  );
  const employeeIdForManager = (managerId: string) =>
    linkedEmployeeIds.get(managerId) || managerId;
  const updateSubProjectAssignments = (
    projectId: string,
    items: OrganizationSubProject[] = [],
  ): { items: OrganizationSubProject[]; changed: boolean } => {
    let changed = false;
    const updatedItems = items.map((item) => {
      const assignmentKey = projectManagerAssignmentKey({
        type: "subproject",
        projectId,
        subProjectId: item.id,
      });
      const managerId = selectedAssignments.has(assignmentKey)
        ? employeeId
        : employeeIdForManager(item.managerId) === employeeId
          ? ""
          : item.managerId;
      const children = updateSubProjectAssignments(
        projectId,
        item.children,
      );
      if (managerId !== item.managerId || children.changed) changed = true;
      return {
        ...item,
        managerId,
        ...(item.children ? { children: children.items } : {}),
      };
    });
    return { items: updatedItems, changed };
  };
  const now = new Date().toISOString();
  const projects = db.getProjects().map((project) => {
    const assignmentKey = projectManagerAssignmentKey({
      type: "project",
      projectId: project.id,
    });
    const mainManagerId = selectedAssignments.has(assignmentKey)
      ? employeeId
      : employeeIdForManager(project.mainManagerId) === employeeId
        ? ""
        : project.mainManagerId;
    const subProjects = updateSubProjectAssignments(
      project.id,
      project.subProjects,
    );
    return mainManagerId === project.mainManagerId && !subProjects.changed
      ? project
      : {
          ...project,
          mainManagerId,
          ...(project.subProjects ? { subProjects: subProjects.items } : {}),
          updatedAt: now,
        };
  });
  db.saveProjects(projects);
}

// GET /api/employees - List employees
router.get("/", authenticate, (req: AuthenticatedRequest, res) => {
  const allowSensitive = canViewSensitive(req);
  const { search, section, employmentType, status } = req.query;
  const rawLimit = req.query.limit;
  let limit: number | undefined;

  if (rawLimit !== undefined) {
    const parsedLimit = typeof rawLimit === "string" ? Number(rawLimit) : NaN;
    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      res
        .status(400)
        .json({ error: "Employee result limit must be between 1 and 100." });
      return;
    }
    limit = parsedLimit;
  }

  let employees = db.getEmployees({ decryptSensitive: allowSensitive });
  const accessibleIds = getAccessibleEmployeeIds(req);
  if (accessibleIds) {
    employees = employees.filter((employee) => accessibleIds.has(employee.id));
  }

  if (search && typeof search === "string") {
    const q = search.toLowerCase();
    employees = employees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.jobTitle.toLowerCase().includes(q) ||
        e.section.toLowerCase().includes(q) ||
        (e.orgEmail || "").toLowerCase().includes(q),
    );
  }

  if (section && typeof section === "string") {
    employees = employees.filter((e) => e.section === section);
  }

  if (employmentType && typeof employmentType === "string") {
    employees = employees.filter((e) => e.employmentType === employmentType);
  }

  if (status && typeof status === "string") {
    employees = employees.filter((e) => e.status === status);
  }

  const total = employees.length;
  if (limit !== undefined) {
    employees = employees
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  res.json({
    employees,
    meta: {
      total,
      returned: employees.length,
      sensitiveFieldsAccessible: allowSensitive,
      userRole: req.user?.role,
    },
  });
});

router.get(
  "/reports",
  authenticate,
  requirePermission("employees:read"),
  (req: AuthenticatedRequest, res) => {
    const from = typeof req.query.from === "string" ? req.query.from : "";
    const to = typeof req.query.to === "string" ? req.query.to : "";
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(from) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(to) ||
      from > to
    ) {
      res.status(400).json({ error: "Provide a valid date range." });
      return;
    }
    const allowSensitive = canViewSensitive(req);
    const accessibleIds = getAccessibleEmployeeIds(req);
    const newEmployees = db
      .getEmployees({ decryptSensitive: allowSensitive })
      .filter((employee) => {
        if (accessibleIds && !accessibleIds.has(employee.id)) return false;
        const registered = (
          employee.createdAt ||
          employee.workingStartDate ||
          ""
        ).slice(0, 10);
        return registered >= from && registered <= to;
      });
    const departedEmployees = db
      .getDepartedEmployees({ decryptSensitive: allowSensitive })
      .filter((employee) => {
        if (accessibleIds && !accessibleIds.has(employee.id)) return false;
        const departed = employee.departureDate || "";
        return departed >= from && departed <= to;
      });
    res.json({ newEmployees, departedEmployees, dateRange: { from, to } });
  },
);

router.get(
  "/reports/general",
  authenticate,
  requirePermission("employees:read"),
  (req: AuthenticatedRequest, res) => {
    const from =
      typeof req.query.from === "string" ? req.query.from : "";
    const to = typeof req.query.to === "string" ? req.query.to : "";
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(from) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(to) ||
      from > to
    ) {
      res.status(400).json({ error: "Provide a valid date range." });
      return;
    }

    const splitFilter = (value: unknown) =>
      typeof value === "string"
        ? value
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : [];
    const employeeIds = splitFilter(req.query.employeeIds);
    const departments = splitFilter(req.query.departments);
    const cities = splitFilter(req.query.cities);

    let employees = db.getEmployees({ decryptSensitive: false });
    const accessibleIds = getAccessibleEmployeeIds(req);
    if (accessibleIds) {
      employees = employees.filter((employee) =>
        accessibleIds.has(employee.id),
      );
    }
    if (employeeIds.length) {
      employees = employees.filter((employee) =>
        employeeIds.includes(employee.id),
      );
    }
    if (departments.length) {
      employees = employees.filter((employee) =>
        departments.includes(employee.section),
      );
    }
    if (cities.length) {
      employees = employees.filter((employee) =>
        cities.includes(employee.city || ""),
      );
    }

    const attendance = db
      .getAttendance()
      .filter((record) => record.date >= from && record.date <= to);
    const approvedVacations = db
      .getVacationRequests()
      .filter(
        (request) =>
          request.status === "Approved" &&
          request.startDate <= to &&
          request.endDate >= from,
      );

    const rows = employees.map((employee) => {
      const employeeAttendance = attendance.filter(
        (record) => record.employeeId === employee.id,
      );
      const presentDays = new Set(
        employeeAttendance
          .filter((record) =>
            ["Present", "Late", "Remote"].includes(record.status),
          )
          .map((record) => record.date),
      ).size;
      const absentDays = new Set(
        employeeAttendance
          .filter((record) => record.status === "Absent")
          .map((record) => record.date),
      ).size;
      const lateDays = employeeAttendance.filter(
        (record) => record.status === "Late",
      ).length;
      const remoteDays = employeeAttendance.filter(
        (record) => record.status === "Remote",
      ).length;
      const leaveDays = approvedVacations
        .filter((request) => request.employeeId === employee.id)
        .reduce((total, request) => {
          const start =
            request.startDate > from ? request.startDate : from;
          const end = request.endDate < to ? request.endDate : to;
          if (start > end) return total;
          const startTime = new Date(`${start}T00:00:00Z`).getTime();
          const endTime = new Date(`${end}T00:00:00Z`).getTime();
          return (
            total +
            Math.floor((endTime - startTime) / 86_400_000) +
            1
          );
        }, 0);
      const totalHours = employeeAttendance.reduce(
        (total, record) => total + (Number(record.hoursWorked) || 0),
        0,
      );

      let scheduledDays = 0;
      const cursor = new Date(`${from}T00:00:00Z`);
      const end = new Date(`${to}T00:00:00Z`);
      while (cursor <= end) {
        const day = cursor.getUTCDay();
        const weeklyWorkingDays = Math.max(
          1,
          Math.min(7, Number(employee.weeklyWorkingDays) || 5),
        );
        const worksOnDay =
          weeklyWorkingDays === 7 ||
          (weeklyWorkingDays === 6
            ? day >= 1 && day <= 6
            : day >= 1 && day <= 5);
        if (worksOnDay) scheduledDays += 1;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }

      const dailyHours =
        scheduledDays > 0
          ? (Number(employee.weeklyWorkingHours) || 0) /
            (Number(employee.weeklyWorkingDays) || 5)
          : 0;
      const expectedHours = Math.round(scheduledDays * dailyHours * 10) / 10;
      const overtimeHours =
        Math.round(Math.max(0, totalHours - expectedHours) * 10) / 10;

      return {
        employeeId: employee.id,
        employeeName: employee.fullName,
        department: employee.section || "",
        city: employee.city || "",
        jobTitle: employee.jobTitle || "",
        status: employee.status,
        scheduledDays,
        presentDays,
        absentDays,
        leaveDays,
        lateDays,
        remoteDays,
        expectedHours,
        totalHours: Math.round(totalHours * 10) / 10,
        overtimeHours,
      };
    });

    res.json({
      rows,
      dateRange: { from, to },
      filters: { employeeIds, departments, cities },
    });
  },
);

router.patch(
  "/:id/departure",
  authenticate,
  requirePermission("employees:write"),
  (req: AuthenticatedRequest, res) => {
    const employee = db.getRawEmployeeById(req.params.id);
    const date = req.body?.departureDate;
    if (!employee) {
      res.status(404).json({ error: "Employee not found." });
      return;
    }
    if (!canAccessEmployee(req, employee.id)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(`${date}T00:00:00Z`))
    ) {
      res.status(400).json({ error: "Provide a valid departure date." });
      return;
    }
    db.archiveDepartedEmployee(employee, date);
    db.deleteEmployee(employee.id);
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "Employee",
      entityId: employee.id,
      details: `Marked employee '${employee.fullName}' as departed on ${date}`,
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ success: true, departureDate: date });
  },
);

// GET /api/employees/:id - Single employee
router.get("/:id", authenticate, (req: AuthenticatedRequest, res) => {
  const allowSensitive = canViewSensitive(req);
  const employee = db.getEmployeeById(req.params.id, {
    decryptSensitive: allowSensitive,
  });

  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }

  res.json({ employee, sensitiveFieldsAccessible: allowSensitive });
});

// GET /api/employees/:id/qr - QR Code image & verification payload (publicly verifiable)
router.get("/:id/qr", async (req, res) => {
  const employee = db.getEmployeeById(req.params.id, {
    decryptSensitive: false,
  });
  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }

  try {
    const verificationPayload = JSON.stringify({
      org: "IQRA HR Portal",
      empId: employee.id,
      name: employee.fullName,
      role: employee.jobTitle,
      section: employee.section,
      token: employee.qrCodeToken,
      issued: employee.workingStartDate,
      vUrl: `/verify?id=${employee.id}&token=${employee.qrCodeToken}`,
    });

    const qrDataUrl = await QRCode.toDataURL(verificationPayload, {
      errorCorrectionLevel: "H",
      margin: 1,
      width: 320,
      color: {
        dark: "#0077B6", // IQRA primary cyan/deep cerulean
        light: "#FFFFFF",
      },
    });

    res.json({
      qrCodeDataUrl: qrDataUrl,
      verificationPayload: JSON.parse(verificationPayload),
      employeeId: employee.id,
      fullName: employee.fullName,
    });
  } catch (err) {
    console.error("QR generation error:", err);
    res.status(500).json({ error: "Failed to generate verification QR code" });
  }
});

// POST /api/employees/verify-qr - Verify QR token
router.post("/verify-qr", (req, res) => {
  const { empId, token } = req.body;
  if (!empId || !token) {
    res
      .status(400)
      .json({ valid: false, error: "Missing employee ID or token" });
    return;
  }

  const rawEmp = db.getRawEmployeeById(empId);
  if (!rawEmp) {
    res
      .status(404)
      .json({ valid: false, error: "Employee record does not exist" });
    return;
  }

  const isValid = rawEmp.qrCodeToken === token;
  res.json({
    valid: isValid,
    status: rawEmp.status,
    employee: {
      id: rawEmp.id,
      fullName: rawEmp.fullName,
      jobTitle: rawEmp.jobTitle,
      section: rawEmp.section,
      officeProject: rawEmp.officeProject,
      workingPlace: rawEmp.workingPlace,
      employmentType: rawEmp.employmentType,
      workingStartDate: rawEmp.workingStartDate,
      status: rawEmp.status,
    },
    verifiedAt: new Date().toISOString(),
  });
});

// POST /api/employees - Create employee
router.post(
  "/",
  authenticate,
  requirePermission("employees:write"),
  (req: AuthenticatedRequest, res) => {
    const data = req.body;
    let managedProjectAssignments: string[] | undefined;
    if (
      Object.prototype.hasOwnProperty.call(data, "managedProjectAssignments")
    ) {
      const validatedAssignments = validateManagedProjectAssignments(
        data.managedProjectAssignments,
      );
      if (!validatedAssignments) {
        res
          .status(400)
          .json({ error: "Select valid project manager assignments." });
        return;
      }
      managedProjectAssignments = validatedAssignments;
    }

    if (!data.fullName || !data.jobTitle) {
      res
        .status(400)
        .json({ error: "Full name and Job title are required fields." });
      return;
    }

    const annualVacationLimitDays =
      data.annualVacationLimitDays === undefined
        ? 21
        : Number(data.annualVacationLimitDays);
    if (
      !Number.isInteger(annualVacationLimitDays) ||
      annualVacationLimitDays < 0 ||
      annualVacationLimitDays > 365
    ) {
      res
        .status(400)
        .json({ error: "Annual vacation days must be between 0 and 365." });
      return;
    }

    if (data.subProjectId) {
      const project = db
        .getProjects()
        .find((item) => item.id === data.projectId);
      const isProjectLevelId = (
        items: OrganizationSubProject[] = [],
      ): boolean =>
        items.some(
          (item) =>
            item.id === data.subProjectId || isProjectLevelId(item.children),
        );
      if (!project || !isProjectLevelId(project.subProjects)) {
        res
          .status(400)
          .json({
            error: "Select a sub-project that belongs to the selected project.",
          });
        return;
      }
    }

    const qrToken = `IQRA-VERIFY-${crypto.randomBytes(6).toString("hex")}`;

    const weeklyWorkingDays = Number(data.weeklyWorkingDays) || 5;
    const workingHours = data.workingHours || "08:00 - 16:00";
    const newEmployee = db.addEmployee({
      fullName: data.fullName,
      personalEmail: data.personalEmail || "",
      orgEmail: data.orgEmail || "",
      phone: data.phone || "",
      gender: data.gender || "Male",
      birthPlace: data.birthPlace || "",
      birthDate: data.birthDate || "",
      currentResidence: data.currentResidence || "",
      maritalStatus: data.maritalStatus || "Single",
      weeklyWorkingDays,
      weeklyWorkingHours: calculateWeeklyWorkingHours(
        weeklyWorkingDays,
        workingHours,
      ),
      annualVacationLimitDays,
      workingHours,
      idNumber: data.idNumber || "",
      workingStartDate:
        data.workingStartDate || new Date().toISOString().split("T")[0],
      section: data.section || "General Operations",
      countryId: data.countryId || undefined,
      country: data.country || "",
      cityId: data.cityId || undefined,
      officeId: data.officeId || undefined,
      projectId: data.projectId || undefined,
      subProjectId: data.subProjectId || undefined,
      isManager: Boolean(data.isManager),
      officeProject: data.officeProject || "Central HQ",
      workingPlace: data.workingPlace || "HQ Campus",
      officeLocation: data.officeLocation || "Main Building",
      jobTitle: data.jobTitle,
      employmentType: data.employmentType || "Permanent",
      academicDegree: data.academicDegree || "Bachelor Degree",
      certificateIssuer: data.certificateIssuer || "",
      certificateFile: data.certificateFile || "",
      collegeDepartment: data.collegeDepartment || "",
      skills: data.skills || "",
      englishLevel: Number(data.englishLevel) || 3,
      baseSalary: data.baseSalary || "$3,000",
      resumeFile: data.resumeFile || "",
      jobDuties: data.jobDuties || "",
      avatarUrl: data.avatarUrl || "",
      status: data.status || "Active",
      qrCodeToken: qrToken,
    });
    if (managedProjectAssignments) {
      saveManagedProjectAssignments(newEmployee.id, managedProjectAssignments);
    }

    // Audit log
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "Employee",
      entityId: newEmployee.id,
      details: `Created new employee record for '${newEmployee.fullName}' (${newEmployee.jobTitle})${
        managedProjectAssignments
          ? ` and assigned ${managedProjectAssignments.length} project manager roles`
          : ""
      }`,
      changes: {
        after: {
          id: newEmployee.id,
          fullName: newEmployee.fullName,
          jobTitle: newEmployee.jobTitle,
          section: newEmployee.section,
          employmentType: newEmployee.employmentType,
          workingStartDate: newEmployee.workingStartDate,
          ...(managedProjectAssignments ? { managedProjectAssignments } : {}),
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    const allowSensitive = canViewSensitive(req);
    res.status(201).json({
      employee: db.getEmployeeById(newEmployee.id, {
        decryptSensitive: allowSensitive,
      }),
    });
  },
);

// PUT /api/employees/:id - Update employee
router.put(
  "/:id",
  authenticate,
  requirePermission("employees:write"),
  (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const existingRaw = db.getRawEmployeeById(id);

    if (!existingRaw) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }
    if (!canAccessEmployee(req, id)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }

    const updates = req.body;
    let managedProjectAssignments: string[] | undefined;
    if (
      Object.prototype.hasOwnProperty.call(updates, "managedProjectAssignments")
    ) {
      const validatedAssignments = validateManagedProjectAssignments(
        updates.managedProjectAssignments,
      );
      if (!validatedAssignments) {
        res
          .status(400)
          .json({ error: "Select valid project manager assignments." });
        return;
      }
      managedProjectAssignments = validatedAssignments;
      delete updates.managedProjectAssignments;
    }
    if (
      updates.weeklyWorkingDays !== undefined ||
      updates.workingHours !== undefined
    ) {
      const weeklyWorkingDays =
        updates.weeklyWorkingDays !== undefined
          ? Number(updates.weeklyWorkingDays)
          : existingRaw.weeklyWorkingDays;
      const workingHours =
        updates.workingHours !== undefined
          ? String(updates.workingHours)
          : existingRaw.workingHours;
      updates.weeklyWorkingHours = calculateWeeklyWorkingHours(
        weeklyWorkingDays,
        workingHours,
      );
    }
    if (
      updates.isManager !== undefined &&
      typeof updates.isManager !== "boolean"
    ) {
      res.status(400).json({ error: "Manager status must be a boolean." });
      return;
    }
    if (updates.subProjectId === "") updates.subProjectId = undefined;
    const projectId = updates.projectId ?? existingRaw.projectId;
    const subProjectId =
      updates.subProjectId === undefined &&
      updates.projectId !== undefined &&
      updates.projectId !== existingRaw.projectId
        ? undefined
        : (updates.subProjectId ?? existingRaw.subProjectId);
    if (subProjectId) {
      const project = db.getProjects().find((item) => item.id === projectId);
      const hasSubProjectId = (items: OrganizationSubProject[] = []): boolean =>
        items.some(
          (item) => item.id === subProjectId || hasSubProjectId(item.children),
        );
      if (!project || !hasSubProjectId(project.subProjects)) {
        res
          .status(400)
          .json({
            error: "Select a sub-project that belongs to the selected project.",
          });
        return;
      }
      updates.subProjectId = subProjectId;
    } else if (
      updates.subProjectId !== undefined ||
      updates.projectId !== undefined
    ) {
      updates.subProjectId = undefined;
    }
    if (updates.annualVacationLimitDays !== undefined) {
      const annualVacationLimitDays = Number(updates.annualVacationLimitDays);
      if (
        !Number.isInteger(annualVacationLimitDays) ||
        annualVacationLimitDays < 0 ||
        annualVacationLimitDays > 365
      ) {
        res
          .status(400)
          .json({ error: "Annual vacation days must be between 0 and 365." });
        return;
      }
      updates.annualVacationLimitDays = annualVacationLimitDays;
    }
    const allowSensitive = canViewSensitive(req);

    if (!allowSensitive) {
      delete updates.personalEmail;
      delete updates.idNumber;
    }

    // If user lacks permission to write salary, do not allow changing baseSalary
    if (
      updates.baseSalary !== undefined &&
      !req.user!.permissions.includes("salary:write") &&
      req.user!.role !== "super_admin" &&
      req.user!.role !== "payroll_officer"
    ) {
      delete updates.baseSalary;
    }

    const updated = db.updateEmployee(id, updates);
    if (!updated) {
      res.status(500).json({ error: "Failed to update employee" });
      return;
    }
    if (managedProjectAssignments) {
      saveManagedProjectAssignments(id, managedProjectAssignments);
    }

    if (updated.status === "Terminated") {
      const departureDate =
        typeof updates.departureDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(updates.departureDate)
          ? updates.departureDate
          : new Date().toISOString().slice(0, 10);
      db.archiveDepartedEmployee(updated, departureDate);
    }

    // Record audit log
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "Employee",
      entityId: id,
      details: `Updated employee record for '${updated.fullName}'${
        managedProjectAssignments
          ? ` and assigned ${managedProjectAssignments.length} project manager roles`
          : ""
      }`,
      changes: {
        before: {
          fullName: existingRaw.fullName,
          jobTitle: existingRaw.jobTitle,
          section: existingRaw.section,
          status: existingRaw.status,
        },
        after: {
          fullName: updated.fullName,
          jobTitle: updated.jobTitle,
          section: updated.section,
          status: updated.status,
          ...(managedProjectAssignments
            ? { managedProjectAssignments }
            : {}),
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.json({
      employee: db.getEmployeeById(id, { decryptSensitive: allowSensitive }),
    });
  },
);

// DELETE /api/employees/:id - Delete employee
router.delete(
  "/:id",
  authenticate,
  requirePermission("employees:delete"),
  (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const existing = db.getEmployeeById(id, { decryptSensitive: false });

    if (!existing) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }
    if (!canAccessEmployee(req, id)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }

    const success = db.deleteEmployee(id);
    if (!success) {
      res.status(500).json({ error: "Failed to delete employee" });
      return;
    }

    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "DELETE",
      entityType: "Employee",
      entityId: id,
      details: `Deleted employee record '${existing.fullName}' (ID: ${id})`,
      changes: {
        before: {
          id,
          fullName: existing.fullName,
          jobTitle: existing.jobTitle,
          section: existing.section,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.json({
      success: true,
      message: `Employee ${id} deleted successfully.`,
    });
  },
);

export default router;
