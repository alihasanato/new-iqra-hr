import { getTranslation } from "../../context/LanguageContext.js";
import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { Employee, VacationRequest } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";
import type { VacationViewProps } from "../components/VacationView.js";

export const useVacationView = (props: VacationViewProps) => {
  const { employees, employeesLoading, onEmployeesUpdated } = props;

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

  useAppDataRefresh(fetchRequests);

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

  const getEmployeeVacationSummary = (employee: Employee) => {
    const defaultLimit = employee.annualVacationLimitDays ?? 21;
    const editedLimit = Number(limitInputs[employee.id] ?? defaultLimit);
    const limit = Number.isInteger(editedLimit) ? editedLimit : defaultLimit;
    const used = getUsedDays(employee.id);

    return {
      limit,
      used,
      remaining: Math.max(0, limit - used),
    };
  };

  const employeeRows = employeePagination.pageItems.map((employee) => ({
    employee,
    ...getEmployeeVacationSummary(employee),
    limitInputValue:
      limitInputs[employee.id] ??
      String(employee.annualVacationLimitDays ?? 21),
  }));
  const handleYearChange = (event: ChangeEvent<HTMLInputElement>) =>
    setSelectedYear(Number(event.currentTarget.value));
  const handleToggleRequestForm = () =>
    setShowRequestForm((current) => !current);
  const handleEmployeeChange = (value: string) => setEmployeeId(value);
  const handleStartDateChange = (event: ChangeEvent<HTMLInputElement>) =>
    setStartDate(event.currentTarget.value);
  const handleEndDateChange = (event: ChangeEvent<HTMLInputElement>) =>
    setEndDate(event.currentTarget.value);
  const handleReasonChange = (event: ChangeEvent<HTMLInputElement>) =>
    setReason(event.currentTarget.value);
  const handleLimitInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const employeeId = event.currentTarget.dataset.employeeId;
    if (!employeeId) return;
    const value = event.currentTarget.value;
    setLimitInputs((current) => ({
      ...current,
      [employeeId]: value,
    }));
  };
  const handleLimitSave = (event: MouseEvent<HTMLButtonElement>) => {
    const employeeId = event.currentTarget.dataset.employeeId;
    if (!employeeId) return;
    const row = employeeRows.find((item) => item.employee.id === employeeId);
    if (row) void updateLimit(employeeId, row.limit);
  };
  const handleRequestSearchChange = (event: ChangeEvent<HTMLInputElement>) =>
    setRequestSearch(event.currentTarget.value);
  const handleRequestStatusChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setRequestStatus(event.currentTarget.value);
  const handleRequestReview = (event: MouseEvent<HTMLButtonElement>) => {
    const { requestId, status } = event.currentTarget.dataset;
    const request = requests.find((item) => item.id === requestId);
    if (request && (status === "Approved" || status === "Rejected")) {
      void reviewRequest(request, status);
    }
  };
  const handleEmployeePageChange = (page: number) =>
    employeePagination.setCurrentPage(page);
  const handleEmployeePageSizeChange = (size: number) =>
    setEmployeePageSize(size);
  const handleRequestPageChange = (page: number) =>
    requestPagination.setCurrentPage(page);
  const handleRequestPageSizeChange = (size: number) =>
    setRequestPageSize(size);

  const updateLimit = async (id: string, defaultLimit: number) => {
    const value = Number(limitInputs[id] ?? defaultLimit);
    if (!Number.isInteger(value) || value < 0 || value > 365) {
      setError(
        getTranslation("ui.inline.annual_limit_must_be_a_whole_number_from_0_to_36", isRtl ? "ar" : "en"),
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

  return {
    fetchRequests,
    yearRequests,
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
    requests,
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
    employees,
    employeesLoading,
    t,
    isRtl,
    employeeOptions,
    searchEmployeeOptions,
  };
};
