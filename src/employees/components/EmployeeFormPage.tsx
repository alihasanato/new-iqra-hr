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
import { Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { EmployeeFileInput } from "./EmployeeFileInput.js";
import { SearchableMultiSelect } from "../../shared/components/SearchableSelect.js";
import type {
  OrganizationCountry,
  OrganizationProject,
  OrganizationSubProject,
} from "../../types/index.js";
import { useEmployeeForm } from "../hooks/useEmployeeForm.js";
import { projectManagerAssignmentKey } from "../../utils/projectManagerAssignments.js";

interface EmployeeFormPageProps {
  employee?: Employee | null; // If null, mode is Create
  onBack: () => void;
  onSave: (
    formData: Partial<Employee>,
    andOpenAssets?: boolean,
    managedProjectAssignments?: string[],
  ) => Promise<boolean>;
  countries?: OrganizationCountry[];
  projects?: OrganizationProject[];
}

export const EmployeeFormPage: React.FC<EmployeeFormPageProps> = ({
  employee,
  onBack,
  onSave,
  countries = [],
  projects = [],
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
    handleManagerChange,
    handleManagedProjectsChange,
    managedProjectAssignments,
    valueChangeHandlers,
    handleSubmit,
    handleAssetsOptionChange,
    openAssetsAfterSave,
    isSubmitting,
    error,
    dutiesPreview,
    selectedCountry,
    selectedCity,
    selectedProject,
    handleProjectChange,
    handleSubProjectChange,
    handleCountryChange,
    handleCityChange,
    handleOfficeChange,
  } = useEmployeeForm({
    employee,
    onSave,
    onSaved: onBack,
    isRtl,
    includeOrganizationFields: true,
    countries,
    projects,
    saveErrorFallback: "Error occurred while saving",
  });

  const managerAssignmentOptions = projects.flatMap((project) => {
    const collectSubProjectOptions = (
      subProjects: OrganizationSubProject[],
      parentNames: string[],
    ): Array<{ value: string; label: string }> =>
      subProjects.flatMap((subProject) => [
        {
          value: projectManagerAssignmentKey({
            type: "subproject",
            projectId: project.id,
            subProjectId: subProject.id,
          }),
          label: `${t("org.subproject")}: ${[
            project.name,
            ...parentNames,
            subProject.name,
          ].join(" / ")}`,
        },
        ...collectSubProjectOptions(subProject.children ?? [], [
          ...parentNames,
          subProject.name,
        ]),
      ]);
    return [
      {
        value: projectManagerAssignmentKey({
          type: "project",
          projectId: project.id,
        }),
        label: `${t("org.project")}: ${project.name}`,
      },
      ...collectSubProjectOptions(project.subProjects ?? [], []),
    ];
  });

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
            <span>{isRtl ? "إلغاء والعودة" : "Cancel & Back"}</span>
          </button>

          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {isEdit
                ? `${t("action.edit")}: ${employee?.fullName} (${employee?.id})`
                : t("nav.new_employee")}
              <span className="text-[10px] text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 px-2 py-0.5 rounded font-mono">
                {isRtl ? "موثق بسجل الرقابة" : "Audit Logged"}
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isRtl
                ? "جميع الحقول تخضع للتحقق الإداري، وتُشفر البيانات الحساسة فورياً."
                : "All schema fields validated, sensitive records encrypted at rest."}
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
              {isRtl
                ? "قائمة المهام الوظيفية (أدخل المهام مفصولة بفواصل)"
                : "Job Duties (enter comma-separated tasks)"}
            </label>
            <textarea
              rows={3}
              value={formData.jobDuties || ""}
              data-field="jobDuties"
              onChange={handleFieldChange}
              placeholder={
                isRtl
                  ? "مثال: تطوير المناهج والبرامج الأكاديمية، مراجعة الاختبارات الدورية، تدريب الكادر الوظيفي، إعداد التقارير الشهرية، التنسيق مع إدارة الموارد..."
                  : "e.g. Curriculum development, periodic testing review, staff mentoring, monthly administrative reports..."
              }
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
              {isRtl
                ? "المعلومات الشخصية والاتصال"
                : "Personal & Contact Information"}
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
                placeholder="الاسم الثلاثي أو الرباعي"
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
                <option value="Other">{isRtl ? "أخرى" : "Other"}</option>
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
                placeholder="المدينة / الدولة"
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
                placeholder="المدينة، الحي"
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
                    : "الهوية الوطنية / الإقامة"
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
              {isRtl
                ? "بيانات الوظيفة والقسم وموقع العمل"
                : "Employment, Department & Work Hours"}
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
                placeholder="المسمى الوظيفي"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.section")}
              </label>
              <select
                value={formData.projectId || ""}
                onChange={handleProjectChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              >
                <option value="">{t("employee.select_section")}</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.officeProject")}
              </label>
              <select
                value={formData.subProjectId || ""}
                disabled={!selectedProject}
                onChange={handleSubProjectChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs disabled:opacity-50"
              >
                <option value="">{t("employee.select_office_project")}</option>
                {selectedProject?.subProjects?.map((subProject) => (
                  <option key={subProject.id} value={subProject.id}>
                    {subProject.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.workingPlace")}
              </label>
              <select
                value={formData.countryId || ""}
                onChange={handleCountryChange}
                className="mb-2 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs"
              >
                <option value="">
                  {formData.country || t("employee.select_country")}
                </option>
                {countries.map((country) => (
                  <option key={country.id} value={country.id}>
                    {country.name}
                  </option>
                ))}
              </select>
              <select
                value={formData.cityId || ""}
                disabled={!selectedCountry}
                onChange={handleCityChange}
                className="mb-2 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs disabled:opacity-50"
              >
                <option value="">
                  {formData.city ||
                    formData.workingPlace ||
                    t("employee.select_city")}
                </option>
                {selectedCountry?.cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
              <select
                value={formData.officeId || ""}
                disabled={!selectedCity}
                onChange={handleOfficeChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs disabled:opacity-50"
              >
                <option value="">
                  {formData.officeLocation || t("employee.select_office")}
                </option>
                {selectedCity?.offices.map((office) => (
                  <option key={office.id} value={office.id}>
                    {office.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.officeLocation")}
              </label>
              <input
                type="text"
                value={formData.officeLocation || ""}
                data-field="officeLocation"
                onChange={handleFieldChange}
                placeholder="المبنى الرئيسي، جناح 402"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              />
            </div>
            <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 p-3 text-xs font-semibold dark:border-slate-700">
              <input
                type="checkbox"
                checked={Boolean(formData.isManager)}
                onChange={(event) =>
                  handleManagerChange(event.currentTarget.checked)
                }
              />
              {t("employee.is_manager")}
            </label>
            {formData.isManager && (
              <div className="col-span-full">
                <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                  {t("employee.managed_projects")}
                </label>
                <SearchableMultiSelect
                  values={managedProjectAssignments}
                  onChange={handleManagedProjectsChange}
                  options={managerAssignmentOptions}
                  placeholder={t("employee.select_managed_projects")}
                />
              </div>
            )}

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
              {isRtl
                ? "المؤهلات العلمية والمهارات"
                : "Academic Degree, Certification & Skills"}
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
                placeholder="بكالوريوس، ماجستير، دكتوراه..."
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
                placeholder="الجامعة أو المعهد المانح"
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
                placeholder="الكلية / التخصص"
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
                <option value={1}>1 - مبتدئ (Beginner)</option>
                <option value={2}>2 - أساسي (Elementary)</option>
                <option value={3}>3 - متوسط (Intermediate)</option>
                <option value={4}>4 - فوق المتوسط (Upper Intermediate)</option>
                <option value={5}>5 - متقدم / طليق (Fluent / Native)</option>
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
                placeholder="المهارات التقنية والعملية مفصولة بفواصل..."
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
                <ShieldAlert className="w-3.5 h-3.5" /> يتطلب تصريح مسؤول
                الرواتب للتعديل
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
                    : "e.g. $4,500 / شهر"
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
                  {isRtl
                    ? "تسجيل العهد والأجهزة التقنية المسلمة فوراً بعد الحفظ"
                    : "Register Custody Assets Immediately After Creation"}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isRtl
                    ? "فتح صفحة إدخال الأجهزة والعهد التقنية (الحاسوب، الشاشة، الرقم التسلسلي، والضمان) فور إتمام إضافة الموظف."
                    : "Automatically navigate to the custody registration page upon creating employee."}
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
