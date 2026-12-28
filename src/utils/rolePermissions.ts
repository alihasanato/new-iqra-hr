import type { Role } from "../types/index.js";

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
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
    "department_payroll:manage",
  ],
  department_manager: [
    "employees:read",
    "attendance:manage",
    "department_payroll:manage",
  ],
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
};

export const PERMISSION_OPTIONS = [
  ["employees:read", "permission.employees_read"],
  ["employees:write", "permission.employees_write"],
  ["employees:delete", "permission.employees_delete"],
  ["salary:read_sensitive", "permission.salary_read"],
  ["salary:write", "permission.salary_write"],
  ["attendance:manage", "permission.attendance_manage"],
  ["audit:read", "permission.audit_read"],
  ["users:manage", "permission.users_manage"],
  ["cards:print", "permission.cards_print"],
  ["assets:manage", "permission.assets_manage"],
  ["department_payroll:manage", "permission.department_payroll_manage"],
] as const;
