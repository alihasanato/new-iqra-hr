import React from "react";
import {
  Search,
  FileSpreadsheet,
  Upload,
  Eye,
  Edit3,
  Trash2,
  CreditCard,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  Package,
  Users,
  Banknote,
  UserRoundCheck,
  UserPlus,
  ArrowDown,
  ArrowUp,
  FileCheck2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { MultiSelectFilter } from "./MultiSelectFilter.js";
import { Pagination } from "../../shared/components/Pagination.js";
import {
  employeeColumns,
  useEmployeeTable,
  type EmployeeTableProps,
} from "../hooks/useEmployeeTable.js";

export const EmployeeTable: React.FC<EmployeeTableProps> = ({
  employees,
  isLoading,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onPrintCard,
  onManageAssets,
  onAddEmployee,
  onOpenImportModal,
  onCreateClearance,
  onExportCsv,
  onRefresh,
  countries = [],
  projects = [],
  managers = [],
}) => {
  const { can, canViewSalary, canEditEmployees } = useAuth();
  const { t, isRtl } = useLanguage();
  const {
    searchTerm,
    selectedSection,
    selectedOfficeProject,
    selectedType,
    selectedStatus,
    selectedCountry,
    selectedCity,
    selectedOffice,
    selectedProject,
    selectedManager,
    managerFilter,
    departureTarget,
    departureDate,
    departureSaving,
    departureError,
    pageSize,
    sort,
    displayedColumns,
    managerOptions,
    countryOptions,
    cityOptions,
    officeOptions,
    sectionOptions,
    officeProjectFilterOptions,
    projectOptions,
    filteredEmployees,
    totalMonthlySalary,
    maleCount,
    femaleCount,
    activeCount,
    formatMoney,
    currentPage,
    handlePageChange,
    totalPages,
    pageItems,
    handlePageSizeChange,
    filterChangeHandlers,
    handleSearchChange,
    handleFilterChange,
    handleColumnToggle,
    handleResetColumns,
    handleCancelDeparture,
    handleSortClick,
    handleEmployeeAction,
    hasEmployeeFilters,
    clearEmployeeFilters,
    markDeparted,
  } = useEmployeeTable({
    employees,
    isLoading,
    countries,
    projects,
    managers,
    onRefresh,
    onViewEmployee,
    onEditEmployee,
    onDeleteEmployee,
    onPrintCard,
    onManageAssets,
    onCreateClearance,
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Search, filters, and employee actions */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900/60 xl:grid-cols-[minmax(0,1fr)_11rem]">
        <div className="min-w-0 space-y-3">
          <div className="min-w-0">
            <div className="relative min-w-0">
              <Search
                className={`absolute ${isRtl ? "right-3" : "left-3"} top-2.5 h-4 w-4 text-slate-400`}
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder={t("employee.search_placeholder")}
                aria-describedby="employee-search-help"
                value={searchTerm}
                onChange={handleSearchChange}
                className={`w-full ${isRtl ? "pr-9 pl-4" : "pl-9 pr-4"} rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs text-slate-800 transition-colors placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200`}
              />
            </div>
            <p
              id="employee-search-help"
              className="mt-1 text-[11px] text-slate-500 dark:text-slate-400"
            >
              {t("employee.search_help")}
            </p>
          </div>

          <details
            open={false}
            className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
          >
            <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t("employee.filters")}
            </summary>
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                <h3 className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("employee.location_filters")}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <MultiSelectFilter
                    label={t("org.country")}
                    placeholder={t("employee.all_countries")}
                    searchPlaceholder={t("employee.search_options")}
                    selectedLabel={t("employee.selected_count_label")}
                    selectAllLabel={t("employee.select_all_options")}
                    clearLabel={t("action.clear")}
                    noOptionsLabel={t("employee.no_filter_options")}
                    options={countryOptions}
                    selectedValues={selectedCountry}
                    onChange={filterChangeHandlers.country}
                  />
                  <MultiSelectFilter
                    label={t("org.city")}
                    placeholder={t("employee.all_cities")}
                    searchPlaceholder={t("employee.search_options")}
                    selectedLabel={t("employee.selected_count_label")}
                    selectAllLabel={t("employee.select_all_options")}
                    clearLabel={t("action.clear")}
                    noOptionsLabel={t("employee.no_filter_options")}
                    options={cityOptions}
                    selectedValues={selectedCity}
                    onChange={filterChangeHandlers.city}
                  />
                  <MultiSelectFilter
                    label={t("org.office")}
                    placeholder={t("employee.all_offices")}
                    searchPlaceholder={t("employee.search_options")}
                    selectedLabel={t("employee.selected_count_label")}
                    selectAllLabel={t("employee.select_all_options")}
                    clearLabel={t("action.clear")}
                    noOptionsLabel={t("employee.no_filter_options")}
                    options={officeOptions}
                    selectedValues={selectedOffice}
                    onChange={filterChangeHandlers.office}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t("employee.employee_filters")}
                  </h3>
                  {hasEmployeeFilters && (
                    <button
                      type="button"
                      onClick={clearEmployeeFilters}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      {t("action.clear")}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <MultiSelectFilter
                    label={t("field.officeProject")}
                    placeholder={t("employee.all_office_projects")}
                    searchPlaceholder={t("employee.search_options")}
                    selectedLabel={t("employee.selected_count_label")}
                    selectAllLabel={t("employee.select_all_options")}
                    clearLabel={t("action.clear")}
                    noOptionsLabel={t("employee.no_filter_options")}
                    options={officeProjectFilterOptions}
                    selectedValues={selectedOfficeProject}
                    onChange={filterChangeHandlers.officeProject}
                  />
                  <MultiSelectFilter
                    label={t("org.project")}
                    placeholder={t("employee.all_projects")}
                    searchPlaceholder={t("employee.search_options")}
                    selectedLabel={t("employee.selected_count_label")}
                    selectAllLabel={t("employee.select_all_options")}
                    clearLabel={t("action.clear")}
                    noOptionsLabel={t("employee.no_filter_options")}
                    options={projectOptions}
                    selectedValues={selectedProject}
                    onChange={filterChangeHandlers.project}
                  />
                  <MultiSelectFilter
                    label={t("field.section")}
                    placeholder={t("employee.all_sections")}
                    searchPlaceholder={t("employee.search_options")}
                    selectedLabel={t("employee.selected_count_label")}
                    selectAllLabel={t("employee.select_all_options")}
                    clearLabel={t("action.clear")}
                    noOptionsLabel={t("employee.no_filter_options")}
                    options={sectionOptions}
                    selectedValues={selectedSection}
                    onChange={filterChangeHandlers.section}
                  />
                  <div className="min-w-0">
                    <label className="mb-1.5 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {t("employee.all_managers")}
                    </label>
                    <select
                      value={selectedManager}
                      data-filter="manager"
                      onChange={handleFilterChange}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    >
                      <option value="ALL">{t("employee.all_managers")}</option>
                      {managerOptions.map((manager) => (
                        <option key={manager.id} value={manager.id}>
                          {manager.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label className="mb-1.5 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {t("employee.manager_status_all")}
                    </label>
                    <select
                      value={managerFilter}
                      data-filter="manager-status"
                      onChange={handleFilterChange}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    >
                      <option value="ALL">
                        {t("employee.manager_status_all")}
                      </option>
                      <option value="MANAGER">
                        {t("employee.managers_only")}
                      </option>
                      <option value="NON_MANAGER">
                        {t("employee.non_managers")}
                      </option>
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label className="mb-1.5 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {isRtl ? "نوع التوظيف" : "Employment type"}
                    </label>
                    <select
                      value={selectedType}
                      data-filter="employment-type"
                      onChange={handleFilterChange}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    >
                      <option value="ALL">
                        {isRtl ? "جميع أنواع العقود" : "All Types"}
                      </option>
                      <option value="Permanent">{t("status.Permanent")}</option>
                      <option value="Volunteer">{t("status.Volunteer")}</option>
                      <option value="Contract">{t("status.Contract")}</option>
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label className="mb-1.5 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {isRtl ? "حالة الموظف" : "Employee status"}
                    </label>
                    <select
                      value={selectedStatus}
                      data-filter="employee-status"
                      onChange={handleFilterChange}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    >
                      <option value="ALL">
                        {isRtl ? "جميع الحالات" : "All Statuses"}
                      </option>
                      <option value="Active">{t("status.Active")}</option>
                      <option value="On Leave">{t("status.On Leave")}</option>
                      <option value="Suspended">{t("status.Suspended")}</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </details>

          <details className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <summary className="cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("employee.display_columns")}
            </summary>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              {employeeColumns.map((column) => (
                <label
                  key={column.id}
                  className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={displayedColumns.includes(column.id)}
                    data-column={column.id}
                    onChange={handleColumnToggle}
                    className="accent-cyan-600"
                  />
                  {t(column.label)}
                </label>
              ))}
              <button
                type="button"
                onClick={handleResetColumns}
                className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 dark:text-cyan-400 dark:hover:text-cyan-300"
              >
                {t("employee.reset_columns")}
              </button>
            </div>
          </details>
        </div>

        <div className="flex flex-col gap-2 xl:border-s xl:border-slate-200 xl:ps-4 dark:xl:border-slate-800">
          {canEditEmployees && (
            <button
              type="button"
              onClick={onAddEmployee}
              className="flex w-full items-center gap-2 rounded-lg bg-cyan-600 px-3 py-2.5 text-start text-xs font-semibold text-white shadow-xs transition-colors hover:bg-cyan-700"
              title={t("action.add_employee")}
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>{t("action.add_employee")}</span>
            </button>
          )}
          {canEditEmployees && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-start text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title={t("action.import_csv")}
            >
              <Upload className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
              <span>{t("action.import_csv")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-start text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t("action.export_csv")}
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{t("action.export_csv")}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 dark:border-cyan-900 dark:bg-cyan-950/40">
          <div className="flex items-center gap-2 text-cyan-800 dark:text-cyan-300">
            <Banknote className="h-4 w-4" />
            <span className="text-xs font-semibold">
              {t("employee.stat_monthly_salary")}
            </span>
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {canViewSalary
              ? formatMoney.format(totalMonthlySalary)
              : t("employee.salary_restricted")}
          </div>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40">
          <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300">
            <Users className="h-4 w-4" />
            <span className="text-xs font-semibold">
              {t("employee.stat_employees")}
            </span>
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {filteredEmployees.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {t("employee.males")}: {maleCount} · {t("employee.females")}:{" "}
            {femaleCount}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <UserRoundCheck className="h-4 w-4" />
            <span className="text-xs font-semibold">
              {t("employee.stat_active")}
            </span>
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {activeCount}
          </div>
        </div>
      </div>

      {departureTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <h2 className="text-lg font-bold">{t("employee.mark_departed")}</h2>
            <p className="text-sm text-slate-500">{departureTarget.fullName}</p>
            <label className="block text-xs font-semibold">
              {t("employee.departure_date")}
              <input
                type="date"
                value={departureDate}
                data-filter="departure-date"
                onChange={handleFilterChange}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </label>
            {departureError && (
              <p role="alert" className="text-sm text-rose-600">
                {departureError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                onClick={handleCancelDeparture}
                className="rounded-lg px-3 py-2 text-sm"
              >
                {t("action.cancel")}
              </button>
              <button
                onClick={markDeparted}
                disabled={departureSaving}
                className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {departureSaving
                  ? t("app.saving")
                  : t("employee.confirm_departure")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Density Data Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                {displayedColumns.map((column) => {
                  const label = employeeColumns.find(
                    (item) => item.id === column,
                  )!.label;
                  return (
                    <th
                      key={column}
                      aria-sort={
                        sort.column === column
                          ? sort.direction === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="text-start py-3 px-4"
                    >
                      <button
                        type="button"
                        data-sort-column={column}
                        onClick={handleSortClick}
                        className="inline-flex items-center gap-1 text-start hover:text-cyan-700 dark:hover:text-cyan-300"
                      >
                        {t(label)}
                        {sort.column === column &&
                          (sort.direction === "asc" ? (
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          ))}
                      </button>
                    </th>
                  );
                })}
                <th className="text-start py-3 px-4">{t("field.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={displayedColumns.length + 1}
                    className="py-12 text-center text-slate-500"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                      <span>{t("app.saving")}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td
                    colSpan={displayedColumns.length + 1}
                    className="py-12 text-center text-slate-500"
                  >
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      لا توجد نتائج مطابقة
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                      يرجى تعديل معايير البحث أو التصفية.
                    </p>
                  </td>
                </tr>
              ) : (
                pageItems.map((emp) => {
                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {displayedColumns.map((column) => {
                        const isRestrictedSalary =
                          emp.baseSalary.includes("Restricted") ||
                          emp.baseSalary.includes("محجوب") ||
                          emp.baseSalary.startsWith("••••");
                        let content: React.ReactNode = emp[column] ?? "";
                        if (column === "id") {
                          content = (
                            <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 tracking-tight">
                              {emp.id}
                            </span>
                          );
                        } else if (column === "employmentType") {
                          content = (
                            <span
                              className={`font-semibold ${
                                emp.employmentType === "Permanent"
                                  ? "text-cyan-700 dark:text-cyan-400"
                                  : emp.employmentType === "Volunteer"
                                    ? "text-amber-700 dark:text-amber-400"
                                    : "text-indigo-700 dark:text-indigo-400"
                              }`}
                            >
                              {t(
                                `status.${emp.employmentType}`,
                                emp.employmentType,
                              )}
                            </span>
                          );
                        } else if (
                          column === "baseSalary" &&
                          isRestrictedSalary
                        ) {
                          content = (
                            <span className="inline-flex items-center gap-1.5 font-mono text-slate-400 dark:text-slate-500">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              <span>•••••••</span>
                            </span>
                          );
                        } else if (column === "status") {
                          content = (
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                emp.status === "Active"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : emp.status === "On Leave"
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-rose-600 dark:text-rose-400"
                              }`}
                            >
                              {emp.status === "Active" && (
                                <CheckCircle2 className="h-3 w-3" />
                              )}
                              {emp.status === "On Leave" && (
                                <Clock className="h-3 w-3" />
                              )}
                              {emp.status === "Suspended" && (
                                <AlertCircle className="h-3 w-3" />
                              )}
                              {t(`status.${emp.status}`, emp.status)}
                            </span>
                          );
                        } else if (column === "fullName") {
                          content = (
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {emp.fullName}
                            </span>
                          );
                        }
                        return (
                          <td
                            key={column}
                            className={`px-4 py-3 ${
                              [
                                "id",
                                "orgEmail",
                                "phone",
                                "employmentType",
                                "baseSalary",
                                "workingStartDate",
                                "status",
                              ].includes(column)
                                ? "whitespace-nowrap"
                                : ""
                            } ${
                              column === "baseSalary"
                                ? "font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200"
                                : "text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {content}
                          </td>
                        );
                      })}

                      {/* Actions & Custody Assets Action Button */}
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-start gap-1.5">
                          {/* Custody Assets Action Button */}
                          <button
                            data-employee-action="assets"
                            data-employee-id={emp.id}
                            onClick={handleEmployeeAction}
                            className="p-1.5 text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 rounded-lg border border-cyan-200 dark:border-cyan-800/60 transition-colors flex items-center gap-1 text-[11px] font-semibold"
                            title={t(
                              "action.view_assets",
                              "Manage & Assign Custody Assets",
                            )}
                          >
                            <Package className="w-3.5 h-3.5" />
                          </button>

                          {/* View details */}
                          <button
                            data-employee-action="view"
                            data-employee-id={emp.id}
                            onClick={handleEmployeeAction}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title={t("action.view")}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Print ID Card with QR */}
                          <button
                            data-employee-action="card"
                            data-employee-id={emp.id}
                            onClick={handleEmployeeAction}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title={t("card.title")}
                          >
                            <CreditCard className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          </button>

                          {/* Edit */}
                          {canEditEmployees && (
                            <button
                              data-employee-action="edit"
                              data-employee-id={emp.id}
                              onClick={handleEmployeeAction}
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title={t("action.edit")}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {canEditEmployees && emp.status !== "Terminated" && (
                            <button
                              data-employee-action="departure"
                              data-employee-id={emp.id}
                              onClick={handleEmployeeAction}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg"
                              title={t("employee.mark_departed")}
                            >
                              <UserRoundCheck className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {canEditEmployees && emp.status !== "Terminated" && (
                            <button
                              data-employee-action="clearance"
                              data-employee-id={emp.id}
                              onClick={handleEmployeeAction}
                              className="p-1.5 text-slate-500 hover:text-cyan-700 hover:bg-cyan-50 dark:hover:text-cyan-300 dark:hover:bg-cyan-950 rounded-lg"
                              title={t("clearance.create_title")}
                            >
                              <FileCheck2 className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Delete */}
                          {can("employees:delete") && (
                            <button
                              data-employee-action="delete"
                              data-employee-id={emp.id}
                              onClick={handleEmployeeAction}
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title={t("action.delete")}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="py-3 px-4 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              عرض{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                {filteredEmployees.length}
              </strong>{" "}
              من إجمالي{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                {employees.length}
              </strong>{" "}
              موظف
            </span>
          </div>
        </div>
        <Pagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredEmployees.length}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>
    </div>
  );
};
