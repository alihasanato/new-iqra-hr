import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Lock,
  DollarSign,
  Plus,
  Printer,
  Eye,
  X,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Gift,
  Award,
  MinusCircle,
  Receipt,
  Search,
} from "lucide-react";
import { SalaryRecord, Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";
import { AdvancePaymentsModal } from "./AdvancePaymentsModal.js";
import { Pagination } from "./Pagination.js";
import { usePagination } from "../hooks/usePagination.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useEmployeeSearchOptions } from "../hooks/useEmployeeSearchOptions.js";

interface SalaryViewProps {
  employees: Employee[];
}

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

export const SalaryView: React.FC<SalaryViewProps> = ({ employees }) => {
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

  useEffect(() => {
    fetchSalaries();
  }, [canViewSalary]);

  useEffect(() => {
    if (!canViewSalary) return;
    authFetch("/api/salaries/settings")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok)
          throw new Error(data.error || "Failed to load payroll settings.");
        setAdvanceLimitPercentage(data.settings.advanceLimitPercentage);
        setAdvanceLimitInput(String(data.settings.advanceLimitPercentage));
      })
      .catch((err) => {
        console.error("Failed to fetch payroll settings:", err);
        setActionError(
          err instanceof Error
            ? err.message
            : "Failed to load payroll settings.",
        );
      });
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

  // If user lacks permission
  if (!canViewSalary) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-xl mx-auto my-12 text-center shadow-sm transition-colors">
        <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2">
          {isRtl
            ? "صلاحيات مسيرات الرواتب مقيدة ومحجوبة"
            : "Restricted Payroll & Compensation Records"}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          {isRtl
            ? "يتطلب الاطلاع على الرواتب تشفير مفاتيح الجلسة وصلاحية مسؤول الرواتب أو المدير العام وفق سياسة إدارة الوصول."
            : "Salary oversight requires elevated permissions (Payroll Officer or Super Admin). Your current role does not have authorization."}
        </p>
      </div>
    );
  }

  // Active Payslip Full In-Page View (Replacing Modal)
  if (activePayslip) {
    const slipBase = Number(activePayslip.baseSalary) || 0;
    const slipBonus = Number(activePayslip.financialBonus) || 0;
    const slipResp = Number(activePayslip.responsibilityAllowance) || 0;
    const slipAbs = Number(activePayslip.absenceDeduction) || 0;
    const slipAdv = Number(activePayslip.advanceDeduction) || 0;
    const slipOther = Number(activePayslip.otherDeduction) || 0;
    const slipTotal =
      activePayslip.total !== undefined
        ? Number(activePayslip.total)
        : Number(activePayslip.netSalary) ||
          slipBase + slipBonus + slipResp - slipAbs - slipAdv - slipOther;

    return (
      <div className="flex flex-col gap-6 max-w-3xl mx-auto animate-in fade-in duration-200">
        <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <button
            onClick={() => setActivePayslip(null)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isRtl ? "العودة لمسيرات الرواتب" : "Back to Payroll"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>{isRtl ? "طباعة القسيمة" : "Print Statement"}</span>
            </button>
          </div>
        </div>

        {/* Payslip Document Paper */}
        <div className="bg-white text-slate-900 border border-slate-300 rounded-2xl p-8 shadow-md space-y-6">
          <div className="flex items-center justify-between border-b-2 border-cyan-600 pb-4">
            <div>
              <span className="text-[10px] font-bold text-cyan-700 uppercase tracking-wider block">
                IQRA HR PAYROLL STATEMENT
              </span>
              <h2 className="text-base font-extrabold text-slate-900 mt-0.5">
                قسيمة الراتب والمسير المالي المعتمد
              </h2>
            </div>
            <div className="text-right font-mono text-xs">
              <span className="text-slate-500 block">PERIOD:</span>
              <strong className="text-slate-900">
                {activePayslip.payPeriod}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">
                {t("field.fullName")}:
              </span>
              <strong className="text-slate-900 text-sm">
                {activePayslip.employeeName}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">
                {t("field.id")}:
              </span>
              <strong className="font-mono text-slate-900">
                {activePayslip.employeeId}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">
                رقم القسيمة:
              </span>
              <strong className="font-mono text-cyan-800">
                {activePayslip.id}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">
                حالة الصرف:
              </span>
              <strong className="text-emerald-700 font-bold">
                {activePayslip.paymentStatus || "Paid"}
              </strong>
            </div>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
                <th className="py-2.5 px-3 text-right font-bold">
                  البند المالي
                </th>
                <th className="py-2.5 px-3 text-left font-bold">المبلغ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-2.5 px-3 text-slate-800 font-medium">
                  الراتب الأساسي
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-bold">
                  ${slipBase.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-emerald-800 font-medium flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-emerald-600" />
                  <span>المكافأة المالية</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-emerald-600">
                  +${slipBonus.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-sky-800 font-medium flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-sky-600" />
                  <span>بدل المسؤولية</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-sky-600">
                  +${slipResp.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-rose-800 font-medium flex items-center gap-1.5">
                  <MinusCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>خصم الغياب</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-rose-600">
                  -${slipAbs.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-amber-800 font-medium flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-amber-500" />
                  <span>خصم السلفة</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-amber-600">
                  -${slipAdv.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-rose-800 font-medium">
                  {isRtl ? "خصومات أخرى" : "Other deductions"}
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-rose-600">
                  -${slipOther.toLocaleString()}
                </td>
              </tr>
              <tr className="bg-cyan-50/60 font-bold border-t-2 border-cyan-600">
                <td className="py-3.5 px-3 text-slate-900 text-sm font-extrabold">
                  الإجمالي المستحق المصروف
                </td>
                <td className="py-3.5 px-3 text-left font-mono text-cyan-900 text-base font-extrabold">
                  ${slipTotal.toLocaleString()} {activePayslip.currency}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 flex justify-between items-center">
            <span>معتمد من: {activePayslip.approvedBy}</span>
            <span>
              تاريخ الإصدار:{" "}
              {activePayslip.createdAt
                ? new Date(activePayslip.createdAt).toLocaleDateString()
                : "2026-10-01"}
            </span>
          </div>
        </div>
      </div>
    );
  }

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

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-200">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "إجمالي مسير الرواتب المصروفة" : "Total Net Payroll"}
          </span>
          <div className="text-xl font-bold text-cyan-600 dark:text-cyan-400 font-mono mt-1 tabular-nums">
            ${totalPayroll.toLocaleString()} USD
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "قسائم مصروفة ومعتمدة" : "Paid Vouchers"}
          </span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 tabular-nums">
            {paidCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "قسائم تحت المعالجة" : "Pending Authorization"}
          </span>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono mt-1 tabular-nums">
            {pendingCount}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <Lock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <span>
            {isRtl
              ? "السجلات المالية مشفرة ومحمية بصلاحية مسؤول الرواتب."
              : "Financial records encrypted at rest, restricted by RBAC policy."}
          </span>
        </div>

        {can("salary:write") && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAdvanceModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>{isRtl ? "سجل السلف" : "Advance payments"}</span>
            </button>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm shadow-cyan-500/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {showAddForm
                  ? isRtl
                    ? "إغلاق النموذج"
                    : "Close Form"
                  : isRtl
                    ? "إصدار قسيمة راتب"
                    : "Generate Voucher"}
              </span>
            </button>
          </div>
        )}
      </div>

      {can("salary:write") && (
        <div className="flex flex-wrap items-end justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {isRtl
                ? "الحد الأقصى للسلفة كنسبة من الراتب الأساسي"
                : "Monthly advance limit (% of base salary)"}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={advanceLimitInput}
                onChange={(e) => setAdvanceLimitInput(e.target.value)}
                className="w-28 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-sm font-mono"
                aria-label={
                  isRtl ? "نسبة حد السلفة" : "Advance limit percentage"
                }
              />
              <span className="text-sm text-slate-500">%</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveAdvanceLimit}
            disabled={isSavingSettings}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
          >
            {isSavingSettings
              ? t("app.saving")
              : isRtl
                ? "حفظ الحد"
                : "Save limit"}
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {actionError}
        </div>
      )}

      {/* In-Page Add Voucher Form (Replacing Modal) */}
      {showAddForm && (
        <div className="bg-white dark:bg-slate-900 border border-cyan-300 dark:border-cyan-800/80 rounded-2xl p-6 shadow-md transition-colors animate-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>
                {isRtl
                  ? "إصدار وتوثيق قسيمة راتب جديدة"
                  : "Authorize Payroll Voucher"}
              </span>
            </h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handleCreateSalary}
            className="space-y-4 text-xs text-slate-700 dark:text-slate-300"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {/* Searchable Select for Employee */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("field.fullName")} *
                </label>
                <SearchableSelect
                  value={formEmployeeId}
                  onChange={handleEmployeeSelect}
                  options={employeeOptions}
                  searchOptions={searchEmployeeOptions}
                  placeholder={
                    isRtl
                      ? "ابحث واختر الموظف..."
                      : "Search & select employee..."
                  }
                  searchPlaceholder={
                    isRtl
                      ? "اكتب اسم الموظف أو الكود للبحث..."
                      : "Type employee name or ID..."
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  فترة المسير *
                </label>
                <input
                  type="month"
                  required
                  value={formPayPeriod}
                  onChange={(e) => {
                    setFormPayPeriod(e.target.value);
                    setActionError("");
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs font-semibold"
                />
              </div>

              {/* Base Salary */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  الراتب الأساسي *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">
                    $
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    readOnly
                    value={formBaseSalary}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-7 pr-3 py-2 text-slate-900 dark:text-slate-100 font-mono shadow-xs font-bold"
                  />
                </div>
              </div>

              {/* Financial Bonus */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-emerald-500" />
                  <span>المكافأة المالية</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-emerald-500 font-mono text-xs">
                    +$
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="25"
                    readOnly
                    value={formFinancialBonus}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-emerald-700 dark:text-emerald-400 font-mono shadow-xs font-semibold"
                  />
                </div>
              </div>

              {/* Responsibility Allowance */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-sky-500" />
                  <span>بدل المسؤولية</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sky-500 font-mono text-xs">
                    +$
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="25"
                    readOnly
                    value={formResponsibilityAllowance}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-sky-700 dark:text-sky-400 font-mono shadow-xs font-semibold"
                  />
                </div>
              </div>

              {/* Absence Deduction */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1.5">
                  <MinusCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>خصم الغياب</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-rose-500 font-mono text-xs">
                    -$
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="25"
                    readOnly
                    value={formAbsenceDeduction}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-rose-700 dark:text-rose-400 font-mono shadow-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {isRtl ? "خصومات أخرى" : "Other deductions"}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-rose-500 font-mono text-xs">
                    -$
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    readOnly
                    value={formOtherDeduction}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-rose-700 dark:text-rose-400 font-mono shadow-xs font-semibold"
                  />
                </div>
              </div>

              {/* Monthly advances are recorded separately and automatically deducted. */}
              <div className="sm:col-span-2 md:col-span-1 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/20 p-3">
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {isRtl ? "السلفة لهذا الشهر" : "Advances this month"}
                  </span>
                </label>
                <div className="font-mono font-bold text-amber-700 dark:text-amber-300">
                  ${monthlyAdvanceTotal.toLocaleString()} / $
                  {monthlyAdvanceLimit.toLocaleString()}
                </div>
                <p className="mt-1 text-[10px] text-slate-500">
                  {isRtl
                    ? `المسموح ${advanceLimitPercentage}% من الأساسي. سيُخصم إجمالي هذا الشهر تلقائياً في القسيمة.`
                    : `Limit ${advanceLimitPercentage}% of base salary; this month's total is deducted automatically.`}
                </p>
              </div>

              {/* Total (Calculated) */}
              <div className="col-span-1 sm:col-span-2 bg-gradient-to-r from-cyan-50/70 via-sky-50/50 to-slate-50 dark:from-cyan-950/40 dark:via-sky-950/30 dark:to-slate-950 p-4 rounded-xl border-2 border-cyan-400/50 dark:border-cyan-700/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                  <div>
                    <span className="text-slate-700 dark:text-slate-300 font-bold text-xs block">
                      {isRtl ? "الإجمالي المحسوب:" : "Calculated Total:"}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isRtl
                        ? "حسب بيانات المسير المعتمد، بما فيها السلف والخصومات الأخرى."
                        : "Calculated from the approved payroll row, including advances and other deductions."}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-extrabold text-cyan-700 dark:text-cyan-300 font-mono tracking-tight">
                    ${computedTotal.toLocaleString()} {formCurrency}
                  </span>
                </div>
              </div>
            </div>

            {formEmployeeId && (
              <div
                role={payrollRowStatus === "error" ? "alert" : "status"}
                className={`rounded-lg border px-3 py-2 text-xs ${
                  payrollRowStatus === "ready"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : payrollRowStatus === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                      : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
                }`}
              >
                {payrollRowStatus === "loading"
                  ? isRtl
                    ? "جارٍ تحميل بيانات مسير القسم..."
                    : "Loading department payroll data..."
                  : payrollRowStatus === "ready"
                    ? isRtl
                      ? `تم تحميل بيانات الموظف من المسير المعتمد${approvedPayrollRow?.notes ? ` — ${approvedPayrollRow.notes}` : ""}`
                      : `Loaded from the approved department payroll${approvedPayrollRow?.notes ? ` — ${approvedPayrollRow.notes}` : ""}`
                    : payrollRowStatus === "error"
                      ? isRtl
                        ? "تعذر تحميل بيانات المسير المعتمد."
                        : "Could not load the approved payroll row."
                      : isRtl
                        ? "لا يوجد صف معتمد لهذا الموظف والشهر. اعتمد مسير القسم أولاً."
                        : "No approved payroll row for this employee and month. Approve the department sheet first."}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {t("action.cancel")}
              </button>
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  isLoadingAdvances ||
                  payrollRowStatus !== "ready" ||
                  !formEmployeeId ||
                  voucherAlreadyExists
                }
                className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs shadow-md disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting
                  ? t("app.saving")
                  : isRtl
                    ? "اعتماد وصرف القسيمة"
                    : "Authorize Voucher"}
              </button>
            </div>
            {voucherAlreadyExists && (
              <p
                role="alert"
                className="text-right text-rose-600 dark:text-rose-400"
              >
                {isRtl
                  ? "تم إصدار قسيمة لهذا الموظف في الشهر المحدد بالفعل."
                  : "A voucher already exists for this employee and month."}
              </p>
            )}
          </form>
        </div>
      )}

      {showAdvanceModal && (
        <AdvancePaymentsModal
          employees={employees}
          onClose={() => setShowAdvanceModal(false)}
          onAdvanceRecorded={(employeeId, payPeriod) => {
            if (employeeId === formEmployeeId && payPeriod === formPayPeriod) {
              fetchAdvanceDetails(employeeId, payPeriod);
            }
          }}
        />
      )}

      {/* Salary Search and Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className={`absolute ${isRtl ? "right-3" : "left-3"} top-2.5 h-4 w-4 text-slate-400`}
          />
          <input
            type="search"
            value={salarySearch}
            onChange={(event) => setSalarySearch(event.target.value)}
            placeholder={
              isRtl
                ? "ابحث بالاسم أو الفترة أو الرمز..."
                : "Search by employee, voucher, or period..."
            }
            className={`w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 ${isRtl ? "pl-3 pr-9" : "pl-9 pr-3"}`}
          />
        </div>
        <select
          value={salaryStatus}
          onChange={(event) => setSalaryStatus(event.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950"
        >
          <option value="ALL">{isRtl ? "جميع الحالات" : "All statuses"}</option>
          <option value="Paid">{isRtl ? "مدفوع" : "Paid"}</option>
          <option value="Pending">{isRtl ? "قيد الانتظار" : "Pending"}</option>
        </select>
      </div>

      {/* Salaries Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                <th className="py-3 px-3">رقم القسيمة</th>
                <th className="py-3 px-3">كود الموظف</th>
                <th className="py-3 px-4">الاسم الكامل</th>
                <th className="py-3 px-3">فترة المسير</th>
                <th className="py-3 px-3">الأساسي</th>
                <th className="py-3 px-3 text-emerald-600 dark:text-emerald-400">
                  مكافأة مالية
                </th>
                <th className="py-3 px-3 text-sky-600 dark:text-sky-400">
                  بدل مسؤولية
                </th>
                <th className="py-3 px-3 text-rose-600 dark:text-rose-400">
                  خصم غياب
                </th>
                <th className="py-3 px-3 text-amber-600 dark:text-amber-400">
                  خصم سلفة
                </th>
                <th className="py-3 px-3 text-rose-600 dark:text-rose-400">
                  خصومات أخرى
                </th>
                <th className="py-3 px-3 font-bold text-cyan-700 dark:text-cyan-400">
                  الإجمالي
                </th>
                <th className="py-3 px-3">الحالة</th>
                <th className="py-3 px-3 text-right">القسيمة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={13} className="py-8 text-center text-slate-500">
                    جاري فك تشفير مسيرات الرواتب...
                  </td>
                </tr>
              ) : filteredSalaries.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-8 text-center text-slate-500">
                    لا توجد مسيرات رواتب مسجلة حتى الآن.
                  </td>
                </tr>
              ) : (
                salaryPageItems.map((sal) => {
                  const sBase = Number(sal.baseSalary) || 0;
                  const sBonus = Number(sal.financialBonus) || 0;
                  const sResp = Number(sal.responsibilityAllowance) || 0;
                  const sAbs = Number(sal.absenceDeduction) || 0;
                  const sAdv = Number(sal.advanceDeduction) || 0;
                  const sOther = Number(sal.otherDeduction) || 0;
                  const sTotal =
                    sal.total !== undefined
                      ? Number(sal.total)
                      : Number(sal.netSalary) ||
                        sBase + sBonus + sResp - sAbs - sAdv - sOther;

                  return (
                    <tr
                      key={sal.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 font-mono font-bold text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                        {sal.id}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {sal.employeeId}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {sal.employeeName}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {sal.payPeriod}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-800 dark:text-slate-200">
                        ${sBase.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 font-mono text-emerald-600 dark:text-emerald-400">
                        {sBonus > 0 ? `+$${sBonus.toLocaleString()}` : "$0"}
                      </td>
                      <td className="py-3 px-3 font-mono text-sky-600 dark:text-sky-400">
                        {sResp > 0 ? `+$${sResp.toLocaleString()}` : "$0"}
                      </td>
                      <td className="py-3 px-3 font-mono text-rose-600 dark:text-rose-400">
                        {sAbs > 0 ? `-$${sAbs.toLocaleString()}` : "$0"}
                      </td>
                      <td className="py-3 px-3 font-mono text-amber-600 dark:text-amber-400">
                        {sAdv > 0 ? `-$${sAdv.toLocaleString()}` : "$0"}
                      </td>
                      <td className="py-3 px-3 font-mono text-rose-600 dark:text-rose-400">
                        {sOther > 0 ? `-$${sOther.toLocaleString()}` : "$0"}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                        ${sTotal.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            (sal.paymentStatus || "Paid") === "Paid"
                              ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {sal.paymentStatus || "Paid"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => setActivePayslip(sal)}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <Eye className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                          <span>عرض القسيمة</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={salaryPage}
          pageSize={salaryPageSize}
          totalItems={filteredSalaries.length}
          totalPages={salaryTotalPages}
          onPageChange={setSalaryPage}
          onPageSizeChange={setSalaryPageSize}
        />
      </div>
    </div>
  );
};
