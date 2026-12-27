import { useCallback, useEffect, useMemo, useState } from "react";
import type React from "react";
import type { Employee, OrganizationProject, Role } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";
import { ROLE_PERMISSIONS } from "../../utils/rolePermissions.js";

export interface ManagedUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  employeeId?: string;
  role: Role;
  department?: string;
  permissions: string[];
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface UserForm {
  username: string;
  email: string;
  fullName: string;
  employeeId: string;
  password: string;
  role: Role;
  department: string;
  permissions: string[];
}

export const emptyForm: UserForm = {
  username: "",
  email: "",
  fullName: "",
  employeeId: "",
  password: "",
  role: "hr_manager",
  department: "",
  permissions: ROLE_PERMISSIONS.hr_manager,
};

interface UseUsersPageProps {
  employees: Employee[];
  projects: OrganizationProject[];
}

export function useUsersPage({ employees, projects }: UseUsersPageProps) {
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

  useAppDataRefresh(loadUsers);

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
      permissions: account.permissions ?? ROLE_PERMISSIONS[account.role],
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
      const body: Record<string, unknown> = {
        email: form.email.trim(),
        fullName: form.fullName.trim(),
        role: form.role,
        permissions: form.permissions,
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

  const handleFormFieldChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const field = event.currentTarget.dataset.field;
    const value = event.currentTarget.value;
    if (
      field === "username" ||
      field === "email" ||
      field === "fullName" ||
      field === "password"
    ) {
      setForm((current) => ({ ...current, [field]: value }));
    } else if (field === "role") {
      const role = value as Role;
      setForm((current) => ({
        ...current,
        role,
        permissions: [...ROLE_PERMISSIONS[role]],
      }));
    }
  };

  const handleEmployeeSelection = (employeeId: string) => {
    setForm((current) => ({ ...current, employeeId }));
  };

  const handleDepartmentSelection = (department: string) => {
    setForm((current) => ({ ...current, department }));
  };

  const handlePermissionToggle = (permission: string) => {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((item) => item !== permission)
        : [...current.permissions, permission],
    }));
  };

  const handleCancelForm = () => {
    setIsFormOpen(false);
    setEditingUser(null);
    setError("");
  };

  const handleEditClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const account = users.find(
      (item) => item.id === event.currentTarget.dataset.userId,
    );
    if (account) startEdit(account);
  };

  const handleToggleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const account = users.find(
      (item) => item.id === event.currentTarget.dataset.userId,
    );
    if (account) void toggleUser(account);
  };

  return {
    user,
    isRtl,
    isArabic,
    users,
    isLoading,
    isSaving,
    isFormOpen,
    setIsFormOpen,
    editingUser,
    setEditingUser,
    form,
    setForm,
    error,
    setError,
    notice,
    employeeOptions,
    searchEmployeeOptions,
    departmentOptions,
    employeesById,
    loadUsers,
    startCreate,
    startEdit,
    handleSubmit,
    toggleUser,
    handleFormFieldChange,
    handleEmployeeSelection,
    handleDepartmentSelection,
    handlePermissionToggle,
    handleCancelForm,
    handleEditClick,
    handleToggleClick,
  };
}
