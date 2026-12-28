import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  Check,
  FileSpreadsheet,
  LoaderCircle,
  Send,
  Save,
  Search,
  X,
} from "lucide-react";
import { Pagination } from "../../shared/components/Pagination.js";
import { useDepartmentPayrollView } from "../hooks/useDepartmentPayrollView.js";

export const DepartmentPayrollView: React.FC = () => {
  const {
    isArabic,
    isManager,
    isFinance,
    selected,
    currentSubmission,
    editable,
    filteredRows,
    load,
    totals,
    updateRow,
    statusLabel,
    headers,
    pageRows,
    formattedTotals,
    notesLabel,
    handlePayPeriodChange,
    handleSubmissionChange,
    handleSearchChange,
    handlePayrollFieldChange,
    handlePayrollNotesChange,
    handleSaveAction,
    handleReviewAction,
    handleReviewNotesChange,
    handlePageChange,
    handlePageSizeChange,
    payPeriod,
    searchTerm,
    pageSize,
    submissions,
    employees,
    selectedId,
    rows,
    reviewNotes,
    error,
    notice,
    loading,
    saving,
    user,
    can,
    language,
    currentPage,
    totalPages,
  } = useDepartmentPayrollView();
  return (
    <section className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400">
            <FileSpreadsheet className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              IQRA HR
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold">
            {getTranslation("ui.inline.monthly_department_payroll", isArabic ? "ar" : "en")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {getTranslation("ui.inline.prepare_the_monthly_sheet_save_a_draft_or_submit", isArabic ? "ar" : "en")}
          </p>
        </div>
        <label className="space-y-1 text-xs font-semibold">
          {getTranslation("ui.inline.payroll_month", isArabic ? "ar" : "en")}
          <input
            type="month"
            value={payPeriod}
            onChange={handlePayPeriodChange}
            className="block rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </label>
      </header>

      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300" : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"}`}
        >
          {error || notice}
        </div>
      )}

      {isFinance && submissions.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <label className="text-sm font-semibold">
            {getTranslation("ui.inline.department_submission", isArabic ? "ar" : "en")}
          </label>
          <select
            value={selectedId}
            onChange={handleSubmissionChange}
            className="min-w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {submissions.map((submission) => (
              <option key={submission.id} value={submission.id}>
                {submission.department} · {statusLabel(submission.status)}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          {getTranslation("ui.inline.loading_payroll", isArabic ? "ar" : "en")}
        </div>
      ) : isManager || selected ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="font-bold">
                {isManager ? user?.department : selected?.department}
              </span>
              <span className="mx-2 text-slate-400">·</span>
              <span>{payPeriod}</span>
              {currentSubmission && (
                <span className="ms-3 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold dark:bg-slate-800">
                  {statusLabel(currentSubmission.status)}
                </span>
              )}
            </div>
            <div className="text-slate-500">
              {getTranslation("ui.inline.total_net_payroll", isArabic ? "ar" : "en")}:{" "}
              <strong className="font-mono text-slate-900 dark:text-white">
                {formattedTotals.netSalary}
              </strong>
            </div>
          </div>
          {isFinance && selected && (
            <div className="text-sm text-slate-500">
              {getTranslation("ui.inline.prepared_by", isArabic ? "ar" : "en")}: {selected.createdBy}
              {selected.submittedBy
                ? ` · ${getTranslation("ui.inline.submitted_by", isArabic ? "ar" : "en")}: ${selected.submittedBy}`
                : ""}
            </div>
          )}

          <div className="overflow-x-auto rounded-t-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={handleSearchChange}
                placeholder={
                  getTranslation("ui.inline.search_employees_ids_job_titles", isArabic ? "ar" : "en")
                }
                className="w-full max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <table className="min-w-[1450px] w-full text-start text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <tr>
                  {headers.map((header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap px-3 py-3 font-bold"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pageRows.map(
                  ({
                    index,
                    displayIndex,
                    net,
                    formattedNet,
                    isNegativeNet,
                    numericFields,
                    ...row
                  }) => (
                    <tr key={row.employeeId} className="align-middle">
                      <td className="px-3 py-3 text-slate-400">
                        {displayIndex}
                      </td>
                      <td className="px-3 py-3">{row.officeProject || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold">
                        {row.employeeName}
                      </td>
                      <td className="px-3 py-3">{row.jobTitle || "—"}</td>
                      {numericFields.map(
                        ([field, value, formattedValue, label]) => (
                          <td key={field} className="px-2 py-2">
                            {field === "baseSalary" ||
                            field === "advanceDeduction" ||
                            !editable ? (
                              <span className="font-mono">
                                {formattedValue}
                              </span>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={value}
                                data-row-index={index}
                                data-field={field}
                                onChange={handlePayrollFieldChange}
                                className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-right font-mono dark:border-slate-700 dark:bg-slate-950"
                                aria-label={`${label} ${row.employeeName}`}
                              />
                            )}
                          </td>
                        ),
                      )}
                      <td
                        className={`whitespace-nowrap px-3 py-3 font-mono font-bold ${isNegativeNet ? "text-rose-600" : "text-emerald-700 dark:text-emerald-400"}`}
                      >
                        {formattedNet}
                      </td>
                      <td className="px-2 py-2">
                        {editable ? (
                          <input
                            value={row.notes}
                            maxLength={500}
                            data-row-index={index}
                            onChange={handlePayrollNotesChange}
                            className="w-40 rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950"
                            aria-label={`${notesLabel} ${row.employeeName}`}
                          />
                        ) : (
                          <span>{row.notes || "—"}</span>
                        )}
                      </td>
                    </tr>
                  ),
                )}
                {filteredRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      {getTranslation("ui.inline.no_employees_found_for_this_department", isArabic ? "ar" : "en")}
                    </td>
                  </tr>
                )}
              </tbody>
              {rows.length > 0 && (
                <tfoot className="bg-slate-50 font-bold dark:bg-slate-800/70">
                  <tr>
                    <td colSpan={4} className="px-3 py-3">
                      {getTranslation("ui.inline.totals", isArabic ? "ar" : "en")}
                    </td>
                    <td className="px-3 py-3 font-mono">
                      {formattedTotals.baseSalary}
                    </td>
                    <td colSpan={6}></td>
                    <td className="px-3 py-3 font-mono">
                      {formattedTotals.netSalary}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredRows.length}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />

          {editable && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                data-action="draft"
                onClick={handleSaveAction}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Save className="h-4 w-4" />
                {getTranslation("ui.inline.save_draft", isArabic ? "ar" : "en")}
              </button>
              <button
                type="button"
                disabled={saving || rows.length === 0}
                data-action="submit"
                onClick={handleSaveAction}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {getTranslation("ui.inline.submit_to_finance", isArabic ? "ar" : "en")}
              </button>
            </div>
          )}

          {isFinance && selected?.status === "Submitted" && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <label className="block space-y-1.5 text-sm font-semibold">
                {getTranslation("ui.inline.review_notes", isArabic ? "ar" : "en")}
                <textarea
                  value={reviewNotes}
                  maxLength={500}
                  onChange={handleReviewNotesChange}
                  rows={3}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={saving}
                  data-status="Approved"
                  onClick={handleReviewAction}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {getTranslation("ui.inline.approve_payroll", isArabic ? "ar" : "en")}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  data-status="Rejected"
                  onClick={handleReviewAction}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                  {getTranslation("ui.inline.reject_and_return", isArabic ? "ar" : "en")}
                </button>
              </div>
            </div>
          )}
          {selected?.reviewNotes && selected.status !== "Submitted" && (
            <p className="text-sm text-slate-500">
              {getTranslation("ui.inline.finance_notes", isArabic ? "ar" : "en")}:{" "}
              {selected.reviewNotes}
            </p>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500 dark:border-slate-700">
          {isFinance
            ? getTranslation("ui.inline.no_department_submissions_for_this_month", isArabic ? "ar" : "en")
            : getTranslation("ui.inline.this_page_is_available_to_department_managers_an", isArabic ? "ar" : "en")}
        </div>
      )}
    </section>
  );
};
