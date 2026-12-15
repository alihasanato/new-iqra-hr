import React from "react";
import { X, Save, Lock, ShieldAlert, Package, ListChecks } from "lucide-react";
import { Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { EmployeeFileInput } from "./EmployeeFileInput.js";
import { useEmployeeForm } from "../hooks/useEmployeeForm.js";

interface EmployeeFormModalProps {
  employee?: Employee | null; // If null, mode is Create
  onClose: () => void;
  onSave: (
    formData: Partial<Employee>,
    andOpenAssets?: boolean,
  ) => Promise<boolean>;
}

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  employee,
  onClose,
  onSave,
}) => {
  const { user } = useAuth();
  const { t, isRtl } = useLanguage();
  const isEdit = Boolean(employee);
  const canEditSalary =
    user?.role === "super_admin" ||
    user?.role === "payroll_officer" ||
    user?.permissions.includes("salary:write");

  const {
    formData,
    handleFieldChange,
    valueChangeHandlers,
    handleSubmit,
    handleAssetsOptionChange,
    openAssetsAfterSave,
    isSubmitting,
    error,
    dutiesPreview,
  } = useEmployeeForm({ employee, onSave, onSaved: onClose, isRtl });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div>
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              {isEdit
                ? `${t("action.edit")}: ${employee?.fullName} (${employee?.id})`
                : t("nav.new_employee")}
              <span className="text-[10px] text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded font-mono">
                {isRtl ? "موثق في سجل الرقابة" : "Audit Logged"}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isRtl
                ? "جميع الحقول تخضع للتحقق الأمني، وتشفر البيانات الحساسة فورياً."
                : "All schema fields validated, sensitive records encrypted at rest."}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-slate-300"
        >
          {error && (
            <div className="p-3 bg-rose-950/60 border border-rose-800/60 rounded-lg text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Section 1: Job Duties (المهام والمسؤوليات الوظيفية - جديد) */}
          <div className="bg-slate-950/40 p-4 rounded-xl border border-cyan-900/40">
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2 flex items-center gap-2 border-b border-slate-800 pb-2">
              <ListChecks className="w-4 h-4 text-cyan-400" />
              <span>{t("field.jobDuties")}</span>
              <span className="text-[10px] text-slate-400 font-normal">
                ({t("duties.hint")})
              </span>
            </h3>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">
                {isRtl
                  ? "قائمة المهام الوظيفية (أدخل المهام مفصولة بفاصلة)"
                  : "Job Duties List (comma-separated tasks)"}
              </label>
              <textarea
                rows={3}
                value={formData.jobDuties || ""}
                data-field="jobDuties"
                onChange={handleFieldChange}
                placeholder={
                  isRtl
                    ? "مثال: تطوير المناهج التعليمية، مراجعة الاختبارات المعيارية، تدريب الكادر التدريسي، إعداد التقارير الشهرية..."
                    : "e.g. Curriculum design, standardized testing review, teacher mentoring, monthly compliance reports..."
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500 leading-relaxed"
              />

              {/* Live Duties Preview */}
              {dutiesPreview.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-slate-800/80">
                  <span className="text-[10px] text-slate-400 font-semibold block mb-1.5">
                    {t("duties.list")} ({dutiesPreview.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {dutiesPreview.map((duty, idx) => (
                      <span
                        key={idx}
                        className="bg-cyan-950/60 border border-cyan-800/60 text-cyan-300 text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1 font-medium"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                        <span>{duty}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Personal & Contact Information */}
          <div>
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3 pb-1 border-b border-slate-800 flex items-center justify-between">
              <span>
                1.{" "}
                {isRtl
                  ? "المعلومات الشخصية والاتصال"
                  : "Personal & Contact Information"}
              </span>
              <span className="text-[10px] text-slate-500 font-normal">
                {isRtl ? "حقول مشفرة أثناء الحفظ" : "Encrypted at rest"}
              </span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.fullName")} *
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName || ""}
                  data-field="fullName"
                  onChange={handleFieldChange}
                  placeholder="e.g. د. أحمد الرشيد"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-cyan-500" />{" "}
                  {t("field.personalEmail")}
                </label>
                <input
                  type="email"
                  value={formData.personalEmail || ""}
                  data-field="personalEmail"
                  onChange={handleFieldChange}
                  placeholder="personal@gmail.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.orgEmail")}
                </label>
                <input
                  type="email"
                  value={formData.orgEmail || ""}
                  data-field="orgEmail"
                  onChange={handleFieldChange}
                  placeholder="a.rashid@iqra.org"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.phone")}
                </label>
                <input
                  type="text"
                  value={formData.phone || ""}
                  data-field="phone"
                  onChange={handleFieldChange}
                  placeholder="+966 50 000 0000"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.gender")}
                </label>
                <select
                  value={formData.gender || "Male"}
                  data-field="gender"
                  onChange={handleFieldChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                >
                  <option value="Male">{t("status.Male")}</option>
                  <option value="Female">{t("status.Female")}</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.maritalStatus")}
                </label>
                <select
                  value={formData.maritalStatus || "Single"}
                  data-field="maritalStatus"
                  onChange={handleFieldChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                >
                  <option value="Single">{t("status.Single")}</option>
                  <option value="Married">{t("status.Married")}</option>
                  <option value="Divorced">{t("status.Divorced")}</option>
                  <option value="Widowed">{t("status.Widowed")}</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.birthPlace")}
                </label>
                <input
                  type="text"
                  value={formData.birthPlace || ""}
                  data-field="birthPlace"
                  onChange={handleFieldChange}
                  placeholder="الرياض، عمان، القاهرة..."
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.birthDate")}
                </label>
                <input
                  type="date"
                  value={formData.birthDate || ""}
                  data-field="birthDate"
                  onChange={handleFieldChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.currentResidence")}
                </label>
                <input
                  type="text"
                  value={formData.currentResidence || ""}
                  data-field="currentResidence"
                  onChange={handleFieldChange}
                  placeholder="المدينة، الحي..."
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-cyan-500" />{" "}
                  {t("field.idNumber")}
                </label>
                <input
                  type="text"
                  value={formData.idNumber || ""}
                  data-field="idNumber"
                  onChange={handleFieldChange}
                  placeholder="الهوية الوطنية / الإقامة"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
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
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                  onChange={valueChangeHandlers.avatarUrl}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.status")}
                </label>
                <select
                  value={formData.status || "Active"}
                  data-field="status"
                  onChange={handleFieldChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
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
          <div>
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3 pb-1 border-b border-slate-800">
              2.{" "}
              {isRtl
                ? "بيانات الوظيفة والقسم وموقع العمل"
                : "Employment, Department & Work Hours"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.jobTitle")} *
                </label>
                <input
                  type="text"
                  required
                  value={formData.jobTitle || ""}
                  data-field="jobTitle"
                  onChange={handleFieldChange}
                  placeholder="المسمى الوظيفي"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.section")}
                </label>
                <input
                  type="text"
                  value={formData.section || ""}
                  data-field="section"
                  onChange={handleFieldChange}
                  placeholder="القسم أو الإدارة"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.officeProject")}
                </label>
                <input
                  type="text"
                  value={formData.officeProject || ""}
                  data-field="officeProject"
                  onChange={handleFieldChange}
                  placeholder="المشروع أو الفرع"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.workingPlace")}
                </label>
                <input
                  type="text"
                  value={formData.workingPlace || ""}
                  data-field="workingPlace"
                  onChange={handleFieldChange}
                  placeholder="الرياض - العليا..."
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.officeLocation")}
                </label>
                <input
                  type="text"
                  value={formData.officeLocation || ""}
                  data-field="officeLocation"
                  onChange={handleFieldChange}
                  placeholder="المبنى الرئيسي، جناح 402"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.employmentType")}
                </label>
                <select
                  value={formData.employmentType || "Permanent"}
                  data-field="employmentType"
                  onChange={handleFieldChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                >
                  <option value="Permanent">{t("status.Permanent")}</option>
                  <option value="Volunteer">{t("status.Volunteer")}</option>
                  <option value="Contract">{t("status.Contract")}</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.workingStartDate")}
                </label>
                <input
                  type="date"
                  value={formData.workingStartDate || ""}
                  data-field="workingStartDate"
                  onChange={handleFieldChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.workingHours")}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={formData.weeklyWorkingHours ?? 40}
                    data-field="weeklyWorkingHours"
                    data-value-type="number"
                    onChange={handleFieldChange}
                    className="w-20 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                    title="Weekly hours"
                  />
                  <input
                    type="text"
                    value={formData.workingHours || "08:00 - 16:00"}
                    data-field="workingHours"
                    onChange={handleFieldChange}
                    placeholder="08:00 - 16:00"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Academic & Skills */}
          <div>
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3 pb-1 border-b border-slate-800">
              3.{" "}
              {isRtl
                ? "المؤهلات العلمية والمهارات"
                : "Academic Degree, Certification & Skills"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.academicDegree")}
                </label>
                <input
                  type="text"
                  value={formData.academicDegree || ""}
                  data-field="academicDegree"
                  onChange={handleFieldChange}
                  placeholder="بكالوريوس، ماجستير، دكتوراه..."
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.certificateIssuer")}
                </label>
                <input
                  type="text"
                  value={formData.certificateIssuer || ""}
                  data-field="certificateIssuer"
                  onChange={handleFieldChange}
                  placeholder="الجامعة أو المعهد المانح"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.collegeDepartment")}
                </label>
                <input
                  type="text"
                  value={formData.collegeDepartment || ""}
                  data-field="collegeDepartment"
                  onChange={handleFieldChange}
                  placeholder="الكلية / التخصص"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <EmployeeFileInput
                  label={t("field.certificateFile")}
                  value={formData.certificateFile || ""}
                  accept=".pdf"
                  allowedTypes={["application/pdf"]}
                  isRtl={isRtl}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                  onChange={valueChangeHandlers.certificateFile}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  {t("field.englishLevel")}
                </label>
                <select
                  value={formData.englishLevel ?? 3}
                  data-field="englishLevel"
                  data-value-type="number"
                  onChange={handleFieldChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                >
                  <option value={1}>1 - مبتدئ (Beginner)</option>
                  <option value={2}>2 - أساسي (Elementary)</option>
                  <option value={3}>3 - متوسط (Intermediate)</option>
                  <option value={4}>
                    4 - فوق المتوسط (Upper Intermediate)
                  </option>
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
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                  onChange={valueChangeHandlers.resumeFile}
                />
              </div>

              <div className="col-span-full">
                <label className="block text-slate-400 mb-1">
                  {t("field.skills")}
                </label>
                <input
                  type="text"
                  value={formData.skills || ""}
                  data-field="skills"
                  onChange={handleFieldChange}
                  placeholder="المهارات التقنية والعملية مفصولة بفواصل..."
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* Section 5: Base Salary (RBAC Protected) */}
          <div>
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3 pb-1 border-b border-slate-800 flex items-center justify-between">
              <span>4. {t("field.baseSalary")}</span>
              {!canEditSalary && (
                <span className="text-[10px] text-amber-400 flex items-center gap-1 font-semibold">
                  <ShieldAlert className="w-3 h-3" /> يتطلب تصريح مسؤول الرواتب
                  للتعديل
                </span>
              )}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-cyan-500" />{" "}
                  {t("field.baseSalary")}
                </label>
                <input
                  type="text"
                  disabled={!canEditSalary}
                  value={formData.baseSalary || ""}
                  data-field="baseSalary"
                  onChange={handleFieldChange}
                  placeholder="e.g. $4,500 / شهر"
                  className={`w-full bg-slate-950 border rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500 ${
                    !canEditSalary
                      ? "opacity-50 cursor-not-allowed border-slate-800"
                      : "border-slate-800"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Option to Open Custody Assets Immediately After Save */}
          {!isEdit && (
            <div className="bg-cyan-950/40 border border-cyan-800/60 p-3.5 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Package className="w-5 h-5 text-cyan-400 shrink-0" />
                <div>
                  <span className="text-slate-200 font-bold block text-xs">
                    {isRtl
                      ? "تسجيل العهد والأجهزة التقنية المسلمة فوراً بعد الحفظ"
                      : "Register Custody Assets Immediately After Creation"}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {isRtl
                      ? "فتح نافذة إدخال الأجهزة (الحاسوب، الشاشة، الرقم التسلسلي، والضمان) فور إتمام إضافة الموظف."
                      : "Automatically open the custody registration modal upon creating employee."}
                  </span>
                </div>
              </div>

              <input
                type="checkbox"
                checked={openAssetsAfterSave}
                onChange={handleAssetsOptionChange}
                className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
              />
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg transition-colors"
            >
              {t("action.cancel")}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm shadow-cyan-500/20 disabled:opacity-50"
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
    </div>
  );
};
