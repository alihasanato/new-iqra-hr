import React, { useState, useEffect } from "react";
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
  Sparkles,
} from "lucide-react";
import { Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { EmployeeFileInput } from "./EmployeeFileInput.js";
import type { OrganizationCountry, OrganizationProject, OrganizationSubProject } from "../types/index.js";

interface EmployeeFormPageProps {
  employee?: Employee | null; // If null, mode is Create
  onBack: () => void;
  onSave: (
    formData: Partial<Employee>,
    andOpenAssets?: boolean,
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

  const [formData, setFormData] = useState<Partial<Employee>>({
    fullName: "",
    countryId: "",
    cityId: "",
    officeId: "",
    projectId: "",
    subProjectId: "",
    isManager: false,
    personalEmail: "",
    orgEmail: "",
    phone: "",
    gender: "Male",
    birthPlace: "",
    birthDate: "",
    currentResidence: "",
    maritalStatus: "Single",
    weeklyWorkingDays: 5,
    weeklyWorkingHours: 40,
    annualVacationLimitDays: 21,
    workingHours: "08:00 - 16:00",
    idNumber: "",
    workingStartDate: new Date().toISOString().split("T")[0],
    section: "التعليم وتطوير المناهج (Education & Curriculum)",
    officeProject: "المقر الرئيسي (Central HQ)",
    workingPlace: "الرياض - العليا (Riyadh - Al Olaya)",
    officeLocation: "المبنى الرئيسي، جناح 402",
    jobTitle: "",
    employmentType: "Permanent",
    academicDegree: "بكالوريوس (Bachelor Degree)",
    certificateIssuer: "",
    certificateFile: "",
    collegeDepartment: "",
    skills: "",
    jobDuties: "",
    englishLevel: 4,
    baseSalary: "$3,800",
    resumeFile: "",
    avatarUrl: "",
    status: "Active",
  });

  const [openAssetsAfterSave, setOpenAssetsAfterSave] = useState(!isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (employee) {
      setFormData({
        fullName: employee.fullName || "",
        countryId: employee.countryId || "",
        country: employee.country || "",
        cityId: employee.cityId || "",
        city: employee.city || "",
        officeId: employee.officeId || "",
        projectId: employee.projectId || "",
        subProjectId: employee.subProjectId || "",
        isManager: employee.isManager || false,
        personalEmail: employee.personalEmail.startsWith("••••")
          ? ""
          : employee.personalEmail,
        orgEmail: employee.orgEmail || "",
        phone: employee.phone || "",
        gender: employee.gender || "Male",
        birthPlace: employee.birthPlace || "",
        birthDate: employee.birthDate || "",
        currentResidence: employee.currentResidence || "",
        maritalStatus: employee.maritalStatus || "Single",
        weeklyWorkingDays: employee.weeklyWorkingDays ?? 5,
        weeklyWorkingHours: employee.weeklyWorkingHours ?? 40,
        annualVacationLimitDays: employee.annualVacationLimitDays ?? 21,
        workingHours: employee.workingHours || "08:00 - 16:00",
        idNumber: employee.idNumber.startsWith("••••") ? "" : employee.idNumber,
        workingStartDate: employee.workingStartDate || "",
        section: employee.section || "",
        officeProject: employee.officeProject || "",
        workingPlace: employee.workingPlace || "",
        officeLocation: employee.officeLocation || "",
        jobTitle: employee.jobTitle || "",
        employmentType: employee.employmentType || "Permanent",
        academicDegree: employee.academicDegree || "",
        certificateIssuer: employee.certificateIssuer || "",
        certificateFile: employee.certificateFile || "",
        collegeDepartment: employee.collegeDepartment || "",
        skills: employee.skills || "",
        jobDuties: employee.jobDuties || "",
        englishLevel: employee.englishLevel ?? 3,
        baseSalary: employee.baseSalary.startsWith("••••")
          ? ""
          : employee.baseSalary,
        resumeFile: employee.resumeFile || "",
        avatarUrl: employee.avatarUrl || "",
        status: employee.status || "Active",
      });
    }
  }, [employee]);

  useEffect(() => {
    if (!employee) return;

    setFormData((current) => {
      const country = countries.find(
        (item) => item.id === current.countryId || item.name === current.country,
      );
      const cityEntries = countries.flatMap((item) =>
        item.cities.map((city) => ({ ...city, countryId: item.id })),
      );
      const city =
        cityEntries.find((item) => item.id === current.cityId) ||
        cityEntries.find(
          (item) =>
            (!country || item.countryId === country.id) &&
            (item.name === current.city || item.name === current.workingPlace),
        );
      const office =
        city?.offices.find((item) => item.id === current.officeId) ||
        city?.offices.find((item) => item.name === current.officeLocation);
      const project = projects.find(
        (item) =>
          item.id === current.projectId || item.name === current.officeProject,
      );
      const next = {
        ...current,
        countryId: current.countryId || country?.id || "",
        cityId: current.cityId || city?.id || "",
        officeId: current.officeId || office?.id || "",
        projectId: current.projectId || project?.id || "",
      };

      return next.countryId === current.countryId &&
        next.cityId === current.cityId &&
        next.officeId === current.officeId &&
        next.projectId === current.projectId
        ? current
        : next;
    });
  }, [employee, countries, projects]);

  const handleChange = (field: keyof Employee, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };
  const selectedCountry = countries.find((country) => country.id === formData.countryId);
  const selectedCity = selectedCountry?.cities.find((city) => city.id === formData.cityId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.fullName || !formData.jobTitle) {
      setError(
        isRtl
          ? "يرجى تعبئة الحقول الإلزامية: الاسم الكامل والمسمى الوظيفي."
          : "Please fill in required fields: Full Name and Job Title.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const ok = await onSave(formData, openAssetsAfterSave);
      if (ok) {
        onBack();
      } else {
        setError(
          isRtl
            ? "تعذر حفظ سجل الموظف. تحقق من اتصال الخادم أو صلاحيات الدور."
            : "Failed to save employee. Check server response or role permissions.",
        );
      }
    } catch (err: any) {
      setError(err?.message || "Error occurred while saving");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Preview duties array
  const dutiesPreview = formData.jobDuties
    ? formData.jobDuties
        .split(/[,،]/)
        .map((d) => d.trim())
        .filter(Boolean)
    : [];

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
              onChange={(e) => handleChange("jobDuties", e.target.value)}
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
                onChange={(e) => handleChange("fullName", e.target.value)}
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
                onChange={(e) => handleChange("personalEmail", e.target.value)}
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
                onChange={(e) => handleChange("orgEmail", e.target.value)}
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
                onChange={(e) => handleChange("phone", e.target.value)}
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
                onChange={(e) => handleChange("gender", e.target.value as any)}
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
                onChange={(e) =>
                  handleChange("maritalStatus", e.target.value as any)
                }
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
                onChange={(e) => handleChange("birthPlace", e.target.value)}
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
                onChange={(e) => handleChange("birthDate", e.target.value)}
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
                onChange={(e) =>
                  handleChange("currentResidence", e.target.value)
                }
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
                onChange={(e) => handleChange("idNumber", e.target.value)}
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
                onChange={(value) => handleChange("avatarUrl", value)}
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.status")}
              </label>
              <select
                value={formData.status || "Active"}
                onChange={(e) => handleChange("status", e.target.value as any)}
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
                onChange={(e) => handleChange("jobTitle", e.target.value)}
                placeholder="المسمى الوظيفي"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.section")}
              </label>
              <input
                type="text"
                value={formData.section || ""}
                onChange={(e) => handleChange("section", e.target.value)}
                placeholder="القسم أو الإدارة"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.officeProject")}
              </label>
              <select value={formData.projectId || ""} onChange={(e) => { const project = projects.find((item) => item.id === e.target.value); handleChange("projectId", e.target.value); handleChange("subProjectId", ""); handleChange("officeProject", project?.name || ""); }} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs">
                <option value="">{formData.officeProject || t("employee.no_project")}</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
              {projects.find((project) => project.id === formData.projectId)?.subProjects?.length ? (
                <select
                  value={formData.subProjectId || ""}
                  onChange={(e) => handleChange("subProjectId", e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="">{t("employee.no_subproject")}</option>
                  {(() => {
                    const project = projects.find((item) => item.id === formData.projectId);
                    const flattenLevels = (items: OrganizationSubProject[] = []): OrganizationSubProject[] =>
                      items.flatMap((item) => [item, ...flattenLevels(item.children ?? [])]);
                    return flattenLevels(project?.subProjects ?? []).map((subProject) => (
                      <option key={subProject.id} value={subProject.id}>
                        {subProject.name}
                      </option>
                    ));
                  })()}
                </select>
              ) : null}
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.workingPlace")}
              </label>
              <select value={formData.countryId || ""} onChange={(e) => { const country = countries.find((item) => item.id === e.target.value); handleChange("countryId", e.target.value); handleChange("country", country?.name || ""); handleChange("cityId", ""); handleChange("city", ""); handleChange("workingPlace", ""); handleChange("officeId", ""); handleChange("officeLocation", ""); }} className="mb-2 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs">
                <option value="">{formData.country || t("employee.select_country")}</option>{countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
              </select>
              <select value={formData.cityId || ""} disabled={!selectedCountry} onChange={(e) => { const city = selectedCountry?.cities.find((item) => item.id === e.target.value); handleChange("cityId", e.target.value); handleChange("city", city?.name || ""); handleChange("officeId", ""); handleChange("officeLocation", ""); handleChange("workingPlace", city?.name || ""); }} className="mb-2 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs disabled:opacity-50">
                <option value="">{formData.city || formData.workingPlace || t("employee.select_city")}</option>{selectedCountry?.cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
              </select>
              <select value={formData.officeId || ""} disabled={!selectedCity} onChange={(e) => { handleChange("officeId", e.target.value); const office = selectedCity?.offices.find((item) => item.id === e.target.value); handleChange("officeLocation", office?.name || ""); }} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs disabled:opacity-50">
                <option value="">{formData.officeLocation || t("employee.select_office")}</option>{selectedCity?.offices.map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.officeLocation")}
              </label>
              <input type="text" disabled={Boolean(formData.officeId)} value={formData.officeLocation || ""} onChange={(e) => handleChange("officeLocation", e.target.value)} placeholder="المبنى الرئيسي، جناح 402" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 text-xs shadow-xs disabled:opacity-60" />
            </div>
            <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 p-3 text-xs font-semibold dark:border-slate-700"><input type="checkbox" checked={Boolean(formData.isManager)} onChange={(e) => handleChange("isManager", e.target.checked)} />{t("employee.is_manager")}</label>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.employmentType")}
              </label>
              <select
                value={formData.employmentType || "Permanent"}
                onChange={(e) =>
                  handleChange("employmentType", e.target.value as any)
                }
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
                onChange={(e) =>
                  handleChange("workingStartDate", e.target.value)
                }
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
                onChange={(e) =>
                  handleChange("weeklyWorkingDays", Number(e.target.value))
                }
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
                onChange={(e) =>
                  handleChange("annualVacationLimitDays", Number(e.target.value))
                }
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
                  min={1}
                  max={80}
                  value={formData.weeklyWorkingHours ?? 40}
                  onChange={(e) =>
                    handleChange("weeklyWorkingHours", Number(e.target.value))
                  }
                  placeholder="ساعات/أسبوع"
                  className="w-24 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 font-mono shadow-xs"
                />
                <input
                  type="text"
                  value={formData.workingHours || "08:00 - 16:00"}
                  onChange={(e) => handleChange("workingHours", e.target.value)}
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
                onChange={(e) => handleChange("academicDegree", e.target.value)}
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
                onChange={(e) =>
                  handleChange("certificateIssuer", e.target.value)
                }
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
                onChange={(e) =>
                  handleChange("collegeDepartment", e.target.value)
                }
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
                onChange={(value) => handleChange("certificateFile", value)}
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.englishLevel")}
              </label>
              <select
                value={formData.englishLevel ?? 3}
                onChange={(e) =>
                  handleChange("englishLevel", Number(e.target.value))
                }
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
                onChange={(value) => handleChange("resumeFile", value)}
              />
            </div>

            <div className="col-span-full">
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                {t("field.skills")}
              </label>
              <input
                type="text"
                value={formData.skills || ""}
                onChange={(e) => handleChange("skills", e.target.value)}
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
                onChange={(e) => handleChange("baseSalary", e.target.value)}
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
              onChange={(e) => setOpenAssetsAfterSave(e.target.checked)}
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
