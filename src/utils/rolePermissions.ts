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
  ["employees:read", "عرض الموظفين", "View employees"],
  ["employees:write", "تعديل الموظفين", "Edit employees"],
  ["employees:delete", "حذف الموظفين", "Delete employees"],
  ["salary:read_sensitive", "عرض الرواتب", "View salaries"],
  ["salary:write", "إدارة الرواتب", "Manage salaries"],
  ["attendance:manage", "إدارة الحضور والإجازات", "Manage attendance and vacations"],
  ["audit:read", "عرض سجل الرقابة", "View audit logs"],
  ["users:manage", "إدارة المستخدمين", "Manage users"],
  ["cards:print", "طباعة البطاقات", "Print ID cards"],
  ["assets:manage", "إدارة الأصول", "Manage assets"],
  ["department_payroll:manage", "مسير رواتب القسم", "Department payroll"],
] as const;
