import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Search,
  RefreshCw,
} from "lucide-react";
import type { Employee } from "../../types/index.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useQrVerification } from "../hooks/useQrVerification.js";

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
  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;
  const {
    empId,
    token,
    isVerifying,
    verificationResult,
    handleEmployeeIdChange,
    handleTokenChange,
    handleVerifyClick,
    getSampleSelectionHandler,
  } = useQrVerification(initialEmpId, initialToken);

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
            title={getTranslation("ui.inline.back", isRtl ? "ar" : "en")}
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{getTranslation("ui.inline.back", isRtl ? "ar" : "en")}</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/60 rounded-xl border border-cyan-200 dark:border-cyan-800/60 text-cyan-600 dark:text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {getTranslation("ui.inline.card_qr_code_authenticity_validator", isRtl ? "ar" : "en")}
                <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-mono bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/50 px-2 py-0.5 rounded-full font-semibold">
                  Live Engine
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {getTranslation("ui.inline.inspect_and_cryptographically_verify_credentials", isRtl ? "ar" : "en")}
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
                onChange={handleEmployeeIdChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                {getTranslation("ui.inline.cryptographic_qr_token", isRtl ? "ar" : "en")}
              </label>
              <input
                type="text"
                placeholder="IQRA-SEC-..."
                value={token}
                onChange={handleTokenChange}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>
          </div>

          <button
            onClick={handleVerifyClick}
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
                ? getTranslation("ui.inline.validating_cryptographic_signature", isRtl ? "ar" : "en")
                : getTranslation("ui.inline.verify_authenticity", isRtl ? "ar" : "en")}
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
                      {getTranslation("ui.inline.valid_authentic_credential", isRtl ? "ar" : "en")}
                    </h3>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      {getTranslation("ui.inline.cryptographic_signature_matches_the_active_emplo", isRtl ? "ar" : "en")}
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
                    {getTranslation("ui.inline.invalid_or_compromised_badge", isRtl ? "ar" : "en")}
                  </h3>
                  <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                    {verificationResult.error ||
                      (getTranslation("ui.inline.token_does_not_match_cryptographic_signature_rec", isRtl ? "ar" : "en"))}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick Sample Selector */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400 block mb-2 font-semibold">
            {getTranslation("ui.inline.or_pick_an_employee_from_the_directory_to_test", isRtl ? "ar" : "en")}
          </span>
          <div className="flex flex-wrap gap-2">
            {employees.slice(0, 5).map((emp) => (
              <button
                key={emp.id}
                onClick={getSampleSelectionHandler(emp)}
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
