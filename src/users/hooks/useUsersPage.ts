import { getTranslation } from "../../context/LanguageContext.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import type React from "react";
import type { Employee, OrganizationNode, Role } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";
import { ROLE_PERMISSIONS } from "../../utils/rolePermissions.js";
import { flattenOrganizationNodes } from "../../utils/organizationTree.js";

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
  organizationNodes: OrganizationNode[];
}

export function useUsersPage({ employees, organizationNodes }: UseUsersPageProps) {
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
    const levelNumbers = {
      portfolio: 1,
      program: 2,
      project: 3,
      area: 4,
    };
    return flattenOrganizationNodes(organizationNodes)
      .map((option) => ({
        value: option.id,
        label: option.label,
        sublabel: `${getTranslation("ui.inline.level", isArabic ? "ar" : "en")} ${levelNumbers[option.node.level]}`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [isArabic, organizationNodes]);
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
        getTranslation("ui.inline.select_the_employee_record_linked_to_this_system", isArabic ? "ar" : "en"),
      );
      return;
    }
    if (form.role === "department_manager" && !form.department) {
      setError(
        getTranslation("ui.inline.select_the_department_this_manager_is_responsibl", isArabic ? "ar" : "en"),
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
          ? getTranslation("ui.inline.user_account_updated", isArabic ? "ar" : "en")
          : getTranslation("ui.inline.user_account_created", isArabic ? "ar" : "en"),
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
      setNotice(getTranslation("ui.inline.account_status_updated", isArabic ? "ar" : "en"));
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
