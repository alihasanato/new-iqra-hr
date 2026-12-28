import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  ShieldCheck,
  Search,
  Download,
  Eye,
  CheckCircle2,
  FileCheck2,
  X,
  FileCode,
} from "lucide-react";
import { Pagination } from "../../shared/components/Pagination.js";
import { useAuditLogView } from "../hooks/useAuditLogView.js";

export const AuditLogView: React.FC = () => {
  const {
    handleVerifyIntegrity,
    handleExportJson,
    handleCloseIntegrityReport,
    handleCloseDiff,
    handleSearchChange,
    handleActionFilterChange,
    handleEntityFilterChange,
    handleOpenDiff,
    handlePageChange,
    handlePageSizeChange,
    filteredLogs,
    pageLogs,
    isLoading,
    searchTerm,
    filterAction,
    filterEntity,
    pageSize,
    activeDiffLog,
    isVerifyingIntegrity,
    integrityReport,
    t,
    isRtl,
    currentPage,
    totalPages,
  } = useAuditLogView();
  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-200">
      {/* Top Integrity Status Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-200 dark:border-cyan-800/80 rounded-xl text-cyan-600 dark:text-cyan-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {getTranslation("ui.inline.tamper_evident_audit_ledger", isRtl ? "ar" : "en")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {getTranslation("ui.inline.cryptographically_chained_audit_trail_verifying_", isRtl ? "ar" : "en")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleVerifyIntegrity}
            disabled={isVerifyingIntegrity}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
          >
            <FileCheck2
              className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${isVerifyingIntegrity ? "animate-spin" : ""}`}
            />
            <span>
              {isVerifyingIntegrity
                ? getTranslation("ui.inline.auditing", isRtl ? "ar" : "en")
                : t("audit.verify_integrity")}
            </span>
          </button>

          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{t("audit.export_json")}</span>
          </button>
        </div>
      </div>

      {/* Integrity Verification Modal/Report */}
      {integrityReport && (
        <div
          className={`p-4 rounded-xl border animate-in slide-in-from-top-2 ${
            integrityReport.status === "VERIFIED_CLEAN"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                {getTranslation("ui.inline.ledger_integrity_report", isRtl ? "ar" : "en")}{" "}
                {integrityReport.verifiedCount}{" "}
                {getTranslation("ui.inline.audited_mutations_checked_with_valid_hmac_signat", isRtl ? "ar" : "en")}
              </span>
            </div>
            <button
              onClick={handleCloseIntegrityReport}
              className="text-xs font-semibold hover:underline"
            >
              {t("action.close")}
            </button>
          </div>
        </div>
      )}

      {/* In-Page Diff View (Replacing Modal with In-Page Section) */}
      {activeDiffLog && (
        <div className="bg-white dark:bg-slate-900 border border-cyan-200 dark:border-cyan-900/60 rounded-2xl p-6 shadow-md transition-colors animate-in slide-in-from-top-2">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>
                  {getTranslation("ui.inline.audit_mutation_diff", isRtl ? "ar" : "en")}
                </span>
                <span className="font-mono text-cyan-700 dark:text-cyan-400 text-xs">
                  [{activeDiffLog.id}]
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeDiffLog.details}
              </p>
            </div>
            <button
              onClick={handleCloseDiff}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4 text-xs font-mono">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Before State */}
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400 block mb-1.5 font-sans font-bold">
                  {getTranslation("ui.inline.state_before_mutation", isRtl ? "ar" : "en")}
                </span>
                <pre className="text-[11px] text-rose-700 dark:text-rose-300 overflow-x-auto max-h-48 whitespace-pre-wrap leading-relaxed">
                  {activeDiffLog.changes?.before
                    ? JSON.stringify(activeDiffLog.changes.before, null, 2)
                    : "None (Initial Record Creation)"}
                </pre>
              </div>

              {/* After State */}
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400 block mb-1.5 font-sans font-bold">
                  {getTranslation("ui.inline.state_after_mutation", isRtl ? "ar" : "en")}
                </span>
                <pre className="text-[11px] text-emerald-700 dark:text-emerald-300 overflow-x-auto max-h-48 whitespace-pre-wrap leading-relaxed">
                  {activeDiffLog.changes?.after
                    ? JSON.stringify(activeDiffLog.changes.after, null, 2)
                    : "None (Record Deleted)"}
                </pre>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>
                {getTranslation("ui.inline.cryptographic_signature", isRtl ? "ar" : "en")}
              </span>
              <span className="text-cyan-700 dark:text-cyan-400 font-mono truncate max-w-sm font-semibold">
                {activeDiffLog.integrityHash}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className={`absolute ${isRtl ? "right-3" : "left-3"} top-2.5 w-4 h-4 text-slate-400`}
            />
            <input
              type="text"
              placeholder={t("action.search")}
              value={searchTerm}
              onChange={handleSearchChange}
              className={`w-full ${isRtl ? "pr-9 pl-4" : "pl-9 pr-4"} py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 shadow-xs`}
            />
          </div>

          <select
            value={filterAction}
            onChange={handleActionFilterChange}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 shadow-xs"
          >
            <option value="ALL">{t("audit.all_actions")}</option>
            <option value="EMPLOYEE_CREATE">EMPLOYEE_CREATE</option>
            <option value="EMPLOYEE_UPDATE">EMPLOYEE_UPDATE</option>
            <option value="EMPLOYEE_DELETE">EMPLOYEE_DELETE</option>
            <option value="CUSTODY_ASSIGN">CUSTODY_ASSIGN</option>
            <option value="CUSTODY_UPDATE">CUSTODY_UPDATE</option>
            <option value="CUSTODY_DELETE">CUSTODY_DELETE</option>
            <option value="SALARY_ISSUE">SALARY_ISSUE</option>
          </select>

          <select
            value={filterEntity}
            onChange={handleEntityFilterChange}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 shadow-xs"
          >
            <option value="ALL">{t("audit.all_entities")}</option>
            <option value="employee">{t("audit.employee_records")}</option>
            <option value="custody_asset">{t("audit.custody_assets")}</option>
            <option value="salary">{t("audit.salary_records")}</option>
            <option value="attendance">{t("audit.attendance_records")}</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                <th className="py-3 px-4">{t("audit.timestamp")}</th>
                <th className="py-3 px-4">{t("audit.actor")}</th>
                <th className="py-3 px-4">{t("audit.action")}</th>
                <th className="py-3 px-4">{t("audit.entity")}</th>
                <th className="py-3 px-4">{t("audit.details")}</th>
                <th className="py-3 px-4 text-right">{t("audit.diff")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[11px]">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-slate-500 font-sans"
                  >
                    {t("audit.loading")}
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-slate-500 font-sans"
                  >
                    {t("audit.no_matching_logs")}
                  </td>
                </tr>
              ) : (
                pageLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {log.timestampLabel}
                    </td>
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {log.actorName}{" "}
                      <span className="text-[10px] text-slate-400">
                        ({log.actorRole})
                      </span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          log.isCreate
                            ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300"
                            : log.isDelete
                              ? "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300"
                              : "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-cyan-700 dark:text-cyan-400 font-bold whitespace-nowrap">
                      {log.entityType} ({log.entityId})
                    </td>
                    <td
                      className="py-2.5 px-4 text-slate-700 dark:text-slate-300 font-sans max-w-sm truncate"
                      title={log.details}
                    >
                      {log.details}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        data-log-id={log.id}
                        onClick={handleOpenDiff}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-[10px] font-semibold transition-colors inline-flex items-center gap-1 shadow-xs"
                      >
                        <Eye className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                        <span>{t("audit.view_differences")}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredLogs.length}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>
    </div>
  );
};
