import { useState, useEffect, useMemo, useRef } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import {
  Lock,
  Printer,
  ArrowLeft,
  ArrowRight,
  Gift,
  Award,
  MinusCircle,
  Receipt,
} from "lucide-react";
import { SalaryRecord, Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";
import type { SalaryViewProps } from "../components/SalaryView.js";

interface ApprovedPayrollRow {
  employeeId: string;
  employeeName: string;
  baseSalary: number;
  financialBonus: number;
  responsibilityAllowance: number;
  absenceDeduction: number;
  advanceDeduction: number;
  otherDeduction: number;
  netSalary: number;
  notes: string;
}

interface DepartmentPayrollSubmission {
  department: string;
  status: "Draft" | "Submitted" | "Approved" | "Rejected";
  rows: ApprovedPayrollRow[];
}

function salaryPeriodMatches(recordPeriod: string, selectedPeriod: string) {
  const match = /^([a-z]+)\s+(\d{4})$/i.exec(recordPeriod.trim());
  if (!match) return recordPeriod === selectedPeriod;
  const months = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ];
  const month = months.indexOf(match[1].toLowerCase());
  return (
    month >= 0 &&
    `${match[2]}-${String(month + 1).padStart(2, "0")}` === selectedPeriod
  );
}

export const useSalaryView = (props: SalaryViewProps) => {
  const { employees } = props;

  const { canViewSalary, can, authFetch } = useAuth();
  const { t, isRtl } = useLanguage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [salarySearch, setSalarySearch] = usePersistentState(
    "iqra_hr.salary.search",
    "",
  );
  const [salaryStatus, setSalaryStatus] = usePersistentState(
    "iqra_hr.salary.status",
    "ALL",
  );
  const [salaryPageSize, setSalaryPageSize] = usePersistentState(
    "iqra_hr.salary.pageSize",
    25,
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [activePayslip, setActivePayslip] = useState<SalaryRecord | null>(null);
  const [advanceLimitPercentage, setAdvanceLimitPercentage] = useState(30);
  const [advanceLimitInput, setAdvanceLimitInput] = useState("30");
  const [monthlyAdvanceTotal, setMonthlyAdvanceTotal] = useState(0);
  const [monthlyAdvanceLimit, setMonthlyAdvanceLimit] = useState(0);
  const [isLoadingAdvances, setIsLoadingAdvances] = useState(false);
  const advanceFetchId = useRef(0);
  const [actionError, setActionError] = useState("");
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  const currentMonth = new Date();
  const [formPayPeriod, setFormPayPeriod] = useState(
    `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`,
  );
  // Form state according to user requirement 2:
  // Base Salary, Financial Bonus, Responsibility Allowance, Absence Deduction, Advance Deduction, Total
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const [formBaseSalary, setFormBaseSalary] = useState<number>(4000);
  const [formFinancialBonus, setFormFinancialBonus] = useState<number>(300);
  const [formResponsibilityAllowance, setFormResponsibilityAllowance] =
    useState<number>(250);
  const [formAbsenceDeduction, setFormAbsenceDeduction] = useState<number>(100);
  const [formOtherDeduction, setFormOtherDeduction] = useState<number>(0);
  const [approvedPayrollRow, setApprovedPayrollRow] =
    useState<ApprovedPayrollRow | null>(null);
  const [payrollRowStatus, setPayrollRowStatus] = useState<
    "loading" | "ready" | "missing" | "error"
  >("missing");
  const [formCurrency, setFormCurrency] = useState("USD");
  const [formStatus, setFormStatus] = useState<"Paid" | "Pending">("Paid");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const filteredSalaries = salaries.filter((salary) => {
    const query = salarySearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      salary.employeeName.toLowerCase().includes(query) ||
      salary.employeeId.toLowerCase().includes(query) ||
      salary.id.toLowerCase().includes(query) ||
      salary.payPeriod.toLowerCase().includes(query);
    const matchesStatus =
      salaryStatus === "ALL" ||
      (salary.paymentStatus || "Paid") === salaryStatus;
    return matchesSearch && matchesStatus;
  });
  const {
    currentPage: salaryPage,
    setCurrentPage: setSalaryPage,
    totalPages: salaryTotalPages,
    pageItems: salaryPageItems,
  } = usePagination(
    filteredSalaries,
    salaryPageSize,
    JSON.stringify([salarySearch, salaryStatus]),
    "iqra_hr.salary.pagination",
    isLoading,
  );

  // Automatically calculated Total
  const computedTotal = useMemo(() => {
    const base = Number(formBaseSalary) || 0;
    const bonus = Number(formFinancialBonus) || 0;
    const resp = Number(formResponsibilityAllowance) || 0;
    const absence = Number(formAbsenceDeduction) || 0;
    const other = Number(formOtherDeduction) || 0;
    return base + bonus + resp - absence - monthlyAdvanceTotal - other;
  }, [
    formBaseSalary,
    formFinancialBonus,
    formResponsibilityAllowance,
    formAbsenceDeduction,
    formOtherDeduction,
    monthlyAdvanceTotal,
  ]);

  // When selecting an employee, populate base salary from their profile if possible
  const handleEmployeeSelect = (empId: string) => {
    setFormEmployeeId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp && emp.baseSalary) {
      // Extract numeric value from e.g. "$4,800" or "4800"
      const numeric = Number(emp.baseSalary.replace(/[^0-9.-]+/g, ""));
      if (Number.isFinite(numeric) && numeric > 0) {
        setFormBaseSalary(numeric);
      }
    }
    setActionError("");
  };

  const fetchAdvanceDetails = async (employeeId: string, payPeriod: string) => {
    const fetchId = ++advanceFetchId.current;
    if (!employeeId || !payPeriod) {
      setMonthlyAdvanceTotal(0);
      setMonthlyAdvanceLimit(0);
      setIsLoadingAdvances(false);
      return;
    }
    setIsLoadingAdvances(true);
    try {
      const params = new URLSearchParams({ employeeId, payPeriod });
      const res = await authFetch(`/api/salaries/advances?${params}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load monthly advances.");
      }
      if (fetchId !== advanceFetchId.current) return;
      setMonthlyAdvanceTotal(data.total);
      setMonthlyAdvanceLimit(data.limit);
      setFormBaseSalary(data.baseSalary);
      setActionError("");
    } catch (err) {
      if (fetchId === advanceFetchId.current) {
        setActionError(
          err instanceof Error
            ? err.message
            : "Failed to load monthly advances.",
        );
      }
    } finally {
      if (fetchId === advanceFetchId.current) setIsLoadingAdvances(false);
    }
  };

  const fetchSalaries = async () => {
    if (!canViewSalary) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await authFetch("/api/salaries");
      if (res.ok) {
        const data = await res.json();
        setSalaries(data.salaries || []);
      }
    } catch (err) {
      console.error("Failed to fetch salaries:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPayrollSettings = async () => {
    if (!canViewSalary) return;
    try {
      const res = await authFetch("/api/salaries/settings");
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to load payroll settings.");
      setAdvanceLimitPercentage(data.settings.advanceLimitPercentage);
      setAdvanceLimitInput(String(data.settings.advanceLimitPercentage));
    } catch (err) {
      console.error("Failed to fetch payroll settings:", err);
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to load payroll settings.",
      );
    }
  };

  useAppDataRefresh(() => {
    void fetchSalaries();
    void fetchPayrollSettings();
  });

  useEffect(() => {
    fetchSalaries();
  }, [canViewSalary]);

  useEffect(() => {
    void fetchPayrollSettings();
  }, [canViewSalary, authFetch]);

  useEffect(() => {
    fetchAdvanceDetails(formEmployeeId, formPayPeriod);
  }, [formEmployeeId, formPayPeriod]);

  useEffect(() => {
    let isCurrent = true;
    const employee = employees.find((item) => item.id === formEmployeeId);
    setApprovedPayrollRow(null);
    if (!formEmployeeId || !formPayPeriod || !employee) {
      setPayrollRowStatus("missing");
      return () => {
        isCurrent = false;
      };
    }
    setPayrollRowStatus("loading");
    authFetch(
      `/api/department-payroll?payPeriod=${encodeURIComponent(formPayPeriod)}`,
    )
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Failed to load department payroll.");
        const department = employee.section.trim().toLocaleLowerCase();
        const submission = (
          data.submissions as DepartmentPayrollSubmission[]
        ).find(
          (item) =>
            item.status === "Approved" &&
            item.department.trim().toLocaleLowerCase() === department,
        );
        const row =
          submission?.rows.find(
            (item) =>
              item.employeeId === formEmployeeId && item.employeeName.trim(),
          ) ?? null;
        if (!isCurrent) return;
        setApprovedPayrollRow(row);
        setPayrollRowStatus(row ? "ready" : "missing");
        if (row) {
          setFormBaseSalary(row.baseSalary);
          setFormFinancialBonus(row.financialBonus);
          setFormResponsibilityAllowance(row.responsibilityAllowance);
          setFormAbsenceDeduction(row.absenceDeduction);
          setFormOtherDeduction(row.otherDeduction);
        }
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;
        setPayrollRowStatus("error");
        setActionError(
          error instanceof Error
            ? error.message
            : "Failed to load department payroll.",
        );
      });
    return () => {
      isCurrent = false;
    };
  }, [authFetch, employees, formEmployeeId, formPayPeriod]);

  const handleSaveAdvanceLimit = async () => {
    const percentage = Number(advanceLimitInput);
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      setActionError(
        isRtl
          ? "يجب أن تكون النسبة بين 0 و100."
          : "Percentage must be between 0 and 100.",
      );
      return;
    }
    setIsSavingSettings(true);
    setActionError("");
    try {
      const res = await authFetch("/api/salaries/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ advanceLimitPercentage: percentage }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to save advance limit.");
      setAdvanceLimitPercentage(data.settings.advanceLimitPercentage);
      await fetchAdvanceDetails(formEmployeeId, formPayPeriod);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to save advance limit.",
      );
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleCreateSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmployeeId) return;
    if (payrollRowStatus !== "ready" || !approvedPayrollRow) {
      setActionError(
        isRtl
          ? "لا يمكن إصدار القسيمة قبل اعتماد بيانات الموظف في مسير القسم."
          : "A voucher cannot be issued until this employee's department payroll row is approved.",
      );
      return;
    }

    setIsSubmitting(true);
    setActionError("");
    try {
      const res = await authFetch("/api/salaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: formEmployeeId,
          payPeriod: formPayPeriod,
          baseSalary: Number(formBaseSalary) || 0,
          financialBonus: Number(formFinancialBonus) || 0,
          responsibilityAllowance: Number(formResponsibilityAllowance) || 0,
          absenceDeduction: Number(formAbsenceDeduction) || 0,
          currency: formCurrency,
          paymentStatus: formStatus,
          notes: approvedPayrollRow.notes,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to issue salary voucher.");
      if (res.ok) {
        setShowAddForm(false);
        await fetchSalaries();
      }
    } catch (err) {
      console.error("Failed to issue salary voucher:", err);
      setActionError(
        err instanceof Error ? err.message : "Failed to issue salary voucher.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const voucherAlreadyExists = salaries.some(
    (salary) =>
      salary.employeeId === formEmployeeId &&
      salaryPeriodMatches(salary.payPeriod, formPayPeriod),
  );

  const getSalaryBreakdown = (salary: SalaryRecord) => {
    const sBase = Number(salary.baseSalary) || 0;
    const sBonus = Number(salary.financialBonus) || 0;
    const sResp = Number(salary.responsibilityAllowance) || 0;
    const sAbs = Number(salary.absenceDeduction) || 0;
    const sAdv = Number(salary.advanceDeduction) || 0;
    const sOther = Number(salary.otherDeduction) || 0;
    const sTotal =
      salary.total !== undefined
        ? Number(salary.total)
        : Number(salary.netSalary) ||
          sBase + sBonus + sResp - sAbs - sAdv - sOther;

    return { sBase, sBonus, sResp, sAbs, sAdv, sOther, sTotal };
  };

  const salaryPageRows = salaryPageItems.map((salary) => ({
    ...salary,
    ...getSalaryBreakdown(salary),
    paymentStatusLabel: salary.paymentStatus || "Paid",
    isPaid: (salary.paymentStatus || "Paid") === "Paid",
    baseDisplay: `$${(Number(salary.baseSalary) || 0).toLocaleString()}`,
    bonusDisplay:
      Number(salary.financialBonus) > 0
        ? `+$${Number(salary.financialBonus).toLocaleString()}`
        : "$0",
    responsibilityDisplay:
      Number(salary.responsibilityAllowance) > 0
        ? `+$${Number(salary.responsibilityAllowance).toLocaleString()}`
        : "$0",
    absenceDisplay:
      Number(salary.absenceDeduction) > 0
        ? `-$${Number(salary.absenceDeduction).toLocaleString()}`
        : "$0",
    advanceDisplay:
      Number(salary.advanceDeduction) > 0
        ? `-$${Number(salary.advanceDeduction).toLocaleString()}`
        : "$0",
    otherDisplay:
      Number(salary.otherDeduction) > 0
        ? `-$${Number(salary.otherDeduction).toLocaleString()}`
        : "$0",
    totalDisplay: `$${getSalaryBreakdown(salary).sTotal.toLocaleString()}`,
  }));
  const canWriteSalary = can("salary:write");
  const handleClosePayslip = () => setActivePayslip(null);
  const handlePrintPayslip = () => window.print();
  const handleAdvanceLimitInputChange = (
    event: ChangeEvent<HTMLInputElement>,
  ) => setAdvanceLimitInput(event.currentTarget.value);
  const handleOpenAdvanceModal = () => setShowAdvanceModal(true);
  const handleToggleSalaryForm = () => setShowAddForm((current) => !current);
  const handleCloseSalaryForm = () => setShowAddForm(false);
  const handleFormPayPeriodChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFormPayPeriod(event.currentTarget.value);
    setActionError("");
  };
  const handleCloseAdvanceModal = () => setShowAdvanceModal(false);
  const handleAdvanceRecorded = (employeeId: string, payPeriod: string) => {
    if (employeeId === formEmployeeId && payPeriod === formPayPeriod) {
      void fetchAdvanceDetails(employeeId, payPeriod);
    }
  };
  const handleSalarySearchChange = (event: ChangeEvent<HTMLInputElement>) =>
    setSalarySearch(event.currentTarget.value);
  const handleSalaryStatusChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setSalaryStatus(event.currentTarget.value);
  const handleOpenPayslip = (event: MouseEvent<HTMLButtonElement>) => {
    const salary = salaries.find(
      (item) => item.id === event.currentTarget.dataset.salaryId,
    );
    if (salary) setActivePayslip(salary);
  };
  const handlePageChange = (page: number) => setSalaryPage(page);
  const handlePageSizeChange = (size: number) => setSalaryPageSize(size);

  const slipBase = Number(activePayslip?.baseSalary) || 0;
  const slipBonus = Number(activePayslip?.financialBonus) || 0;
  const slipResp = Number(activePayslip?.responsibilityAllowance) || 0;
  const slipAbs = Number(activePayslip?.absenceDeduction) || 0;
  const slipAdv = Number(activePayslip?.advanceDeduction) || 0;
  const slipOther = Number(activePayslip?.otherDeduction) || 0;
  const slipTotal = activePayslip
    ? activePayslip.total !== undefined
      ? Number(activePayslip.total)
      : Number(activePayslip.netSalary) ||
        slipBase + slipBonus + slipResp - slipAbs - slipAdv - slipOther
    : 0;

  // Calculate totals
  const totalPayroll = salaries.reduce(
    (acc, s) => acc + (s.total ?? s.netSalary ?? 0),
    0,
  );
  const paidCount = salaries.filter(
    (s) => (s.paymentStatus || "Paid") === "Paid",
  ).length;
  const pendingCount = salaries.filter(
    (s) => s.paymentStatus === "Pending",
  ).length;
  const formattedTotalPayroll = totalPayroll.toLocaleString();
  const formattedMonthlyAdvanceTotal = monthlyAdvanceTotal.toLocaleString();
  const formattedMonthlyAdvanceLimit = monthlyAdvanceLimit.toLocaleString();
  const formattedComputedTotal = computedTotal.toLocaleString();
  const slipDisplay = {
    base: slipBase.toLocaleString(),
    bonus: slipBonus.toLocaleString(),
    responsibility: slipResp.toLocaleString(),
    absence: slipAbs.toLocaleString(),
    advance: slipAdv.toLocaleString(),
    other: slipOther.toLocaleString(),
    total: slipTotal.toLocaleString(),
    paymentStatus: activePayslip?.paymentStatus || "Paid",
    createdDate: activePayslip?.createdAt
      ? new Date(activePayslip.createdAt).toLocaleDateString()
      : "2026-10-01",
  };

  return {
    ArrowIcon,
    filteredSalaries,
    computedTotal,
    formattedComputedTotal,
    handleEmployeeSelect,
    handleSaveAdvanceLimit,
    handleCreateSalary,
    voucherAlreadyExists,
    handleClosePayslip,
    handlePrintPayslip,
    handleAdvanceLimitInputChange,
    handleOpenAdvanceModal,
    handleToggleSalaryForm,
    handleCloseSalaryForm,
    handleFormPayPeriodChange,
    handleCloseAdvanceModal,
    handleAdvanceRecorded,
    handleSalarySearchChange,
    handleSalaryStatusChange,
    handleOpenPayslip,
    handlePageChange,
    handlePageSizeChange,
    salaryPageRows,
    formattedTotalPayroll,
    paidCount,
    pendingCount,
    formattedMonthlyAdvanceTotal,
    formattedMonthlyAdvanceLimit,
    slipDisplay,
    isLoading,
    salarySearch,
    salaryStatus,
    salaryPageSize,
    showAddForm,
    showAdvanceModal,
    activePayslip,
    advanceLimitPercentage,
    advanceLimitInput,
    monthlyAdvanceTotal,
    monthlyAdvanceLimit,
    isLoadingAdvances,
    actionError,
    isSavingSettings,
    formPayPeriod,
    formEmployeeId,
    formBaseSalary,
    formFinancialBonus,
    formResponsibilityAllowance,
    formAbsenceDeduction,
    formOtherDeduction,
    approvedPayrollRow,
    payrollRowStatus,
    formCurrency,
    formStatus,
    isSubmitting,
    employees,
    canViewSalary,
    canWriteSalary,
    t,
    isRtl,
    employeeOptions,
    searchEmployeeOptions,
    salaryPage,
    salaryTotalPages,
  };
};
