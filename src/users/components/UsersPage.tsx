import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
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
import type { Employee, OrganizationNode, Role } from "../../types/index.js";
import { SearchableSelect } from "../../shared/components/SearchableSelect.js";
import { useUsersPage } from "../hooks/useUsersPage.js";
import { PERMISSION_OPTIONS } from "../../utils/rolePermissions.js";

const roleNameKeys: Record<Role, string> = {
  super_admin: "role.super_admin",
  hr_manager: "role.hr_manager",
  department_manager: "role.department_manager",
  payroll_officer: "role.payroll_officer",
  auditor: "role.auditor",
};

const fieldClassName =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-950";

interface UsersPageProps {
  employees: Employee[];
  organizationNodes: OrganizationNode[];
}

export const UsersPage: React.FC<UsersPageProps> = ({
  employees,
  organizationNodes,
}) => {
  const {
    user,
    isArabic,
    users,
    isLoading,
    isSaving,
    isFormOpen,
    editingUser,
    form,
    error,
    notice,
    employeeOptions,
    searchEmployeeOptions,
    departmentOptions,
    employeesById,
    startCreate,
    handleSubmit,
    handleFormFieldChange,
    handleEmployeeSelection,
    handleDepartmentSelection,
    handlePermissionToggle,
    handleCancelForm,
    handleEditClick,
    handleToggleClick,
  } = useUsersPage({ employees, organizationNodes });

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
            {getTranslation("ui.inline.user_management", isArabic ? "ar" : "en")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {getTranslation("ui.inline.create_sign_in_accounts_and_manage_access_roles_", isArabic ? "ar" : "en")}
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400"
        >
          <Plus className="h-4 w-4" />
          {getTranslation("ui.inline.add_user", isArabic ? "ar" : "en")}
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
                ? getTranslation("ui.inline.edit_user_account", isArabic ? "ar" : "en")
                : getTranslation("ui.inline.new_user_account", isArabic ? "ar" : "en")}
            </h2>
            <button
              type="button"
              onClick={handleCancelForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              {getTranslation("ui.inline.cancel", isArabic ? "ar" : "en")}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {!editingUser && (
              <label className="space-y-1.5 text-xs font-semibold">
                {getTranslation("ui.inline.username", isArabic ? "ar" : "en")}
                <input
                  className={fieldClassName}
                  autoComplete="off"
                  minLength={3}
                  maxLength={32}
                  pattern="[A-Za-z0-9._-]+"
                  required
                  value={form.username}
                  data-field="username"
                  onChange={handleFormFieldChange}
                />
              </label>
            )}
            <label className="space-y-1.5 text-xs font-semibold">
              {getTranslation("ui.inline.full_name", isArabic ? "ar" : "en")}
              <input
                className={fieldClassName}
                autoComplete="name"
                maxLength={120}
                required
                value={form.fullName}
                data-field="fullName"
                onChange={handleFormFieldChange}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold">
              {getTranslation("ui.inline.email_address", isArabic ? "ar" : "en")}
              <input
                className={fieldClassName}
                type="email"
                autoComplete="email"
                required
                value={form.email}
                data-field="email"
                onChange={handleFormFieldChange}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold">
              {getTranslation("ui.inline.linked_employee_record", isArabic ? "ar" : "en")}
              {!editingUser && <span className="ms-1 text-rose-500">*</span>}
              <SearchableSelect
                value={form.employeeId}
                onChange={handleEmployeeSelection}
                options={employeeOptions}
                searchOptions={searchEmployeeOptions}
                placeholder={getTranslation("ui.inline.select_an_employee", isArabic ? "ar" : "en")}
                searchPlaceholder={
                  getTranslation("ui.inline.search_by_name_or_employee_id", isArabic ? "ar" : "en")
                }
              />
              {editingUser && !form.employeeId && (
                <span className="block font-normal text-slate-500">
                  {getTranslation("ui.inline.this_account_is_not_currently_linked_to_an_emplo", isArabic ? "ar" : "en")}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-xs font-semibold">
              {getTranslation("ui.inline.role_and_permissions", isArabic ? "ar" : "en")}
              <select
                className={fieldClassName}
                value={form.role}
                disabled={editingUser?.id === user?.id}
                data-field="role"
                onChange={handleFormFieldChange}
              >
                {(Object.keys(roleNameKeys) as Role[]).map((role) => (
                  <option key={role} value={role}>
                    {getTranslation(roleNameKeys[role], isArabic ? "ar" : "en")}
                  </option>
                ))}
              </select>
            </label>
            {form.role === "department_manager" && (
              <label className="space-y-1.5 text-xs font-semibold">
                {getTranslation("ui.inline.managed_organization_level", isArabic ? "ar" : "en")}
                <SearchableSelect
                  value={form.department}
                  onChange={handleDepartmentSelection}
                  options={departmentOptions}
                  required
                  placeholder={
                    getTranslation("ui.inline.select_an_organization_level", isArabic ? "ar" : "en")
                  }
                  searchPlaceholder={
                    getTranslation("ui.inline.search_organization_levels", isArabic ? "ar" : "en")
                  }
                />
              </label>
            )}
            <div className="sm:col-span-2">
              <div className="mb-2 text-xs font-semibold">
                {getTranslation("ui.inline.custom_permissions", isArabic ? "ar" : "en")}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {PERMISSION_OPTIONS.map(([permission, labelKey]) => (
                  <label
                    key={permission}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={form.permissions.includes(permission)}
                      onChange={() => handlePermissionToggle(permission)}
                      className="accent-cyan-500"
                    />
                    {getTranslation(labelKey, isArabic ? "ar" : "en")}
                  </label>
                ))}
              </div>
            </div>
            <label className="space-y-1.5 text-xs font-semibold">
              {editingUser
                ? getTranslation(
                    "ui.inline.new_password_optional",
                    isArabic ? "ar" : "en",
                  )
                : getTranslation("ui.inline.password", isArabic ? "ar" : "en")}
              <input
                className={fieldClassName}
                type="password"
                autoComplete={editingUser ? "new-password" : "new-password"}
                minLength={10}
                maxLength={128}
                required={!editingUser}
                value={form.password}
                data-field="password"
                onChange={handleFormFieldChange}
                placeholder={
                  editingUser
                    ? getTranslation("ui.inline.leave_blank_to_keep_the_current_password", isArabic ? "ar" : "en")
                    : ""
                }
              />
              <span className="block font-normal text-slate-500">
                {getTranslation("ui.inline.passwords_must_contain_at_least_10_characters", isArabic ? "ar" : "en")}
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
            {getTranslation("ui.inline.save_account", isArabic ? "ar" : "en")}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            {getTranslation("ui.inline.loading_users", isArabic ? "ar" : "en")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">
                    {getTranslation("ui.inline.user", isArabic ? "ar" : "en")}
                  </th>
                  <th className="px-5 py-3.5">
                    {getTranslation("ui.inline.employee_record", isArabic ? "ar" : "en")}
                  </th>
                  <th className="px-5 py-3.5">{getTranslation("ui.inline.role", isArabic ? "ar" : "en")}</th>
                  <th className="px-5 py-3.5">
                    {getTranslation("ui.inline.last_sign_in", isArabic ? "ar" : "en")}
                  </th>
                  <th className="px-5 py-3.5">
                    {getTranslation("ui.inline.status", isArabic ? "ar" : "en")}
                  </th>
                  <th className="px-5 py-3.5">
                    {getTranslation("ui.inline.actions", isArabic ? "ar" : "en")}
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
                                {getTranslation("ui.inline.you", isArabic ? "ar" : "en")}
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
                          {getTranslation("ui.inline.not_linked", isArabic ? "ar" : "en")}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <Shield className="h-3.5 w-3.5 text-cyan-500" />
                        {getTranslation(
                          roleNameKeys[account.role],
                          isArabic ? "ar" : "en",
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      {account.lastLogin
                        ? new Date(account.lastLogin).toLocaleString(
                            isArabic ? "ar" : "en",
                          )
                        : getTranslation("ui.inline.never", isArabic ? "ar" : "en")}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${account.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}
                      >
                        {account.isActive
                          ? getTranslation("ui.inline.active", isArabic ? "ar" : "en")
                          : getTranslation("ui.inline.inactive", isArabic ? "ar" : "en")}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-user-id={account.id}
                          onClick={handleEditClick}
                          title={getTranslation("ui.inline.edit", isArabic ? "ar" : "en")}
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-cyan-500 hover:text-cyan-600 dark:border-slate-700 dark:hover:text-cyan-400"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          data-user-id={account.id}
                          onClick={handleToggleClick}
                          disabled={account.id === user?.id}
                          title={
                            account.isActive
                              ? getTranslation("ui.inline.deactivate_account", isArabic ? "ar" : "en")
                              : getTranslation("ui.inline.activate_account", isArabic ? "ar" : "en")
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
                      {getTranslation("ui.inline.no_user_accounts_found", isArabic ? "ar" : "en")}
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
