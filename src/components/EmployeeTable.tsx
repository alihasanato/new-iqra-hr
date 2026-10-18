import React, { useState } from "react";
import {
  Search,
  Filter,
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
  Briefcase,
} from "lucide-react";
import { Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";

interface EmployeeTableProps {
  employees: Employee[];
  isLoading: boolean;
  onViewEmployee: (employee: Employee) => void;
  onEditEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employee: Employee) => void;
  onPrintCard: (employee: Employee) => void;
  onManageAssets: (employee: Employee) => void;
  onOpenImportModal: () => void;
  onExportCsv: () => void;
}

export const EmployeeTable: React.FC<EmployeeTableProps> = ({
  employees,
  isLoading,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onPrintCard,
  onManageAssets,
  onOpenImportModal,
  onExportCsv,
}) => {
  const { can, canViewSalary, canEditEmployees } = useAuth();
  const { t, isRtl } = useLanguage();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSection, setSelectedSection] = useState("ALL");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const sections = [
    "ALL",
    ...Array.from(new Set(employees.map((e) => e.section).filter(Boolean))),
  ];

  const filteredEmployees = employees.filter((emp) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      emp.fullName.toLowerCase().includes(q) ||
      emp.id.toLowerCase().includes(q) ||
      emp.jobTitle.toLowerCase().includes(q) ||
      emp.section.toLowerCase().includes(q) ||
      emp.orgEmail.toLowerCase().includes(q) ||
      (emp.jobDuties && emp.jobDuties.toLowerCase().includes(q)) ||
      (emp.skills && emp.skills.toLowerCase().includes(q));

    const matchesSection =
      selectedSection === "ALL" || emp.section === selectedSection;
    const matchesType =
      selectedType === "ALL" || emp.employmentType === selectedType;
    const matchesStatus =
      selectedStatus === "ALL" || emp.status === selectedStatus;

    return matchesSearch && matchesSection && matchesType && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className={`absolute ${isRtl ? "right-3" : "left-3"} top-2.5 w-4 h-4 text-slate-400`}
            />
            <input
              type="text"
              placeholder={t(
                "action.search",
                "Search by name, ID, role, department, duties...",
              )}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full ${isRtl ? "pr-9 pl-4" : "pl-9 pr-4"} py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 transition-colors`}
            />
          </div>

          {/* Section Filter */}
          <div className="w-48">
            <SearchableSelect
              value={selectedSection}
              onChange={setSelectedSection}
              options={sections.map((s) => ({
                value: s,
                label:
                  s === "ALL" ? (isRtl ? "جميع الأقسام" : "All Sections") : s,
              }))}
              placeholder={isRtl ? "تصفية بالقسم..." : "Filter section..."}
            />
          </div>

          {/* Employment Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">
              {isRtl ? "جميع أنواع العقود" : "All Types"}
            </option>
            <option value="Permanent">{t("status.Permanent")}</option>
            <option value="Volunteer">{t("status.Volunteer")}</option>
            <option value="Contract">{t("status.Contract")}</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">
              {isRtl ? "جميع الحالات" : "All Statuses"}
            </option>
            <option value="Active">{t("status.Active")}</option>
            <option value="On Leave">{t("status.On Leave")}</option>
            <option value="Suspended">{t("status.Suspended")}</option>
          </select>
        </div>

        {/* CSV Import & Export Actions */}
        <div className="flex items-center gap-2">
          {canEditEmployees && (
            <button
              onClick={onOpenImportModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
              title={t("action.import_csv")}
            >
              <Upload className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>{t("action.import_csv")}</span>
            </button>
          )}

          <button
            onClick={onExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
            title={t("action.export_csv")}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{t("action.export_csv")}</span>
          </button>
        </div>
      </div>

      {/* High-Density Data Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                <th className="py-3 px-4">{t("field.id")}</th>
                <th className="py-3 px-4">{t("field.fullName")}</th>
                <th className="py-3 px-4">{t("field.jobTitle")}</th>
                <th className="py-3 px-4">{t("field.workingPlace")}</th>
                <th className="py-3 px-4">{t("field.employmentType")}</th>
                <th className="py-3 px-4">{t("field.baseSalary")}</th>
                <th className="py-3 px-4">{t("field.status")}</th>
                <th className="py-3 px-4 text-right">{t("field.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                      <span>{t("app.syncing")}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      لا توجد نتائج مطابقة
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                      يرجى تعديل معايير البحث أو التصفية.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const isRestrictedSalary =
                    emp.baseSalary.includes("Restricted") ||
                    emp.baseSalary.includes("محجوب") ||
                    emp.baseSalary.startsWith("••••");

                  // Extract job duties count
                  const dutiesList = emp.jobDuties
                    ? emp.jobDuties
                        .split(/[,،]/)
                        .map((d) => d.trim())
                        .filter(Boolean)
                    : [];

                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* ID */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 tracking-tight">
                          {emp.id}
                        </span>
                      </td>

                      {/* Name & Contact */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {/* <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                            {emp.avatarUrl ? (
                              <img
                                src={emp.avatarUrl}
                                alt={emp.fullName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <span className="text-xs font-bold text-cyan-700 dark:text-cyan-400">
                                {emp.fullName
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)}
                              </span>
                            )}
                          </div> */}
                          <div>
                            <div className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                              {emp.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[190px]">
                              {emp.orgEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role & Duties Preview */}
                      <td className="py-3 px-4">
                        <div className="text-slate-900 dark:text-slate-100 font-semibold">
                          {emp.jobTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {emp.section}
                        </div>
                        {dutiesList.length > 0 && (
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-cyan-700 dark:text-cyan-400 font-medium">
                            <Briefcase className="w-3 h-3" />
                            <span>
                              {dutiesList.length}{" "}
                              {isRtl ? "مهام معتمدة" : "duties"}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">
                          {emp.workingPlace}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          {emp.officeLocation}
                        </div>
                      </td>

                      {/* Employment Type */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold ${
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
                      </td>

                      {/* Base Salary (Masked / Encrypted) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isRestrictedSalary ? (
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 font-mono"
                            title="محجوب - يتطلب صلاحيات مسؤول الرواتب"
                          >
                            <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
                            <span>•••••••</span>
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {emp.baseSalary}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            emp.status === "Active"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : emp.status === "On Leave"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {emp.status === "Active" && (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {emp.status === "On Leave" && (
                            <Clock className="w-3 h-3" />
                          )}
                          {emp.status === "Suspended" && (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          <span>{t(`status.${emp.status}`, emp.status)}</span>
                        </span>
                      </td>

                      {/* Actions & Custody Assets Action Button */}
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Custody Assets Action Button */}
                          <button
                            onClick={() => onManageAssets(emp)}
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
                            onClick={() => onViewEmployee(emp)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title={t("action.view")}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Print ID Card with QR */}
                          <button
                            onClick={() => onPrintCard(emp)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title={t("card.title")}
                          >
                            <CreditCard className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          </button>

                          {/* Edit */}
                          {canEditEmployees && (
                            <button
                              onClick={() => onEditEmployee(emp)}
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title={t("action.edit")}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Delete */}
                          {can("employees:delete") && (
                            <button
                              onClick={() => onDeleteEmployee(emp)}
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
      </div>
    </div>
  );
};
