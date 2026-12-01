import React, { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Clock, Plus, Search, X } from "lucide-react";
import { Employee, VacationRequest } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";
import { Pagination } from "./Pagination.js";
import { usePagination } from "../hooks/usePagination.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useEmployeeSearchOptions } from "../hooks/useEmployeeSearchOptions.js";

interface VacationViewProps {
  employees: Employee[];
  employeesLoading: boolean;
  onEmployeesUpdated: () => void;
}

export const VacationView: React.FC<VacationViewProps> = ({
  employees,
  employeesLoading,
  onEmployeesUpdated,
}) => {
  const { authFetch } = useAuth();
  const { t, isRtl } = useLanguage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
  const [requests, setRequests] = useState<VacationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedYear, setSelectedYear] = usePersistentState(
    "iqra_hr.vacations.year",
    new Date().getFullYear(),
  );
  const [employeePageSize, setEmployeePageSize] = usePersistentState(
    "iqra_hr.vacations.employees.pageSize",
    25,
  );
  const [requestPageSize, setRequestPageSize] = usePersistentState(
    "iqra_hr.vacations.requests.pageSize",
    25,
  );
  const [requestSearch, setRequestSearch] = usePersistentState(
    "iqra_hr.vacations.requests.search",
    "",
  );
  const [requestStatus, setRequestStatus] = usePersistentState(
    "iqra_hr.vacations.requests.status",
    "ALL",
  );
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [limitInputs, setLimitInputs] = useState<Record<string, string>>({});
  const [busyEmployee, setBusyEmployee] = useState("");
  const [busyRequest, setBusyRequest] = useState("");
  const [error, setError] = useState("");

  const fetchRequests = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch("/api/vacations");
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to load vacation requests.");
      setRequests(data.requests);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load vacation requests.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const yearRequests = useMemo(
    () => requests.filter((request) => request.year === selectedYear),
    [requests, selectedYear],
  );
  const filteredYearRequests = yearRequests.filter((request) => {
    const query = requestSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      request.employeeName.toLowerCase().includes(query) ||
      request.employeeId.toLowerCase().includes(query) ||
      request.reason.toLowerCase().includes(query);
    return (
      matchesSearch &&
      (requestStatus === "ALL" || request.status === requestStatus)
    );
  });
  const employeePagination = usePagination(
    employees,
    employeePageSize,
    "",
    "iqra_hr.vacations.employees.pagination",
    employeesLoading,
  );
  const requestPagination = usePagination(
    filteredYearRequests,
    requestPageSize,
    JSON.stringify([selectedYear, requestSearch, requestStatus]),
    "iqra_hr.vacations.requests.pagination",
    isLoading,
  );

  const getUsedDays = (id: string) =>
    yearRequests
      .filter(
        (request) =>
          request.employeeId === id &&
          (request.status === "Approved" || request.status === "Pending"),
      )
      .reduce((sum, request) => sum + request.days, 0);

  const updateLimit = async (id: string, defaultLimit: number) => {
    const value = Number(limitInputs[id] ?? defaultLimit);
    if (!Number.isInteger(value) || value < 0 || value > 365) {
      setError(
        isRtl
          ? "يجب أن يكون الحد السنوي بين 0 و365 يوماً."
          : "Annual limit must be a whole number from 0 to 365.",
      );
      return;
    }
    setBusyEmployee(id);
    setError("");
    try {
      const res = await authFetch(
        `/api/vacations/limits/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ annualVacationLimitDays: value }),
        },
      );
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to save annual vacation limit.");
      setLimitInputs((current) => ({
        ...current,
        [id]: String(data.annualVacationLimitDays),
      }));
      onEmployeesUpdated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save annual vacation limit.",
      );
    } finally {
      setBusyEmployee("");
    }
  };

  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      const res = await authFetch("/api/vacations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, startDate, endDate, reason }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to submit vacation request.");
      setRequests((current) => [data.request, ...current]);
      setShowRequestForm(false);
      setEmployeeId("");
      setStartDate("");
      setEndDate("");
      setReason("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit vacation request.",
      );
    }
  };

  const reviewRequest = async (
    request: VacationRequest,
    status: "Approved" | "Rejected",
  ) => {
    setError("");
    setBusyRequest(request.id);
    try {
      const res = await authFetch(
        `/api/vacations/${encodeURIComponent(request.id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to review vacation request.");
      setRequests((current) =>
        current.map((item) => (item.id === request.id ? data.request : item)),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to review vacation request.",
      );
    } finally {
      setBusyRequest("");
    }
  };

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
            onChange={(event) => setSelectedYear(Number(event.target.value))}
            className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-sm"
          />
          <button
            onClick={() => setShowRequestForm((current) => !current)}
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
            onChange={setEmployeeId}
            options={employeeOptions}
            searchOptions={searchEmployeeOptions}
            placeholder={isRtl ? "اختر الموظف" : "Select employee"}
            required
          />
          <input
            type="date"
            required
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="date"
            required
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => setEndDate(event.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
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
              {employeePagination.pageItems.map((employee) => {
                const defaultLimit = employee.annualVacationLimitDays ?? 21;
                const editedLimit = Number(
                  limitInputs[employee.id] ?? defaultLimit,
                );
                const limit = Number.isInteger(editedLimit)
                  ? editedLimit
                  : defaultLimit;
                const used = getUsedDays(employee.id);
                return (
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
                        value={limitInputs[employee.id] ?? limit}
                        onChange={(event) =>
                          setLimitInputs((current) => ({
                            ...current,
                            [employee.id]: event.target.value,
                          }))
                        }
                        className="w-20 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono">{used}</td>
                    <td className="px-4 py-3 font-mono">
                      {Math.max(0, limit - used)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => updateLimit(employee.id, limit)}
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
                );
              })}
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
          onPageChange={employeePagination.setCurrentPage}
          onPageSizeChange={setEmployeePageSize}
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
              onChange={(event) => setRequestSearch(event.target.value)}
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
            onChange={(event) => setRequestStatus(event.target.value)}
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
                            onClick={() => reviewRequest(request, "Approved")}
                            disabled={busyRequest === request.id}
                            title={isRtl ? "موافقة" : "Approve"}
                            className="rounded-md bg-emerald-600 p-1.5 text-white disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => reviewRequest(request, "Rejected")}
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
          onPageChange={requestPagination.setCurrentPage}
          onPageSizeChange={setRequestPageSize}
        />
      </section>
    </div>
  );
};
