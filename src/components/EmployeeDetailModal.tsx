import React from "react";
import {
  X,
  CreditCard,
  Edit3,
  ShieldCheck,
  Lock,
  FileText,
  Award,
  Building2,
  Calendar,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Clock,
  Package,
  CheckCircle,
  ListChecks,
} from "lucide-react";
import { Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { EmployeeFileLink } from "./EmployeeFileInput.js";

interface EmployeeDetailModalProps {
  employee: Employee | null;
  onClose: () => void;
  onEdit: (employee: Employee) => void;
  onPrintCard: (employee: Employee) => void;
  onManageAssets: (employee: Employee) => void;
}

export const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  employee,
  onClose,
  onEdit,
  onPrintCard,
  onManageAssets,
}) => {
  const { canEditEmployees, canViewSalary } = useAuth();
  const { t, isRtl } = useLanguage();

  if (!employee) return null;

  // Split comma-separated job duties into structured list
  const dutiesList = employee.jobDuties
    ? employee.jobDuties
        .split(/[,،]/)
        .map((d) => d.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
              {employee.avatarUrl ? (
                <img
                  src={employee.avatarUrl}
                  alt={employee.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-base font-bold text-cyan-400">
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
                <h2 className="text-base font-bold text-slate-100">
                  {employee.fullName}
                </h2>
                <span className="font-mono text-xs text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded">
                  {employee.id}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {employee.jobTitle} ·{" "}
                <span className="text-slate-300">{employee.section}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Enter / Manage Custody Assets Action */}
            <button
              onClick={() => onManageAssets(employee)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-950/80 hover:bg-cyan-900/80 text-cyan-300 text-xs font-semibold rounded-lg border border-cyan-700/80 transition-colors shadow-xs"
            >
              <Package className="w-3.5 h-3.5 text-cyan-400" />
              <span>{t("action.view_assets")}</span>
            </button>

            {/* Print ID Card */}
            <button
              onClick={() => onPrintCard(employee)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg border border-slate-700 transition-colors"
            >
              <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
              <span>{t("action.print")}</span>
            </button>

            {canEditEmployees && (
              <button
                onClick={() => onEdit(employee)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs rounded-lg transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{t("action.edit")}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content - All Fields Grouped + Structured Job Duties List */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {/* Section 1: Job Duties List (المهام الوظيفية المعتمدة) */}
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-cyan-400" />
              <span>{t("duties.title")}</span>
              <span className="text-[10px] text-slate-500 font-mono font-normal">
                ({dutiesList.length} {isRtl ? "مهام مسجلة" : "tasks"})
              </span>
            </h3>

            {dutiesList.length > 0 ? (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                {dutiesList.map((duty, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80 text-slate-200 text-xs leading-relaxed"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <span>{duty}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 italic text-[11px] py-1">
                {isRtl
                  ? "لم يتم إدخال مهام وظيفية تفصيلية لهذا الموظف بعد."
                  : "No specific job duties registered for this employee yet."}
              </p>
            )}
          </div>

          {/* Section 2: Personal Information */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              1. {isRtl ? "المعلومات الشخصية والاتصال" : "Personal Information"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.fullName")}
                </span>
                <span className="font-semibold text-slate-100">
                  {employee.fullName}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px] flex items-center gap-1">
                  <Lock className="w-3 h-3 text-cyan-500" />{" "}
                  {t("field.personalEmail")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.personalEmail}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.orgEmail")}
                </span>
                <span className="font-medium text-slate-200 font-mono">
                  {employee.orgEmail}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.phone")}
                </span>
                <span className="font-medium text-slate-200 font-mono">
                  {employee.phone}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.gender")}
                </span>
                <span className="font-medium text-slate-200">
                  {t(`status.${employee.gender}`, employee.gender)}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.maritalStatus")}
                </span>
                <span className="font-medium text-slate-200">
                  {t(
                    `status.${employee.maritalStatus}`,
                    employee.maritalStatus,
                  )}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.birthPlace")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.birthPlace || "—"}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.birthDate")}
                </span>
                <span className="font-medium text-slate-200 font-mono">
                  {employee.birthDate || "—"}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.currentResidence")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.currentResidence || "—"}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60 col-span-full sm:col-span-1">
                <span className="text-slate-500 block text-[11px] flex items-center gap-1">
                  <Lock className="w-3 h-3 text-cyan-500" />{" "}
                  {t("field.idNumber")}
                </span>
                <span className="font-mono font-medium text-slate-200">
                  {employee.idNumber}
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Employment & Schedule */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
              2.{" "}
              {isRtl ? "بيانات الوظيفة وموقع العمل" : "Employment & Assignment"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.jobTitle")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.jobTitle}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.section")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.section}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.officeProject")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.officeProject}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.workingPlace")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.workingPlace}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.officeLocation")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.officeLocation}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.employmentType")}
                </span>
                <span className="font-semibold text-cyan-400">
                  {t(
                    `status.${employee.employmentType}`,
                    employee.employmentType,
                  )}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.workingStartDate")}
                </span>
                <span className="font-mono text-slate-200">
                  {employee.workingStartDate}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.weeklyWorkingDays")}
                </span>
                <span className="font-mono text-slate-200">
                  {employee.weeklyWorkingDays}{" "}
                  {isRtl ? "أيام/أسبوع" : "days/wk"}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.weeklyWorkingHours")}
                </span>
                <span className="font-mono text-slate-200">
                  {employee.weeklyWorkingHours} {isRtl ? "ساعة" : "hrs"} (
                  {employee.workingHours})
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Academic & Skills */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Award className="w-3.5 h-3.5 text-cyan-400" />
              3. {isRtl ? "المؤهلات العلمية والمهارات" : "Academic Credentials"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.academicDegree")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.academicDegree}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.certificateIssuer")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.certificateIssuer || "—"}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.collegeDepartment")}
                </span>
                <span className="font-medium text-slate-200">
                  {employee.collegeDepartment || "—"}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.certificateFile")}
                </span>
                <span className="font-mono text-cyan-400 truncate block">
                  <EmployeeFileLink
                    value={employee.certificateFile}
                    isRtl={isRtl}
                  />
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.englishLevel")}
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold ${
                        lvl <= employee.englishLevel
                          ? "bg-cyan-500 text-slate-950"
                          : "bg-slate-800 text-slate-500"
                      }`}
                    >
                      {lvl}
                    </div>
                  ))}
                  <span className="text-slate-400 ml-1">
                    ({employee.englishLevel}/5)
                  </span>
                </div>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.resumeFile")}
                </span>
                <span className="font-mono text-cyan-400 truncate block">
                  <EmployeeFileLink value={employee.resumeFile} isRtl={isRtl} />
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60 col-span-full">
                <span className="text-slate-500 block text-[11px]">
                  {t("field.skills")}
                </span>
                <p className="text-slate-200 mt-0.5 font-medium leading-relaxed">
                  {employee.skills || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Section 5: Compensation & Security */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              4.{" "}
              {isRtl
                ? "المسيرات والراتب والأمان المشفر"
                : "Compensation & Security"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px] flex items-center gap-1">
                  <Lock className="w-3 h-3 text-cyan-500" />{" "}
                  {t("field.baseSalary")}
                </span>
                <span className="font-mono font-bold text-slate-100 text-sm">
                  {employee.baseSalary}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  رمز التحقق المشفر (QR Token)
                </span>
                <span className="font-mono text-cyan-400 truncate block text-[11px]">
                  {employee.qrCodeToken}
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                <span className="text-slate-500 block text-[11px]">
                  مزامنة السحابة (MongoDB)
                </span>
                <span className="text-emerald-400 font-semibold">
                  {t("app.synced")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-800 bg-slate-950/50 text-[11px] text-slate-500">
          <span>
            {t("field.id")}:{" "}
            <strong className="font-mono text-slate-300">{employee.id}</strong>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors text-xs"
          >
            {t("action.close")}
          </button>
        </div>
      </div>
    </div>
  );
};
