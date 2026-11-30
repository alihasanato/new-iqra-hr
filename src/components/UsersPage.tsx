import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Edit3,
  LoaderCircle,
  Plus,
  Shield,
  UserRound,
  UserRoundX,
  Users,
} from "lucide-react";
import { Employee, OrganizationProject, Role } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";
import { useEmployeeSearchOptions } from "../hooks/useEmployeeSearchOptions.js";

interface ManagedUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  employeeId?: string;
  role: Role;
  department?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

interface UserForm {
  username: string;
  email: string;
  fullName: string;
  employeeId: string;
  password: string;
  role: Role;
  department: string;
}

const emptyForm: UserForm = {
  username: "",
  email: "",
  fullName: "",
  employeeId: "",
  password: "",
  role: "hr_manager",
  department: "",
};

const roleNames: Record<Role, { en: string; ar: string }> = {
  super_admin: { en: "Super administrator", ar: "مدير عام" },
  hr_manager: { en: "HR manager", ar: "مدير موارد بشرية" },
  department_manager: { en: "Department manager", ar: "مدير قسم" },
  payroll_officer: { en: "Payroll officer", ar: "مسؤول الرواتب" },
  auditor: { en: "Auditor", ar: "مدقق" },
};

const fieldClassName =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-950";

interface UsersPageProps {
  employees: Employee[];
  projects: OrganizationProject[];
}

