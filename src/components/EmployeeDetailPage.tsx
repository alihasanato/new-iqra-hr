import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Edit3,
  ShieldCheck,
  Lock,
  Award,
  User,
  Briefcase,
  Package,
  CheckCircle,
  ListChecks,
} from "lucide-react";
import { Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { EmployeeFileLink } from "./EmployeeFileInput.js";

interface EmployeeDetailPageProps {
  employee: Employee;
  onBack: () => void;
  onEdit: (employee: Employee) => void;
  onPrintCard: (employee: Employee) => void;
  onManageAssets: (employee: Employee) => void;
}

export const EmployeeDetailPage: React.FC<EmployeeDetailPageProps> = ({
  employee,
  onBack,
  onEdit,
  onPrintCard,
  onManageAssets,
}) => {
  const { canEditEmployees, canViewSalary } = useAuth();
  const { t, isRtl } = useLanguage();

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  // Split comma-separated job duties into structured checklist
  const dutiesList = employee.jobDuties
    ? employee.jobDuties
        .split(/[,،]/)
        .map((d) => d.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-200">
      {/* Executive Header & Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
            title={
              isRtl ? "العودة لقائمة الموظفين" : "Back to Employee Directory"
            }
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isRtl ? "العودة للسجل" : "Back to Directory"}</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
              {employee.avatarUrl ? (
                <img
                  src={employee.avatarUrl}
                  alt={employee.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-base font-bold text-cyan-600 dark:text-cyan-400">
                  {employee.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {employee.fullName}
                </h1>
                <span className="font-mono text-xs text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 px-2 py-0.5 rounded font-semibold">
                  {employee.id}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400">
                  {t(`status.${employee.status}`, employee.status)}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {employee.jobTitle} ·{" "}
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {employee.section}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Custody Assets Action */}
          <button
            onClick={() => onManageAssets(employee)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-50 dark:bg-cyan-950/80 hover:bg-cyan-100 dark:hover:bg-cyan-900/80 text-cyan-800 dark:text-cyan-300 text-xs font-bold rounded-lg border border-cyan-300 dark:border-cyan-700/80 transition-colors shadow-xs"
          >
            <Package className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{t("action.view_assets")}</span>
          </button>

          {/* Print Card Action */}
          <button
            onClick={() => onPrintCard(employee)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
          >
            <CreditCard className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{t("card.title")}</span>
          </button>

          {/* Edit Action */}
          {canEditEmployees && (
            <button
              onClick={() => onEdit(employee)}
              className="flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow-sm shadow-cyan-500/20"
            >
              <Edit3 className="w-4 h-4" />
              <span>{t("action.edit")}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Details Body */}
      <div className="space-y-6">
        {/* Section 1: Job Duties List (المهام والمسؤوليات الوظيفية المعتمدة) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <h2 className="text-xs font-bold text-cyan-700 dark:text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>{t("duties.title")}</span>
              <span className="text-[10px] text-slate-500 font-mono font-normal">
                ({dutiesList.length} {isRtl ? "مهام معتمدة" : "assigned tasks"})
              </span>
            </h2>
            <span className="text-[11px] text-slate-400">
              {t("duties.hint")}
            </span>
          </div>

          {dutiesList.length > 0 ? (
            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-2">
              {dutiesList.map((duty, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80 text-slate-800 dark:text-slate-200 text-xs leading-relaxed transition-colors"
                >
                  <CheckCircle className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                  <span className="font-medium">{duty}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-400 dark:text-slate-500 italic text-xs py-2">
              {isRtl
                ? "لم يتم إدخال مهام وظيفية تفصيلية لهذا الموظف بعد."
                : "No specific job duties registered for this employee yet."}
            </p>
          )}
        </div>

        {/* Section 2: Personal Information */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
            <User className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              1. {isRtl ? "المعلومات الشخصية والاتصال" : "Personal Information"}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 text-xs">
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.fullName")}
              </span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {employee.fullName}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5 flex items-center gap-1">
                <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-500" />{" "}
                {t("field.personalEmail")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.personalEmail}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.orgEmail")}
              </span>
              <span className="font-semibold text-cyan-700 dark:text-cyan-400 font-mono">
                {employee.orgEmail}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.phone")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200 font-mono">
                {employee.phone}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.gender")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {t(`status.${employee.gender}`, employee.gender)}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.maritalStatus")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {t(`status.${employee.maritalStatus}`, employee.maritalStatus)}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.birthPlace")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.birthPlace || "—"}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.birthDate")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200 font-mono">
                {employee.birthDate || "—"}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.currentResidence")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.currentResidence || "—"}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5 flex items-center gap-1">
                <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-500" />{" "}
                {t("field.idNumber")}
              </span>
              <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                {employee.idNumber}
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Employment, Schedule & Location */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
            <Briefcase className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              2.{" "}
              {isRtl
                ? "بيانات الوظيفة، الدوام وموقع العمل"
                : "Employment, Schedule & Assignment"}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 text-xs">
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.jobTitle")}
              </span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {employee.jobTitle}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.section")}
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {employee.section}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.officeProject")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.officeProject}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.workingPlace")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.workingPlace}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.officeLocation")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.officeLocation}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.employmentType")}
              </span>
              <span className="font-semibold text-cyan-700 dark:text-cyan-400">
                {t(
                  `status.${employee.employmentType}`,
                  employee.employmentType,
                )}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.workingStartDate")}
              </span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {employee.workingStartDate}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.weeklyWorkingDays")}
              </span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {employee.weeklyWorkingDays} {isRtl ? "أيام/أسبوع" : "days/wk"}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60 col-span-full sm:col-span-2">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.weeklyWorkingHours")}
              </span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {employee.weeklyWorkingHours}{" "}
                {isRtl ? "ساعة عمل أسبوعياً" : "hrs/wk"} (
                {employee.workingHours})
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Academic Credentials & Skills */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
            <Award className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              3.{" "}
              {isRtl
                ? "المؤهلات العلمية والمهارات"
                : "Academic Credentials & Skills"}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 text-xs">
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.academicDegree")}
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {employee.academicDegree}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.certificateIssuer")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.certificateIssuer || "—"}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.collegeDepartment")}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {employee.collegeDepartment || "—"}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.certificateFile")}
              </span>
              <span className="font-mono text-cyan-600 dark:text-cyan-400 truncate block">
                <EmployeeFileLink
                  value={employee.certificateFile}
                  isRtl={isRtl}
                />
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.englishLevel")}
              </span>
              <div className="flex items-center gap-1 mt-1">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <div
                    key={lvl}
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold ${
                      lvl <= employee.englishLevel
                        ? "bg-cyan-500 text-slate-950"
                        : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                    }`}
                  >
                    {lvl}
                  </div>
                ))}
                <span className="text-slate-500 text-[10px] ml-1">
                  ({employee.englishLevel}/5)
                </span>
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.resumeFile")}
              </span>
              <span className="font-mono text-cyan-600 dark:text-cyan-400 truncate block">
                <EmployeeFileLink value={employee.resumeFile} isRtl={isRtl} />
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60 col-span-full">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                {t("field.skills")}
              </span>
              <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                {employee.skills || "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Section 5: Compensation & Cryptographic Security */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
            <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              4.{" "}
              {isRtl
                ? "المسيرات والراتب والأمان المشفر"
                : "Compensation & Security"}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5 flex items-center gap-1">
                <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-500" />{" "}
                {t("field.baseSalary")}
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">
                {employee.baseSalary}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                رمز التحقق المشفر (QR Token)
              </span>
              <span className="font-mono text-cyan-600 dark:text-cyan-400 truncate block text-[11px]">
                {employee.qrCodeToken}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/60">
              <span className="text-slate-500 block text-[11px] mb-0.5">
                مزامنة السحابة (MongoDB)
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {t("app.synced")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
