import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, User } from "../db/database.js";
import {
  generateToken,
  authenticate,
  requirePermission,
  AuthenticatedRequest,
} from "../middleware/auth.js";
import { flattenOrganizationNodes } from "../../src/utils/organizationTree.js";

const router = Router();

function isOrganizationNodeId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    flattenOrganizationNodes(db.getOrganizationNodes()).some(
      (option) => option.id === value,
    )
  );
}

const ROLE_PERMISSIONS = {
  super_admin: [
    "employees:read",
    "employees:write",
    "employees:delete",
    "salary:read_sensitive",
    "salary:write",
    "attendance:manage",
    "audit:read",
    "users:manage",
    "cards:print",
    "assets:manage",
  ],
  department_manager: ["employees:read", "department_payroll:manage"],
  hr_manager: [
    "employees:read",
    "employees:write",
    "employees:delete",
    "attendance:manage",
    "audit:read",
    "cards:print",
    "assets:manage",
  ],
  payroll_officer: [
    "employees:read",
    "salary:read_sensitive",
    "salary:write",
    "attendance:manage",
  ],
  auditor: ["employees:read", "audit:read"],
} as const;

type UserRole = keyof typeof ROLE_PERMISSIONS;

const ALL_PERMISSIONS: Set<string> = new Set(
  Object.values(ROLE_PERMISSIONS).flat(),
);

function isUserRole(role: unknown): role is UserRole {
  return typeof role === "string" && Object.hasOwn(ROLE_PERMISSIONS, role);
}

const publicUser = (user: User) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  fullName: user.fullName,
  employeeId: user.employeeId,
  role: user.role,
  permissions: user.permissions,
  department: user.department,
  isActive: user.isActive,
  lastLogin: user.lastLogin,
  createdAt: user.createdAt,
});

// Login
router.post("/login", (req, res) => {
  const { username, password } = req.body ?? {};
  if (
    typeof username !== "string" ||
    !username.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    res.status(400).json({ error: "Username and password are required" });
    return;
  }

  const loginUsername = username.trim();
  const user = db.getUserByUsername(loginUsername);
  if (!user || !user.isActive) {
    res
      .status(401)
      .json({ error: "Invalid credentials or inactive user account" });
    return;
  }

  const isMatch = bcrypt.compareSync(password, user.passwordHash);
  if (!isMatch) {
    db.logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: "LOGIN",
      entityType: "User",
      entityId: user.id,
      details: `Failed login attempt for user '${loginUsername}'`,
      ipAddress: req.ip || "127.0.0.1",
    });
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  // Update last login
  user.lastLogin = new Date().toISOString();
  db.save();

  const token = generateToken(user);

  db.logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "LOGIN",
    entityType: "User",
    entityId: user.id,
    details: `Successful authenticated session started for user '${user.username}' (${user.role})`,
    ipAddress: req.ip || "127.0.0.1",
  });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      employeeId: user.employeeId,
      role: user.role,
      permissions: user.permissions,
      department: user.department,
      lastLogin: user.lastLogin,
    },
  });
});

// Current user profile
router.get("/me", authenticate, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
      fullName: req.user.fullName,
      employeeId: req.user.employeeId,
      role: req.user.role,
      permissions: req.user.permissions,
      department: req.user.department,
      lastLogin: req.user.lastLogin,
    },
  });
});

// List users (admin only)
router.get(
  "/users",
  authenticate,
  requirePermission("users:manage"),
  (req, res) => {
    const users = db.getUsers().map((user) => publicUser(user));
    res.json({ users });
  },
);

router.post(
  "/users",
  authenticate,
  requirePermission("users:manage"),
  (req: AuthenticatedRequest, res) => {
    const {
      username,
      email,
      fullName,
      employeeId: rawEmployeeId,
      password,
      role: requestedRole,
      department,
      permissions: requestedPermissions,
    } = req.body ?? {};
    const employeeId =
      typeof rawEmployeeId === "string" ? rawEmployeeId.trim() : "";
    if (!employeeId || !db.getRawEmployeeById(employeeId)) {
      res
        .status(400)
        .json({ error: "Select a valid employee for this user account." });
      return;
    }
    if (
      typeof username !== "string" ||
      !/^[a-zA-Z0-9._-]{3,32}$/.test(username.trim()) ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof fullName !== "string" ||
      !fullName.trim() ||
      fullName.trim().length > 120 ||
      typeof password !== "string" ||
      password.length < 10 ||
      password.length > 128 ||
      !isUserRole(requestedRole) ||
      (requestedRole === "department_manager" &&
        !isOrganizationNodeId(department)) ||
      (requestedPermissions !== undefined &&
        (!Array.isArray(requestedPermissions) ||
          requestedPermissions.some(
            (permission: unknown) =>
              typeof permission !== "string" ||
              !ALL_PERMISSIONS.has(permission),
          ) ||
          new Set(requestedPermissions).size !== requestedPermissions.length)) ||
      (department !== undefined &&
        (typeof department !== "string" ||
          department.trim().length > 120 ||
          (requestedRole === "department_manager" &&
            !isOrganizationNodeId(department))))
    ) {
      res.status(400).json({
        error:
          "Provide a valid username, email, full name, role, and password of at least 10 characters.",
      });
      return;
    }

    const cleanUsername = username.trim();
    if (db.getUserByUsername(cleanUsername)) {
      res
        .status(409)
        .json({ error: "A user with this username already exists." });
      return;
    }

    const user = db.addUser({
      username: cleanUsername,
      email: email.trim(),
      fullName: fullName.trim(),
      employeeId,
      passwordHash: bcrypt.hashSync(password, 10),
      role: requestedRole,
      permissions:
        requestedPermissions === undefined
          ? [...ROLE_PERMISSIONS[requestedRole]]
          : [...new Set(requestedPermissions as string[])],
      department:
        requestedRole === "department_manager" ? department.trim() : undefined,
      isActive: true,
    });

    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "User",
      entityId: user.id,
      details: `Created user '${user.username}' with role '${user.role}'.`,
      ipAddress: req.ip || "127.0.0.1",
    });

    res.status(201).json({ user: publicUser(user) });
  },
);

