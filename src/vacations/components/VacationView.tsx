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
              {isRtl
                ? "طلبات الإجازة والحد السنوي"
                : "Vacation Requests & Annual Allowance"}
            </h2>
            <p className="text-xs text-slate-500">
              {isRtl
                ? "الطلبات المعلقة محجوزة من الرصيد حتى مراجعتها."
                : "Pending requests reserve days until reviewed."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500">
            {isRtl ? "السنة" : "Year"}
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
              : isRtl
                ? "طلب إجازة"
                : "New request"}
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
            placeholder={isRtl ? "اختر الموظف" : "Select employee"}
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
            placeholder={isRtl ? "سبب الإجازة" : "Reason"}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold"
          >
            {isRtl ? "إرسال للمراجعة" : "Submit for review"}
          </button>
        </form>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
          {isRtl
            ? `الرصيد السنوي لعام ${selectedYear}`
            : `Annual vacation allowance — ${selectedYear}`}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("field.fullName")}</th>
                <th className="px-4 py-3">
                  {isRtl ? "الحد السنوي (أيام)" : "Annual limit (days)"}
                </th>
                <th className="px-4 py-3">
                  {isRtl ? "مستخدم / محجوز" : "Used / reserved"}
                </th>
                <th className="px-4 py-3">{isRtl ? "المتبقي" : "Remaining"}</th>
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
                          : isRtl
                            ? "حفظ"
                            : "Save"}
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
                    {isRtl ? "لا يوجد موظفون." : "No employees found."}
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
          {isRtl ? "طلبات الإجازة" : "Vacation requests"}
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
                isRtl
                  ? "ابحث بالاسم أو السبب..."
                  : "Search employee or reason..."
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
              {isRtl ? "جميع الحالات" : "All statuses"}
            </option>
            <option value="Pending">
              {isRtl ? "قيد الانتظار" : "Pending"}
            </option>
            <option value="Approved">{isRtl ? "مقبول" : "Approved"}</option>
            <option value="Rejected">{isRtl ? "مرفوض" : "Rejected"}</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("field.fullName")}</th>
                <th className="px-4 py-3">{isRtl ? "الفترة" : "Dates"}</th>
                <th className="px-4 py-3">{isRtl ? "الأيام" : "Days"}</th>
                <th className="px-4 py-3">{isRtl ? "السبب" : "Reason"}</th>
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
                    {isRtl ? "جاري التحميل..." : "Loading..."}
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
                            title={isRtl ? "موافقة" : "Approve"}
                            className="rounded-md bg-emerald-600 p-1.5 text-white disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            data-request-id={request.id}
                            data-status="Rejected"
                            onClick={handleRequestReview}
                            disabled={busyRequest === request.id}
                            title={isRtl ? "رفض" : "Reject"}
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
                    {isRtl
                      ? "لا توجد طلبات لهذه السنة."
                      : "No requests for this year."}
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
