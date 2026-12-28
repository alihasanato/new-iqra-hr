import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import { CalendarDays, Check, Clock, Plus, Search, X } from "lucide-react";
import { Employee } from "../../types/index.js";
import { SearchableSelect } from "../../shared/components/SearchableSelect.js";
import { Pagination } from "../../shared/components/Pagination.js";
import { useVacationView } from "../hooks/useVacationView.js";

export interface VacationViewProps {
  employees: Employee[];
  employeesLoading: boolean;
  onEmployeesUpdated: () => void;
}

export const VacationView: React.FC<VacationViewProps> = ({
  employees,
  employeesLoading,
  onEmployeesUpdated,
}) => {
  const {
    filteredYearRequests,
    employeePagination,
    requestPagination,
    employeeRows,
    handleYearChange,
    handleToggleRequestForm,
    handleEmployeeChange,
    handleStartDateChange,
    handleEndDateChange,
    handleReasonChange,
    handleLimitInputChange,
    handleLimitSave,
    handleRequestSearchChange,
    handleRequestStatusChange,
    handleRequestReview,
    handleEmployeePageChange,
    handleEmployeePageSizeChange,
    handleRequestPageChange,
    handleRequestPageSizeChange,
    submitRequest,
    isLoading,
    selectedYear,
    employeePageSize,
    requestPageSize,
    requestSearch,
    requestStatus,
    showRequestForm,
    employeeId,
    startDate,
    endDate,
    reason,
    limitInputs,
    busyEmployee,
    busyRequest,
    error,
    t,
    isRtl,
    employeeOptions,
    searchEmployeeOptions,
  } = useVacationView({ employees, employeesLoading, onEmployeesUpdated });
  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <CalendarDays className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          <div>
            <h2 className="font-bold text-slate-900 dark:text-slate-100">
              {getTranslation("ui.inline.vacation_requests_annual_allowance", isRtl ? "ar" : "en")}
            </h2>
            <p className="text-xs text-slate-500">
              {getTranslation("ui.inline.pending_requests_reserve_days_until_reviewed", isRtl ? "ar" : "en")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500">
            {getTranslation("ui.inline.year", isRtl ? "ar" : "en")}
          </label>
          <input
            type="number"
            min="2000"
            max="9999"
            value={selectedYear}
            onChange={handleYearChange}
            className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-sm"
          />
          <button
            onClick={handleToggleRequestForm}
            className="flex items-center gap-1.5 px-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold"
          >
            {showRequestForm ? (
              <X className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {showRequestForm
              ? t("action.cancel")
              : getTranslation("ui.inline.new_request", isRtl ? "ar" : "en")}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {showRequestForm && (
        <form
          onSubmit={submitRequest}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-white dark:bg-slate-900 border border-cyan-200 dark:border-cyan-900 rounded-xl p-4"
        >
          <SearchableSelect
            value={employeeId}
            onChange={handleEmployeeChange}
            options={employeeOptions}
            searchOptions={searchEmployeeOptions}
            placeholder={getTranslation("ui.inline.select_employee", isRtl ? "ar" : "en")}
            required
          />
          <input
            type="date"
            required
            value={startDate}
            onChange={handleStartDateChange}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="date"
            required
            value={endDate}
            min={startDate || undefined}
            onChange={handleEndDateChange}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            maxLength={500}
            value={reason}
            onChange={handleReasonChange}
            placeholder={getTranslation("ui.inline.reason", isRtl ? "ar" : "en")}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold"
          >
            {getTranslation("ui.inline.submit_for_review", isRtl ? "ar" : "en")}
          </button>
        </form>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
          {getTranslation(
            "ui.inline.annual_vacation_balance",
            isRtl ? "ar" : "en",
          ).replace("{year}", String(selectedYear))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("field.fullName")}</th>
                <th className="px-4 py-3">
                  {getTranslation("ui.inline.annual_limit_days", isRtl ? "ar" : "en")}
                </th>
                <th className="px-4 py-3">
                  {getTranslation("ui.inline.used_reserved", isRtl ? "ar" : "en")}
                </th>
                <th className="px-4 py-3">{getTranslation("ui.inline.remaining", isRtl ? "ar" : "en")}</th>
                <th className="px-4 py-3">{t("field.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {employeeRows.map(
                ({ employee, limit, used, remaining, limitInputValue }) => (
                  <tr key={employee.id}>
                    <td className="px-4 py-3 font-semibold">
                      {employee.fullName}{" "}
                      <span className="text-slate-400 font-mono">
                        {employee.id}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        max="365"
                        step="1"
                        value={limitInputValue}
                        data-employee-id={employee.id}
                        onChange={handleLimitInputChange}
                        className="w-20 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono">{used}</td>
                    <td className="px-4 py-3 font-mono">{remaining}</td>
                    <td className="px-4 py-3">
                      <button
                        data-employee-id={employee.id}
                        onClick={handleLimitSave}
                        disabled={busyEmployee === employee.id}
                        className="rounded-md bg-slate-800 px-3 py-1.5 text-white disabled:opacity-50"
                      >
                        {busyEmployee === employee.id
                          ? "..."
                          : getTranslation("ui.inline.save", isRtl ? "ar" : "en")}
                      </button>
                    </td>
                  </tr>
                ),
              )}
              {!employees.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-slate-500"
                  >
                    {getTranslation("ui.inline.no_employees_found", isRtl ? "ar" : "en")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={employeePagination.currentPage}
          pageSize={employeePageSize}
          totalItems={employees.length}
          totalPages={employeePagination.totalPages}
          onPageChange={handleEmployeePageChange}
          onPageSizeChange={handleEmployeePageSizeChange}
        />
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
          {getTranslation("ui.inline.vacation_requests", isRtl ? "ar" : "en")}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className={`absolute ${isRtl ? "right-3" : "left-3"} top-2.5 h-4 w-4 text-slate-400`}
            />
            <input
              type="search"
              value={requestSearch}
              onChange={handleRequestSearchChange}
              placeholder={
                getTranslation("ui.inline.search_employee_or_reason", isRtl ? "ar" : "en")
              }
              className={`w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 ${isRtl ? "pl-3 pr-9" : "pl-9 pr-3"}`}
            />
          </div>
          <select
            value={requestStatus}
            onChange={handleRequestStatusChange}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="ALL">
              {getTranslation("ui.inline.all_statuses", isRtl ? "ar" : "en")}
            </option>
            <option value="Pending">
              {getTranslation("ui.inline.pending", isRtl ? "ar" : "en")}
            </option>
            <option value="Approved">{getTranslation("ui.inline.approved", isRtl ? "ar" : "en")}</option>
            <option value="Rejected">{getTranslation("ui.inline.rejected", isRtl ? "ar" : "en")}</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("field.fullName")}</th>
                <th className="px-4 py-3">{getTranslation("ui.inline.dates", isRtl ? "ar" : "en")}</th>
                <th className="px-4 py-3">{getTranslation("ui.inline.days", isRtl ? "ar" : "en")}</th>
                <th className="px-4 py-3">{getTranslation("ui.inline.reason.22e4b4", isRtl ? "ar" : "en")}</th>
                <th className="px-4 py-3">{t("field.status")}</th>
                <th className="px-4 py-3">{t("field.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    <Clock className="inline w-4 h-4 mr-1" />
                    {getTranslation("ui.inline.loading", isRtl ? "ar" : "en")}
                  </td>
                </tr>
              ) : filteredYearRequests.length ? (
                requestPagination.pageItems.map((request) => (
                  <tr key={request.id}>
                    <td className="px-4 py-3 font-semibold">
                      {request.employeeName}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      {request.startDate} – {request.endDate}
                    </td>
                    <td className="px-4 py-3 font-mono">{request.days}</td>
                    <td className="px-4 py-3">{request.reason}</td>
                    <td className="px-4 py-3">{request.status}</td>
                    <td className="px-4 py-3">
                      {request.status === "Pending" ? (
                        <div className="flex gap-1">
                          <button
                            data-request-id={request.id}
                            data-status="Approved"
                            onClick={handleRequestReview}
                            disabled={busyRequest === request.id}
                            title={getTranslation("ui.inline.approve", isRtl ? "ar" : "en")}
                            className="rounded-md bg-emerald-600 p-1.5 text-white disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            data-request-id={request.id}
                            data-status="Rejected"
                            onClick={handleRequestReview}
                            disabled={busyRequest === request.id}
                            title={getTranslation("ui.inline.reject", isRtl ? "ar" : "en")}
                            className="rounded-md bg-rose-600 p-1.5 text-white disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : request.reviewedBy ? (
                        <span className="text-slate-500">
                          {request.reviewedBy}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    {getTranslation("ui.inline.no_requests_for_this_year", isRtl ? "ar" : "en")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={requestPagination.currentPage}
          pageSize={requestPageSize}
          totalItems={filteredYearRequests.length}
          totalPages={requestPagination.totalPages}
          onPageChange={handleRequestPageChange}
          onPageSizeChange={handleRequestPageSizeChange}
        />
      </section>
    </div>
  );
};