router.patch(
  "/users/:id",
  authenticate,
  requirePermission("users:manage"),
  (req: AuthenticatedRequest, res) => {
    const user = db.getUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    const {
      email,
      fullName,
      employeeId: rawEmployeeId,
      password,
      role: requestedRole,
      isActive,
      department,
      permissions: requestedPermissions,
    } = req.body ?? {};
    const role = isUserRole(requestedRole) ? requestedRole : undefined;
    const resultingRole = role ?? user.role;
    const employeeId =
      typeof rawEmployeeId === "string" ? rawEmployeeId.trim() : "";
    if (
      (email !== undefined &&
        (typeof email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) ||
      (fullName !== undefined &&
        (typeof fullName !== "string" ||
          !fullName.trim() ||
          fullName.trim().length > 120)) ||
      (password !== undefined &&
        (typeof password !== "string" ||
          password.length < 10 ||
          password.length > 128)) ||
      (requestedRole !== undefined && !isUserRole(requestedRole)) ||
      (requestedPermissions !== undefined &&
        (!Array.isArray(requestedPermissions) ||
          requestedPermissions.some(
            (permission: unknown) =>
              typeof permission !== "string" ||
              !ALL_PERMISSIONS.has(permission),
          ) ||
          new Set(requestedPermissions).size !== requestedPermissions.length)) ||
      (rawEmployeeId !== undefined &&
        (typeof rawEmployeeId !== "string" ||
          !employeeId ||
          !db.getRawEmployeeById(employeeId))) ||
      (department !== undefined &&
        (typeof department !== "string" ||
          department.trim().length > 120 ||
          (resultingRole === "department_manager" &&
            !isOrganizationNodeId(department)))) ||
      (resultingRole === "department_manager" &&
        !isOrganizationNodeId(department ?? user.department)) ||
      (isActive !== undefined && typeof isActive !== "boolean") ||
      Object.keys(req.body ?? {}).some(
        (key) =>
          ![
            "email",
            "fullName",
            "employeeId",
            "password",
            "role",
            "isActive",
            "department",
            "permissions",
          ].includes(key),
      )
    ) {
      res.status(400).json({ error: "The user updates are invalid." });
      return;
    }

    if (
      user.id === req.user!.id &&
      (isActive === false || (role !== undefined && role !== user.role))
    ) {
      res.status(400).json({
        error:
          "You cannot deactivate your own account or change your own role.",
      });
      return;
    }

    const losesAdminAccess =
      user.role === "super_admin" &&
      (isActive === false || (role !== undefined && role !== "super_admin"));
    if (
      losesAdminAccess &&
      db
        .getUsers()
        .filter(
          (candidate) => candidate.role === "super_admin" && candidate.isActive,
        ).length <= 1
    ) {
      res.status(400).json({
        error:
          "The last active super administrator cannot be deactivated or demoted.",
      });
      return;
    }

    const updates: {
      email?: string;
      fullName?: string;
      employeeId?: string;
      passwordHash?: string;
      role?: keyof typeof ROLE_PERMISSIONS;
      permissions?: string[];
      department?: string;
      isActive?: boolean;
    } = {};
    if (email !== undefined) updates.email = email.trim();
    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (rawEmployeeId !== undefined) updates.employeeId = employeeId;
    if (password !== undefined)
      updates.passwordHash = bcrypt.hashSync(password, 10);
    if (role !== undefined) {
      updates.role = role;
      updates.permissions =
        requestedPermissions === undefined
          ? [...ROLE_PERMISSIONS[role]]
          : [...new Set(requestedPermissions as string[])];
    } else if (requestedPermissions !== undefined) {
      updates.permissions = [...new Set(requestedPermissions as string[])];
    }
    if (department !== undefined || role === "department_manager") {
      updates.department =
        resultingRole === "department_manager"
          ? (department ?? user.department)?.trim()
          : undefined;
    }
    if (isActive !== undefined) updates.isActive = isActive;

    const updatedUser = db.updateUser(user.id, updates);
    if (!updatedUser) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "User",
      entityId: updatedUser.id,
      details: `Updated user '${updatedUser.username}'.`,
      ipAddress: req.ip || "127.0.0.1",
    });

    res.json({ user: publicUser(updatedUser) });
  },
);

export default router;