export const UsersPage: React.FC<UsersPageProps> = ({
  employees,
  projects,
}) => {
  const { authFetch, user } = useAuth();
  const { language, isRtl } = useLanguage();
  const isArabic = language === "ar";
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
  const departmentOptions = useMemo(() => {
    const options = new Map<
      string,
      { value: string; label: string; sublabel: string }
    >();
    const addDepartment = (name: string, level: string) => {
      const value = name.trim();
      if (!value) return;
      const current = options.get(value);
      options.set(value, {
        value,
        label: value,
        sublabel: current ? `${current.sublabel} · ${level}` : level,
      });
    };

    for (const project of projects) {
      addDepartment(project.name, isArabic ? "المستوى الأول" : "Level 1");
      for (const subProject of project.subProjects ?? []) {
        addDepartment(
          subProject.name,
          `${isArabic ? "المستوى الثاني" : "Level 2"} · ${project.name}`,
        );
      }
    }

    return [...options.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [isArabic, projects]);
  const employeesById = new Map(
    employees.map((employee) => [employee.id, employee]),
  );

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await authFetch("/api/auth/users");
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to load user accounts.");
      setUsers(data.users);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load user accounts.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const startCreate = () => {
    setIsFormOpen(true);
    setEditingUser(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
  };

  const startEdit = (account: ManagedUser) => {
    setIsFormOpen(true);
    setEditingUser(account);
    setForm({
      username: account.username,
      email: account.email,
      fullName: account.fullName,
      employeeId: account.employeeId ?? "",
      password: "",
      role: account.role,
      department: account.department ?? "",
    });
    setError("");
    setNotice("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingUser && !form.employeeId) {
      setError(
        isArabic
          ? "يرجى اختيار سجل الموظف المرتبط بحساب النظام."
          : "Select the employee record linked to this system account.",
      );
      return;
    }
    if (form.role === "department_manager" && !form.department) {
      setError(
        isArabic
          ? "يرجى اختيار القسم المسؤول عنه."
          : "Select the department this manager is responsible for.",
      );
      return;
    }
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const body: Record<string, string> = {
        email: form.email.trim(),
        fullName: form.fullName.trim(),
        role: form.role,
        ...(form.employeeId ? { employeeId: form.employeeId } : {}),
        ...(form.role === "department_manager"
          ? { department: form.department.trim() }
          : {}),
      };
      if (!editingUser) {
        body.username = form.username.trim();
        body.password = form.password;
      } else if (form.password) {
        body.password = form.password;
      }

      const response = await authFetch(
        editingUser ? `/api/auth/users/${editingUser.id}` : "/api/auth/users",
        {
          method: editingUser ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to save user account.");
      setNotice(
        editingUser
          ? isArabic
            ? "تم تحديث بيانات المستخدم."
            : "User account updated."
          : isArabic
            ? "تم إنشاء حساب المستخدم."
            : "User account created.",
      );
      setEditingUser(null);
      setIsFormOpen(false);
      setForm(emptyForm);
      await loadUsers();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save user account.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleUser = async (account: ManagedUser) => {
    setError("");
    setNotice("");
    try {
      const response = await authFetch(`/api/auth/users/${account.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !account.isActive }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to update account status.");
      setNotice(isArabic ? "تم تحديث حالة الحساب." : "Account status updated.");
      await loadUsers();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update account status.",
      );
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400">
            <Users className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              IQRA HR
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold">
            {isArabic ? "إدارة المستخدمين" : "User management"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isArabic
              ? "إنشاء حسابات الدخول وإدارة الأدوار وحالة الحساب."
              : "Create sign-in accounts and manage access roles and account status."}
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400"
        >
          <Plus className="h-4 w-4" />
          {isArabic ? "إضافة مستخدم" : "Add user"}
        </button>
      </div>

      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            error
              ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
          }`}
        >
          {error || notice}
        </div>
      )}

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-bold">
              {editingUser
                ? isArabic
                  ? "تعديل حساب المستخدم"
                  : "Edit user account"
                : isArabic
                  ? "حساب مستخدم جديد"
                  : "New user account"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingUser(null);
                setError("");
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              {isArabic ? "إلغاء" : "Cancel"}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {!editingUser && (
              <label className="space-y-1.5 text-xs font-semibold">
                {isArabic ? "اسم المستخدم" : "Username"}
                <input
                  className={fieldClassName}
                  autoComplete="off"
                  minLength={3}
                  maxLength={32}
                  pattern="[A-Za-z0-9._-]+"
                  required
                  value={form.username}
                  onChange={(event) =>
                    setForm({ ...form, username: event.target.value })
                  }
                />
              </label>
            )}
            <label className="space-y-1.5 text-xs font-semibold">
              {isArabic ? "الاسم الكامل" : "Full name"}
              <input
                className={fieldClassName}
                autoComplete="name"
                maxLength={120}
                required
                value={form.fullName}
                onChange={(event) =>
                  setForm({ ...form, fullName: event.target.value })
                }
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold">
              {isArabic ? "البريد الإلكتروني" : "Email address"}
              <input
                className={fieldClassName}
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold">
              {isArabic ? "سجل الموظف المرتبط" : "Linked employee record"}
              {!editingUser && <span className="ms-1 text-rose-500">*</span>}
              <SearchableSelect
                value={form.employeeId}
                onChange={(employeeId) => setForm({ ...form, employeeId })}
                options={employeeOptions}
                searchOptions={searchEmployeeOptions}
                placeholder={isArabic ? "اختر الموظف" : "Select an employee"}
                searchPlaceholder={
                  isArabic
                    ? "ابحث بالاسم أو الرقم الوظيفي..."
                    : "Search by name or employee ID..."
                }
              />
              {editingUser && !form.employeeId && (
                <span className="block font-normal text-slate-500">
                  {isArabic
                    ? "هذا الحساب غير مرتبط بسجل موظف حالياً."
                    : "This account is not currently linked to an employee."}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-xs font-semibold">
              {isArabic ? "الدور والصلاحيات" : "Role and permissions"}
              <select
                className={fieldClassName}
                value={form.role}
                disabled={editingUser?.id === user?.id}
                onChange={(event) =>
                  setForm({ ...form, role: event.target.value as Role })
                }
              >
                {(Object.keys(roleNames) as Role[]).map((role) => (
                  <option key={role} value={role}>
                    {roleNames[role][isArabic ? "ar" : "en"]}
                  </option>
                ))}
              </select>
            </label>
            {form.role === "department_manager" && (
              <label className="space-y-1.5 text-xs font-semibold">
                {isArabic ? "القسم المسؤول عنه" : "Managed department"}
                <SearchableSelect
                  value={form.department}
                  onChange={(department) => setForm({ ...form, department })}
                  options={departmentOptions}
                  required
                  placeholder={isArabic ? "اختر قسماً" : "Select a department"}
                  searchPlaceholder={
                    isArabic ? "ابحث عن قسم..." : "Search departments..."
                  }
                />
              </label>
            )}
            <label className="space-y-1.5 text-xs font-semibold">
              {isArabic
                ? editingUser
                  ? "كلمة مرور جديدة (اختياري)"
                  : "كلمة المرور"
                : editingUser
                  ? "New password (optional)"
                  : "Password"}
              <input
                className={fieldClassName}
                type="password"
                autoComplete={editingUser ? "new-password" : "new-password"}
                minLength={10}
                maxLength={128}
                required={!editingUser}
                value={form.password}
                onChange={(event) =>
                  setForm({ ...form, password: event.target.value })
                }
                placeholder={
                  editingUser
                    ? isArabic
                      ? "اتركه فارغاً للإبقاء على كلمة المرور الحالية"
                      : "Leave blank to keep the current password"
                    : ""
                }
              />
              <span className="block font-normal text-slate-500">
                {isArabic
                  ? "يجب أن تتكون كلمة المرور من 10 أحرف على الأقل."
                  : "Passwords must contain at least 10 characters."}
              </span>
            </label>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="mt-5 flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            {isSaving ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {isArabic ? "حفظ الحساب" : "Save account"}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            {isArabic ? "جارٍ تحميل المستخدمين..." : "Loading users..."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">
                    {isArabic ? "المستخدم" : "User"}
                  </th>
                  <th className="px-5 py-3.5">
                    {isArabic ? "سجل الموظف" : "Employee record"}
                  </th>
                  <th className="px-5 py-3.5">{isArabic ? "الدور" : "Role"}</th>
                  <th className="px-5 py-3.5">
                    {isArabic ? "آخر دخول" : "Last sign-in"}
                  </th>
                  <th className="px-5 py-3.5">
                    {isArabic ? "الحالة" : "Status"}
                  </th>
                  <th className="px-5 py-3.5">
                    {isArabic ? "الإجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((account) => (
                  <tr
                    key={account.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300">
                          <UserRound className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-semibold">
                            {account.fullName}
                            {account.id === user?.id && (
                              <span className="ml-2 text-[10px] text-cyan-600">
                                {isArabic ? "أنت" : "You"}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            @{account.username} · {account.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {account.employeeId ? (
                        <div>
                          <div className="font-medium text-slate-700 dark:text-slate-200">
                            {employeesById.get(account.employeeId)?.fullName ||
                              account.employeeId}
                          </div>
                          <div className="text-slate-500">
                            {account.employeeId}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">
                          {isArabic ? "غير مرتبط" : "Not linked"}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <Shield className="h-3.5 w-3.5 text-cyan-500" />
                        {roleNames[account.role][isArabic ? "ar" : "en"]}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      {account.lastLogin
                        ? new Date(account.lastLogin).toLocaleString(
                            isArabic ? "ar" : "en",
                          )
                        : isArabic
                          ? "لم يسجل الدخول"
                          : "Never"}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${account.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}
                      >
                        {account.isActive
                          ? isArabic
                            ? "نشط"
                            : "Active"
                          : isArabic
                            ? "معطل"
                            : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(account)}
                          title={isArabic ? "تعديل" : "Edit"}
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-cyan-500 hover:text-cyan-600 dark:border-slate-700 dark:hover:text-cyan-400"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleUser(account)}
                          disabled={account.id === user?.id}
                          title={
                            account.isActive
                              ? isArabic
                                ? "تعطيل الحساب"
                                : "Deactivate account"
                              : isArabic
                                ? "تفعيل الحساب"
                                : "Activate account"
                          }
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-400 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
                        >
                          {account.isActive ? (
                            <UserRoundX className="h-3.5 w-3.5" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-slate-500"
                    >
                      {isArabic
                        ? "لا يوجد مستخدمون."
                        : "No user accounts found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
