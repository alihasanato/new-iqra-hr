import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Lock,
  ShieldAlert,
  Package,
  ListChecks,
  User,
  Briefcase,
  Award,
} from "lucide-react";
import type { Employee, OrganizationNode } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { EmployeeFileInput } from "./EmployeeFileInput.js";
import { SearchableMultiSelect } from "../../shared/components/SearchableSelect.js";
import { useEmployeeForm } from "../hooks/useEmployeeForm.js";
import { flattenOrganizationNodes } from "../../utils/organizationTree.js";

interface EmployeeFormPageProps {
  employee?: Employee | null; // If null, mode is Create
  onBack: () => void;
  onSave: (
    formData: Partial<Employee>,
    andOpenAssets?: boolean,
    managedOrganizationNodes?: string[],
  ) => Promise<boolean>;
  organizationNodes?: OrganizationNode[];
}

export const EmployeeFormPage: React.FC<EmployeeFormPageProps> = ({
  employee,
  onBack,
  onSave,
  organizationNodes = [],
}) => {
  const { canViewSalary, user } = useAuth();
  const { t, isRtl } = useLanguage();
  const isEdit = Boolean(employee);
  const canEditSalary =
    user?.role === "super_admin" ||
    user?.role === "payroll_officer" ||
    user?.permissions.includes("salary:write");

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  const {
    formData,
    handleFieldChange,
    handleManagedOrganizationNodesChange,
    managedOrganizationNodes,
    valueChangeHandlers,
    handleSubmit,
    handleAssetsOptionChange,
    openAssetsAfterSave,
    isSubmitting,
    error,
    dutiesPreview,
    handleOrganizationNodeChange,
  } = useEmployeeForm({
    employee,
    onSave,
    onSaved: onBack,
    isRtl,
    includeOrganizationFields: true,
    organizationNodes,
    saveErrorFallback: "Error occurred while saving",
  });

  const managerAssignmentOptions = flattenOrganizationNodes(
    organizationNodes,
  ).map((option) => ({ value: option.id, label: option.label }));

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-200">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              {getTranslation("ui.inline.cancel_back", isRtl ? "ar" : "en")}
            </span>
          </button>

          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {isEdit
                ? `${t("action.edit")}: ${employee?.fullName} (${employee?.id})`
                : t("nav.new_employee")}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {getTranslation(
                "ui.inline.all_schema_fields_validated_sensitive_records_en.2a27ea",
                isRtl ? "ar" : "en",
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg transition-colors"
          >
            {t("action.cancel")}
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm shadow-cyan-500/20 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t("app.saving")
                : isEdit
                  ? t("action.save")
                  : t("nav.new_employee")}
            </span>
          </button>
        </div>
      </div>

      {/* Form Content */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 text-xs text-slate-700 dark:text-slate-300"
      >
        {error && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Section 1: Job Duties (المهام والمسؤوليات الوظيفية - المطلوب بالنص) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-cyan-200 dark:border-cyan-900/50 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-cyan-700 dark:text-cyan-400 uppercase tracking-wider mb-2 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <ListChecks className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{t("field.jobDuties")}</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
              ({t("duties.hint")})
            </span>
          </h2>

          <div className="mt-3">
            <label className="block text-slate-800 dark:text-slate-200 mb-1.5 font-bold">
              {getTranslation(
                "ui.inline.job_duties_enter_comma_separated_tasks",
                isRtl ? "ar" : "en",
              )}
            </label>
            <textarea
              rows={3}
              value={formData.jobDuties || ""}
              data-field="jobDuties"
              onChange={handleFieldChange}
              placeholder={getTranslation(
                "ui.inline.e_g_curriculum_development_periodic_testing_revi",
                isRtl ? "ar" : "en",
              )}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 leading-relaxed shadow-xs"
            />

            {/* Live Duties Tag List */}
            {dutiesPreview.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block mb-2">
                  {t("duties.list")} ({dutiesPreview.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {dutiesPreview.map((duty, idx) => (
                    <span
                      key={idx}
                      className="bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 text-cyan-800 dark:text-cyan-300 text-xs px-3 py-1 rounded-lg flex items-center gap-1.5 font-medium shadow-xs"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shrink-0" />
                      <span>{duty}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Personal Information */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              1.{" "}
              {getTranslation(
                "ui.inline.personal_contact_information",
                isRtl ? "ar" : "en",
              )}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.fullName")} *
              </label>
              <input
                type="text"
                required
                value={formData.fullName || ""}
                data-field="fullName"
                onChange={handleFieldChange}
                placeholder={t("form.full_name_placeholder")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />{" "}
                {t("field.personalEmail")}
              </label>
              <input
                type="email"
                disabled={isEdit && !canViewSalary}
                value={formData.personalEmail || ""}
                data-field="personalEmail"
                onChange={handleFieldChange}
                placeholder={
                  employee?.personalEmail.startsWith("••••")
                    ? t("employee.sensitive_unchanged")
                    : "personal@gmail.com"
                }
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.orgEmail")}
              </label>
              <input
                type="email"
                value={formData.orgEmail || ""}
                data-field="orgEmail"
                onChange={handleFieldChange}
                placeholder="employee@iqra-portal.org"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.phone")}
              </label>
              <input
                type="tel"
                value={formData.phone || ""}
                data-field="phone"
                onChange={handleFieldChange}
                placeholder="+966 50 000 0000"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.gender")}
              </label>
              <select
                value={formData.gender || "Male"}
                data-field="gender"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              >
                <option value="Male">{t("status.Male")}</option>
                <option value="Female">{t("status.Female")}</option>
                <option value="Other">
                  {getTranslation("ui.inline.other", isRtl ? "ar" : "en")}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.maritalStatus")}
              </label>
              <select
                value={formData.maritalStatus || "Single"}
                data-field="maritalStatus"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              >
                <option value="Single">{t("status.Single")}</option>
                <option value="Married">{t("status.Married")}</option>
                <option value="Divorced">{t("status.Divorced")}</option>
                <option value="Widowed">{t("status.Widowed")}</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.birthPlace")}
              </label>
              <input
                type="text"
                value={formData.birthPlace || ""}
                data-field="birthPlace"
                onChange={handleFieldChange}
                placeholder={t("form.birth_place_placeholder")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.birthDate")}
              </label>
              <input
                type="date"
                value={formData.birthDate || ""}
                data-field="birthDate"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.currentResidence")}
              </label>
              <input
                type="text"
                value={formData.currentResidence || ""}
                data-field="currentResidence"
                onChange={handleFieldChange}
                placeholder={t("form.residence_placeholder")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />{" "}
                {t("field.idNumber")}
              </label>
              <input
                type="text"
                disabled={isEdit && !canViewSalary}
                value={formData.idNumber || ""}
                data-field="idNumber"
                onChange={handleFieldChange}
                placeholder={
                  employee?.idNumber.startsWith("••••")
                    ? t("employee.sensitive_unchanged")
                    : t("field.idNumber")
                }
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>

            <div>
              <EmployeeFileInput
                label={t("field.avatarUrl")}
                value={formData.avatarUrl || ""}
                accept="image/jpeg,image/png,image/webp"
                allowedTypes={["image/jpeg", "image/png", "image/webp"]}
                isRtl={isRtl}
                previewImage
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
                onChange={valueChangeHandlers.avatarUrl}
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.status")}
              </label>
              <select
                value={formData.status || "Active"}
                data-field="status"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs font-semibold"
              >
                <option value="Active">{t("status.Active")}</option>
                <option value="On Leave">{t("status.On Leave")}</option>
                <option value="Suspended">{t("status.Suspended")}</option>
                <option value="Terminated">{t("status.Terminated")}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Employment, Section & Hours */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              2.{" "}
              {getTranslation(
                "ui.inline.employment_department_work_hours",
                isRtl ? "ar" : "en",
              )}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.jobTitle")} *
              </label>
              <input
                type="text"
                required
                value={formData.jobTitle || ""}
                data-field="jobTitle"
                onChange={handleFieldChange}
                placeholder={t("field.jobTitle")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("employee.organization_unit")}
              </label>
              <select
                value={formData.organizationNodeId || ""}
                onChange={handleOrganizationNodeChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              >
                <option value="">
                  {t("employee.select_organization_unit")}
                </option>
                {flattenOrganizationNodes(organizationNodes).map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-full">
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                {t("employee.managed_organization_units")}
              </label>
              <SearchableMultiSelect
                values={managedOrganizationNodes}
                onChange={handleManagedOrganizationNodesChange}
                options={managerAssignmentOptions}
                placeholder={t("employee.select_managed_organization_units")}
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.employmentType")}
              </label>
              <select
                value={formData.employmentType || "Permanent"}
                data-field="employmentType"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-medium"
              >
                <option value="Permanent">{t("status.Permanent")}</option>
                <option value="Volunteer">{t("status.Volunteer")}</option>
                <option value="Contract">{t("status.Contract")}</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.workingStartDate")}
              </label>
              <input
                type="date"
                value={formData.workingStartDate || ""}
                data-field="workingStartDate"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 font-mono shadow-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.weeklyWorkingDays")}
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={formData.weeklyWorkingDays ?? 5}
                data-field="weeklyWorkingDays"
                data-value-type="number"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.annualVacationLimitDays")}
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={formData.annualVacationLimitDays ?? 21}
                data-field="annualVacationLimitDays"
                data-value-type="number"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.workingHours")}
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={formData.weeklyWorkingHours ?? 40}
                  readOnly
                  aria-label={t("field.weeklyWorkingHours")}
                  className="w-24 cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                />
                <input
                  type="text"
                  value={formData.workingHours || "08:00 - 16:00"}
                  data-field="workingHours"
                  onChange={handleFieldChange}
                  placeholder="08:00 - 16:00"
                  className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Academic & Skills */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-2">
            <Award className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              3.{" "}
              {getTranslation(
                "ui.inline.academic_degree_certification_skills",
                isRtl ? "ar" : "en",
              )}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.academicDegree")}
              </label>
              <input
                type="text"
                value={formData.academicDegree || ""}
                data-field="academicDegree"
                onChange={handleFieldChange}
                placeholder={t("form.academic_degree_placeholder")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.certificateIssuer")}
              </label>
              <input
                type="text"
                value={formData.certificateIssuer || ""}
                data-field="certificateIssuer"
                onChange={handleFieldChange}
                placeholder={t("form.certificate_issuer_placeholder")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.collegeDepartment")}
              </label>
              <input
                type="text"
                value={formData.collegeDepartment || ""}
                data-field="collegeDepartment"
                onChange={handleFieldChange}
                placeholder={t("form.college_specialty_placeholder")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>

            <div>
              <EmployeeFileInput
                label={t("field.certificateFile")}
                value={formData.certificateFile || ""}
                accept=".pdf"
                allowedTypes={["application/pdf"]}
                isRtl={isRtl}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
                onChange={valueChangeHandlers.certificateFile}
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.englishLevel")}
              </label>
              <select
                value={formData.englishLevel ?? 3}
                data-field="englishLevel"
                data-value-type="number"
                onChange={handleFieldChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              >
                <option value={1}>1 - {t("form.english_beginner")}</option>
                <option value={2}>2 - {t("form.english_elementary")}</option>
                <option value={3}>3 - {t("form.english_intermediate")}</option>
                <option value={4}>
                  4 - {t("form.english_upper_intermediate")}
                </option>
                <option value={5}>5 - {t("form.english_fluent")}</option>
              </select>
            </div>

            <div>
              <EmployeeFileInput
                label={t("field.resumeFile")}
                value={formData.resumeFile || ""}
                accept=".pdf"
                allowedTypes={["application/pdf"]}
                isRtl={isRtl}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
                onChange={valueChangeHandlers.resumeFile}
              />
            </div>

            <div className="col-span-full">
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.skills")}
              </label>
              <input
                type="text"
                value={formData.skills || ""}
                data-field="skills"
                onChange={handleFieldChange}
                placeholder={t("form.skills_placeholder")}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>
          </div>
        </div>

        {/* Section 5: Base Salary (RBAC Protected) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">
            <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>4. {t("field.baseSalary")}</span>
            </h2>
            {!canEditSalary && (
              <span className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-semibold">
                <ShieldAlert className="w-3.5 h-3.5" />{" "}
                {t("salary.edit_permission_required")}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />{" "}
                {t("field.baseSalary")}
              </label>
              <input
                type="text"
                disabled={!canEditSalary}
                value={formData.baseSalary || ""}
                data-field="baseSalary"
                onChange={handleFieldChange}
                placeholder={
                  employee?.baseSalary.startsWith("••••")
                    ? t("employee.sensitive_unchanged")
                    : t("form.salary_placeholder")
                }
                className={`w-full bg-slate-50 dark:bg-slate-950 border rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs ${
                  !canEditSalary
                    ? "opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Option to Open Custody Assets Immediately After Save */}
        {!isEdit && (
          <div className="bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800/60 p-4 rounded-2xl flex items-center justify-between shadow-xs transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300">
                <Package className="w-5 h-5 shrink-0" />
              </div>
              <div>
                <span className="text-slate-900 dark:text-slate-100 font-bold block text-xs">
                  {getTranslation(
                    "ui.inline.register_custody_assets_immediately_after_creati",
                    isRtl ? "ar" : "en",
                  )}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {getTranslation(
                    "ui.inline.automatically_navigate_to_the_custody_registrati",
                    isRtl ? "ar" : "en",
                  )}
                </span>
              </div>
            </div>

            <input
              type="checkbox"
              checked={openAssetsAfterSave}
              onChange={handleAssetsOptionChange}
              className="w-4 h-4 rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
            />
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors shadow-xs"
          >
            {t("action.cancel")}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-xl transition-colors shadow-md shadow-cyan-500/20 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t("app.saving")
                : isEdit
                  ? t("action.save")
                  : t("nav.new_employee")}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
