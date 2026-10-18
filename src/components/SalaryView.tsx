import React, { useState, useEffect, useMemo } from "react";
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
} from "lucide-react";
import { SalaryRecord, Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";

interface SalaryViewProps {
  employees: Employee[];
}

export const SalaryView: React.FC<SalaryViewProps> = ({ employees }) => {
  const { canViewSalary, can, authFetch } = useAuth();
  const { t, isRtl } = useLanguage();
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [activePayslip, setActivePayslip] = useState<SalaryRecord | null>(null);

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  // Form state according to user requirement 2:
  // Base Salary, Financial Bonus, Responsibility Allowance, Absence Deduction, Advance Deduction, Total
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const [formPayPeriod, setFormPayPeriod] = useState("October 2026");
  const [formBaseSalary, setFormBaseSalary] = useState<number>(4000);
  const [formFinancialBonus, setFormFinancialBonus] = useState<number>(300);
  const [formResponsibilityAllowance, setFormResponsibilityAllowance] =
    useState<number>(250);
  const [formAbsenceDeduction, setFormAbsenceDeduction] = useState<number>(100);
  const [formAdvanceDeduction, setFormAdvanceDeduction] = useState<number>(150);
  const [formCurrency, setFormCurrency] = useState("USD");
  const [formStatus, setFormStatus] = useState<"Paid" | "Pending">("Paid");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Automatically calculated Total
  const computedTotal = useMemo(() => {
    const base = Number(formBaseSalary) || 0;
    const bonus = Number(formFinancialBonus) || 0;
    const resp = Number(formResponsibilityAllowance) || 0;
    const absence = Number(formAbsenceDeduction) || 0;
    const advance = Number(formAdvanceDeduction) || 0;
    return base + bonus + resp - absence - advance;
  }, [
    formBaseSalary,
    formFinancialBonus,
    formResponsibilityAllowance,
    formAbsenceDeduction,
    formAdvanceDeduction,
  ]);

  // When selecting an employee, populate base salary from their profile if possible
  const handleEmployeeSelect = (empId: string) => {
    setFormEmployeeId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp && emp.baseSalary) {
      // Extract numeric value from e.g. "$4,800" or "4800"
      const numeric = Number(emp.baseSalary.replace(/[^0-9.-]+/g, ""));
      if (!isNaN(numeric) && numeric > 0) {
        setFormBaseSalary(numeric);
      }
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

  const handleCreateSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmployeeId) return;

    setIsSubmitting(true);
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
          advanceDeduction: Number(formAdvanceDeduction) || 0,
          total: computedTotal,
          currency: formCurrency,
          paymentStatus: formStatus,
        }),
      });

      if (res.ok) {
        setShowAddForm(false);
        fetchSalaries();
      }
    } catch (err) {
      console.error("Failed to issue salary voucher:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Convert employee list for SearchableSelect
  const employeeOptions = useMemo(() => {
    return employees.map((emp) => ({
      value: emp.id,
      label: `${emp.fullName} (${emp.id})`,
      sublabel: `${emp.jobTitle} - ${emp.section}`,
      badge: emp.id,
    }));
  }, [employees]);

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
    const slipTotal =
      activePayslip.total !== undefined
        ? Number(activePayslip.total)
        : Number(activePayslip.netSalary) ||
          slipBase + slipBonus + slipResp - slipAbs - slipAdv;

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
        )}
      </div>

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
                  type="text"
                  required
                  value={formPayPeriod}
                  onChange={(e) => setFormPayPeriod(e.target.value)}
                  placeholder="October 2026"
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
                    step="50"
                    required
                    value={formBaseSalary}
                    onChange={(e) =>
                      setFormBaseSalary(Number(e.target.value) || 0)
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-7 pr-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-cyan-500 shadow-xs font-bold"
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
                    value={formFinancialBonus}
                    onChange={(e) =>
                      setFormFinancialBonus(Number(e.target.value) || 0)
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-emerald-700 dark:text-emerald-400 font-mono focus:outline-none focus:border-emerald-500 shadow-xs font-semibold"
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
                    value={formResponsibilityAllowance}
                    onChange={(e) =>
                      setFormResponsibilityAllowance(
                        Number(e.target.value) || 0,
                      )
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-sky-700 dark:text-sky-400 font-mono focus:outline-none focus:border-sky-500 shadow-xs font-semibold"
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
                    value={formAbsenceDeduction}
                    onChange={(e) =>
                      setFormAbsenceDeduction(Number(e.target.value) || 0)
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-rose-700 dark:text-rose-400 font-mono focus:outline-none focus:border-rose-500 shadow-xs font-semibold"
                  />
                </div>
              </div>

              {/* Advance Deduction */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-amber-500" />
                  <span>خصم السلفة</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-amber-500 font-mono text-xs">
                    -$
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="25"
                    value={formAdvanceDeduction}
                    onChange={(e) =>
                      setFormAdvanceDeduction(Number(e.target.value) || 0)
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-3 py-2 text-amber-700 dark:text-amber-400 font-mono focus:outline-none focus:border-amber-500 shadow-xs font-semibold"
                  />
                </div>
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
                      الأساسي + المكافأة + بدل المسؤولية - خصم الغياب - خصم
                      السلفة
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
                disabled={isSubmitting || !formEmployeeId}
                className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs shadow-md disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting
                  ? t("app.syncing")
                  : isRtl
                    ? "اعتماد وصرف القسيمة"
                    : "Authorize Voucher"}
              </button>
            </div>
          </form>
        </div>
      )}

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
                  <td colSpan={12} className="py-8 text-center text-slate-500">
                    جاري فك تشفير مسيرات الرواتب...
                  </td>
                </tr>
              ) : salaries.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-slate-500">
                    لا توجد مسيرات رواتب مسجلة حتى الآن.
                  </td>
                </tr>
              ) : (
                salaries.map((sal) => {
                  const sBase = Number(sal.baseSalary) || 0;
                  const sBonus = Number(sal.financialBonus) || 0;
                  const sResp = Number(sal.responsibilityAllowance) || 0;
                  const sAbs = Number(sal.absenceDeduction) || 0;
                  const sAdv = Number(sal.advanceDeduction) || 0;
                  const sTotal =
                    sal.total !== undefined
                      ? Number(sal.total)
                      : Number(sal.netSalary) ||
                        sBase + sBonus + sResp - sAbs - sAdv;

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
      </div>
    </div>
  );
};
