import React from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useReportsPage } from "../hooks/useReportsPage.js";

export const ReportsPage: React.FC = () => {
  const {
    reportTitle,
    reportStats,
    payrollSummaryDisplayRows,
    payrollDisplayRows,
    reportRowCount,
    canExport,
    handleFromDateChange,
    handleToDateChange,
    handleLoadReportClick,
    handleExportClick,
    from,
    to,
    activeReport,
    rows,
    loadedRange,
    isLoading,
    error,
    exportError,
    canViewSalary,
    t,
    isRtl,
  } = useReportsPage();
  return (
    <section
      className="report-print-root space-y-5"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <header className="flex items-center gap-3">
        <FileSpreadsheet className="h-6 w-6 text-cyan-600 dark:text-cyan-400" />
        <h1 className="text-xl font-bold">{isRtl ? "التقارير" : "Reports"}</h1>
      </header>

      <div className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label
            htmlFor="report-from"
            className="mb-1 block text-xs font-semibold"
          >
            {t("employee.report_from")}
          </label>
          <input
            id="report-from"
            type="date"
            value={from}
            onChange={handleFromDateChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label
            htmlFor="report-to"
            className="mb-1 block text-xs font-semibold"
          >
            {t("employee.report_to")}
          </label>
          <input
            id="report-to"
            type="date"
            value={to}
            onChange={handleToDateChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <button
          type="button"
          data-report-kind="new"
          onClick={handleLoadReportClick}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {reportTitle("new")}
        </button>
        <button
          type="button"
          data-report-kind="departed"
          onClick={handleLoadReportClick}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {reportTitle("departed")}
        </button>
        {canViewSalary && (
          <button
            type="button"
            data-report-kind="payroll"
            onClick={handleLoadReportClick}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {reportTitle("payroll")}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="no-print text-sm text-rose-600">
          {error}
        </p>
      )}
      {exportError && (
        <p role="alert" className="no-print text-sm text-rose-600">
          {exportError}
        </p>
      )}

      {activeReport && !error && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                {reportTitle(activeReport)}
              </h2>
              <p className="text-xs text-slate-500">
                {loadedRange?.from || from} – {loadedRange?.to || to} ·{" "}
                {reportRowCount}
              </p>
              {activeReport === "payroll" && (
                <p className="mt-1 max-w-3xl text-xs text-slate-500">
                  {t("reports.payroll_note")}
                </p>
              )}
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                data-export-kind="xlsx"
                onClick={handleExportClick}
                disabled={!canExport}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                XLSX
              </button>
              <button
                type="button"
                data-export-kind="pdf"
                onClick={handleExportClick}
                disabled={!canExport}
                className="flex items-center gap-2 rounded-lg bg-slate-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                PDF
              </button>
            </div>
          </div>
          {!isLoading && activeReport !== "payroll" && (
            <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
              {reportStats.map((stat, index) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950"
                >
                  <p className="text-xs text-slate-500">{stat.label}</p>
                  <p
                    className={`mt-1 text-xl font-bold ${
                      [
                        "text-cyan-700 dark:text-cyan-300",
                        "text-indigo-700 dark:text-indigo-300",
                        "text-rose-700 dark:text-rose-300",
                        "text-amber-700 dark:text-amber-300",
                        "text-emerald-700 dark:text-emerald-300",
                      ][index]
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {t("employee.report_loading")}
            </p>
          ) : reportRowCount === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {isRtl
                ? "لا توجد نتائج للفترة المحددة."
                : "No results for this date range."}
            </p>
          ) : activeReport === "payroll" ? (
            <div className="space-y-6">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      {[
                        "reports.period",
                        "reports.currency",
                        "reports.vouchers",
                        "reports.gross",
                        "reports.deductions",
                        "reports.net",
                        "reports.paid",
                        "reports.outstanding",
                      ].map((key) => (
                        <th key={key} className="p-2">
                          {t(key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payrollSummaryDisplayRows.map((summary) => (
                      <tr
                        key={`${summary.payPeriod}:${summary.currency}`}
                        className="border-b border-slate-100 dark:border-slate-800"
                      >
                        <td className="p-2">{summary.payPeriod}</td>
                        <td className="p-2">{summary.currency}</td>
                        <td className="p-2">{summary.voucherCount}</td>
                        <td className="p-2">{summary.formattedGross}</td>
                        <td className="p-2">{summary.formattedDeductions}</td>
                        <td className="p-2 font-semibold">
                          {summary.formattedNet}
                        </td>
                        <td className="p-2">{summary.formattedPaid}</td>
                        <td className="p-2">{summary.formattedOutstanding}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="overflow-x-auto">
                <h3 className="mb-2 text-sm font-bold">
                  {t("reports.vouchers")}
                </h3>
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="p-2">{t("reports.period")}</th>
                      <th className="p-2">{t("field.id")}</th>
                      <th className="p-2">{t("field.fullName")}</th>
                      <th className="p-2">{t("reports.base_salary")}</th>
                      <th className="p-2">{t("reports.allowances")}</th>
                      <th className="p-2">{t("reports.deductions")}</th>
                      <th className="p-2">{t("reports.net")}</th>
                      <th className="p-2">{t("reports.currency")}</th>
                      <th className="p-2">{t("reports.payment_status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollDisplayRows.map((record) => (
                      <tr
                        key={record.id}
                        className="border-b border-slate-100 dark:border-slate-800"
                      >
                        <td className="p-2">{record.displayPayPeriod}</td>
                        <td className="p-2">{record.employeeId}</td>
                        <td className="p-2">{record.employeeName}</td>
                        <td className="p-2">{record.formattedBaseSalary}</td>
                        <td className="p-2">{record.formattedAllowances}</td>
                        <td className="p-2">{record.formattedDeductions}</td>
                        <td className="p-2 font-semibold">
                          {record.formattedNetSalary}
                        </td>
                        <td className="p-2">{record.currency}</td>
                        <td className="p-2">{record.paymentStatusLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="p-2">{t("field.id")}</th>
                    <th className="p-2">{t("field.fullName")}</th>
                    <th className="p-2">{t("field.jobTitle")}</th>
                    <th className="p-2">
                      {t(
                        activeReport === "new"
                          ? "employee.registered_date"
                          : "employee.departure_date",
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-100 dark:border-slate-800"
                    >
                      <td className="p-2">{row.id}</td>
                      <td className="p-2">{row.fullName}</td>
                      <td className="p-2">{row.jobTitle}</td>
                      <td className="p-2">{row.reportDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
