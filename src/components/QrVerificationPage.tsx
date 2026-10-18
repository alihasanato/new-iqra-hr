import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  QrCode,
  Search,
  RefreshCw,
  User,
  Briefcase,
  Building2,
  Calendar,
} from "lucide-react";
import { Employee } from "../types/index.js";
import { useLanguage } from "../context/LanguageContext.js";

interface QrVerificationPageProps {
  initialEmpId?: string;
  initialToken?: string;
  employees: Employee[];
  onBack: () => void;
}

export const QrVerificationPage: React.FC<QrVerificationPageProps> = ({
  initialEmpId = "",
  initialToken = "",
  employees,
  onBack,
}) => {
  const { t, isRtl } = useLanguage();
  const [empId, setEmpId] = useState(initialEmpId);
  const [token, setToken] = useState(initialToken);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  const runVerification = async (targetId: string, targetToken: string) => {
    if (!targetId || !targetToken) return;
    setIsVerifying(true);
    setVerificationResult(null);

    try {
      const res = await fetch("/api/employees/verify-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ empId: targetId, token: targetToken }),
      });

      const data = await res.json();
      setVerificationResult(data);
    } catch (err) {
      console.error("Verification error:", err);
      setVerificationResult({
        valid: false,
        error: "Network error or server unavailable",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (initialEmpId && initialToken) {
      runVerification(initialEmpId, initialToken);
    }
  }, [initialEmpId, initialToken]);

  const handleSelectSample = (emp: Employee) => {
    setEmpId(emp.id);
    setToken(emp.qrCodeToken);
    runVerification(emp.id, emp.qrCodeToken);
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
            title={isRtl ? "العودة" : "Back"}
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isRtl ? "العودة" : "Back"}</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/60 rounded-xl border border-cyan-200 dark:border-cyan-800/60 text-cyan-600 dark:text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {isRtl
                  ? "نظام التحقق الرقمي من بطاقات الموظفين (QR Validator)"
                  : "Card QR Code Authenticity Validator"}
                <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-mono bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/50 px-2 py-0.5 rounded-full font-semibold">
                  Live Engine
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isRtl
                  ? "فحص ومطابقة البصمة الرقمية للرمز المشفر والتأكد من مطابقة السجل في قاعدة البيانات."
                  : "Inspect and cryptographically verify credentials from an employee ID badge."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Form & Scanner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6 text-xs text-slate-700 dark:text-slate-300 transition-colors">
        {/* Verification Inputs */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                {t("field.id")} (Employee ID)
              </label>
              <input
                type="text"
                placeholder="e.g. IQRA-2026-001"
                value={empId}
                onChange={(e) => setEmpId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                {isRtl
                  ? "رمز التوكن المشفر (QR Token)"
                  : "Cryptographic QR Token"}
              </label>
              <input
                type="text"
                placeholder="IQRA-SEC-..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>
          </div>

          <button
            onClick={() => runVerification(empId, token)}
            disabled={isVerifying || !empId || !token}
            className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-md shadow-cyan-500/20 disabled:opacity-50 text-xs"
          >
            {isVerifying ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>
              {isVerifying
                ? isRtl
                  ? "جاري فحص التوقيع الرقمي..."
                  : "Validating Cryptographic Signature..."
                : isRtl
                  ? "التحقق من صحة البطاقة"
                  : "Verify Authenticity"}
            </span>
          </button>
        </div>

        {/* Verification Result Display */}
        {verificationResult && (
          <div className="pt-2">
            {verificationResult.valid ? (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/60 rounded-xl text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                      {isRtl
                        ? "بطاقة هوية معتمدة وأصلية (VERIFIED VALID)"
                        : "VALID & AUTHENTIC CREDENTIAL"}
                    </h3>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      {isRtl
                        ? "البصمة الرقمية مطابقة تماماً لسجل الموظف المشفر في قاعدة بيانات SQLite."
                        : "Cryptographic signature matches active employee record in encrypted local store."}
                    </p>
                  </div>
                </div>

                {verificationResult.employee && (
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/50 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">
                        {t("field.fullName")}
                      </span>
                      <strong className="text-slate-900 dark:text-slate-100 text-sm font-bold">
                        {verificationResult.employee.fullName}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">
                        {t("field.jobTitle")}
                      </span>
                      <strong className="text-cyan-700 dark:text-cyan-400">
                        {verificationResult.employee.jobTitle}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">
                        {t("field.section")}
                      </span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {verificationResult.employee.section}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">
                        {t("field.status")}
                      </span>
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {verificationResult.employee.status}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-2xl p-5 flex items-start gap-3 text-rose-800 dark:text-rose-200">
                <div className="p-2 bg-rose-100 dark:bg-rose-900/60 rounded-xl text-rose-600 dark:text-rose-400 shrink-0">
                  <XCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    {isRtl
                      ? "تحذير: رمز غير صالح أو غير معتمد (INVALID BADGE)"
                      : "INVALID OR COMPROMISED BADGE"}
                  </h3>
                  <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                    {verificationResult.error ||
                      (isRtl
                        ? "الرمز لا يطابق البصمة المشفرة المسجلة لهذا الموظف."
                        : "Token does not match cryptographic signature recorded for this employee.")}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick Sample Selector */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400 block mb-2 font-semibold">
            {isRtl
              ? "أو اختر موظفاً من السجل للاختبار الفوري:"
              : "Or pick an employee from the directory to test:"}
          </span>
          <div className="flex flex-wrap gap-2">
            {employees.slice(0, 5).map((emp) => (
              <button
                key={emp.id}
                onClick={() => handleSelectSample(emp)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
              >
                {emp.fullName} ({emp.id})
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
