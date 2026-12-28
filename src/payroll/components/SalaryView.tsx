import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  DollarSign,
  Plus,
  Eye,
  X,
  Calculator,
  Gift,
  Award,
  MinusCircle,
  Receipt,
  Search,
  Lock,
  Printer,
} from "lucide-react";
import { Employee } from "../../types/index.js";
import { SearchableSelect } from "../../shared/components/SearchableSelect.js";
import { AdvancePaymentsModal } from "./AdvancePaymentsModal.js";
import { Pagination } from "../../shared/components/Pagination.js";
import { useSalaryView } from "../hooks/useSalaryView.js";

export interface SalaryViewProps {
  employees: Employee[];
}

export const SalaryView: React.FC<SalaryViewProps> = ({ employees }) => {
  const {
    ArrowIcon,
    filteredSalaries,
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
    canViewSalary,
    canWriteSalary,
    t,
    isRtl,
    employeeOptions,
    searchEmployeeOptions,
    salaryPage,
    salaryTotalPages,
  } = useSalaryView({ employees });
  // If user lacks permission
  if (!canViewSalary) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-xl mx-auto my-12 text-center shadow-sm transition-colors">
        <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2">
          {getTranslation("ui.inline.restricted_payroll_compensation_records", isRtl ? "ar" : "en")}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          {getTranslation("ui.inline.salary_oversight_requires_elevated_permissions_p", isRtl ? "ar" : "en")}
        </p>
      </div>
    );
  }

  // Active Payslip Full In-Page View (Replacing Modal)
  if (activePayslip) {
    return (
      <div className="flex flex-col gap-6 max-w-3xl mx-auto animate-in fade-in duration-200">
        <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <button
            onClick={handleClosePayslip}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{getTranslation("ui.inline.back_to_payroll", isRtl ? "ar" : "en")}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintPayslip}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>{getTranslation("ui.inline.print_statement", isRtl ? "ar" : "en")}</span>
            </button>
          </div>
        </div>

        {/* Payslip Document Paper */}
        <div className="bg-white text-slate-900 border border-slate-300 rounded-2xl p-8 shadow-md space-y-6">
          <div className="flex items-center justify-between border-b-2 border-cyan-600 pb-4">
            <div>
              <span className="text-[10px] font-bold text-cyan-700 uppercase tracking-wider block">
                {t("salary.statement")}
              </span>
              <h2 className="text-base font-extrabold text-slate-900 mt-0.5">
                {t("salary.payslip_title")}
              </h2>
            </div>
            <div className="text-right font-mono text-xs">
              <span className="text-slate-500 block">{t("salary.period")}:</span>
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
                {t("salary.voucher_number")}:
              </span>
              <strong className="font-mono text-cyan-800">
                {activePayslip.id}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">
                {t("salary.payment_status")}:
              </span>
              <strong className="text-emerald-700 font-bold">
                {slipDisplay.paymentStatus}
              </strong>
            </div>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
                <th className="py-2.5 px-3 text-right font-bold">
                  {t("salary.financial_item")}
                </th>
                <th className="py-2.5 px-3 text-left font-bold">{t("salary.amount")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-2.5 px-3 text-slate-800 font-medium">
                  {t("field.baseSalary")}
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-bold">
                  ${slipDisplay.base}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-emerald-800 font-medium flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t("salary.bonus")}</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-emerald-600">
                  +${slipDisplay.bonus}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-sky-800 font-medium flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-sky-600" />
                  <span>{t("salary.responsibility_allowance")}</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-sky-600">
                  +${slipDisplay.responsibility}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-rose-800 font-medium flex items-center gap-1.5">
                  <MinusCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>{t("salary.absence_deduction")}</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-rose-600">
                  -${slipDisplay.absence}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-amber-800 font-medium flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t("salary.advance_deduction")}</span>
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-amber-600">
                  -${slipDisplay.advance}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-rose-800 font-medium">
                  {getTranslation("ui.inline.other_deductions", isRtl ? "ar" : "en")}
                </td>
                <td className="py-2.5 px-3 text-left font-mono font-semibold text-rose-600">
                  -${slipDisplay.other}
                </td>
              </tr>
              <tr className="bg-cyan-50/60 font-bold border-t-2 border-cyan-600">
                <td className="py-3.5 px-3 text-slate-900 text-sm font-extrabold">
                  {t("salary.total_paid")}
                </td>
                <td className="py-3.5 px-3 text-left font-mono text-cyan-900 text-base font-extrabold">
                  ${slipDisplay.total} {activePayslip.currency}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 flex justify-between items-center">
            <span>{t("salary.approved_by")}: {activePayslip.approvedBy}</span>
            <span>{t("salary.issue_date")}: {slipDisplay.createdDate}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-200">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {getTranslation("ui.inline.total_net_payroll.9fdd79", isRtl ? "ar" : "en")}
          </span>
          <div className="text-xl font-bold text-cyan-600 dark:text-cyan-400 font-mono mt-1 tabular-nums">
            ${formattedTotalPayroll} USD
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {getTranslation("ui.inline.paid_vouchers", isRtl ? "ar" : "en")}
          </span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 tabular-nums">
            {paidCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {getTranslation("ui.inline.pending_authorization", isRtl ? "ar" : "en")}
          </span>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono mt-1 tabular-nums">
            {pendingCount}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {getTranslation("ui.inline.monthly_advance_limit_of_base_salary", isRtl ? "ar" : "en")}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={advanceLimitInput}
                  onChange={handleAdvanceLimitInputChange}
                  className="w-28 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-sm font-mono"
                  aria-label={
                    getTranslation("ui.inline.advance_limit_percentage", isRtl ? "ar" : "en")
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
                : getTranslation("ui.inline.save_limit", isRtl ? "ar" : "en")}
            </button>
          </div>
        </div>

        {canWriteSalary && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenAdvanceModal}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>{getTranslation("ui.inline.advance_payments", isRtl ? "ar" : "en")}</span>
            </button>
            <button
              onClick={handleToggleSalaryForm}
              className="flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm shadow-cyan-500/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {showAddForm
                  ? getTranslation("ui.inline.close_form", isRtl ? "ar" : "en")
                  : getTranslation("ui.inline.generate_voucher", isRtl ? "ar" : "en")}
              </span>
            </button>
          </div>
        )}
      </div>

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
                {getTranslation("ui.inline.authorize_payroll_voucher", isRtl ? "ar" : "en")}
              </span>
            </h3>
            <button
              onClick={handleCloseSalaryForm}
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
                    getTranslation("ui.inline.search_select_employee", isRtl ? "ar" : "en")
                  }
                  searchPlaceholder={
                    getTranslation("ui.inline.type_employee_name_or_id", isRtl ? "ar" : "en")
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("salary.period")} *
                </label>
                <input
                  type="month"
                  required
                  value={formPayPeriod}
                  onChange={handleFormPayPeriodChange}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs font-semibold"
                />
              </div>

              {/* Base Salary */}
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("field.baseSalary")} *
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
                  <span>{t("salary.bonus")}</span>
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
                  <span>{t("salary.responsibility_allowance")}</span>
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
                  <span>{t("salary.absence_deduction")}</span>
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
                  {getTranslation("ui.inline.other_deductions", isRtl ? "ar" : "en")}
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
                    {getTranslation("ui.inline.advances_this_month", isRtl ? "ar" : "en")}
                  </span>
                </label>
                <div className="font-mono font-bold text-amber-700 dark:text-amber-300">
                  ${formattedMonthlyAdvanceTotal} / $
                  {formattedMonthlyAdvanceLimit}
                </div>
                <p className="mt-1 text-[10px] text-slate-500">
                  {getTranslation(
                    "ui.inline.salary_advance_limit_help",
                    isRtl ? "ar" : "en",
                  ).replace("{limit}", String(advanceLimitPercentage))}
                </p>
              </div>

              {/* Total (Calculated) */}
              <div className="col-span-1 sm:col-span-2 bg-gradient-to-r from-cyan-50/70 via-sky-50/50 to-slate-50 dark:from-cyan-950/40 dark:via-sky-950/30 dark:to-slate-950 p-4 rounded-xl border-2 border-cyan-400/50 dark:border-cyan-700/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                  <div>
                    <span className="text-slate-700 dark:text-slate-300 font-bold text-xs block">
                      {getTranslation("ui.inline.calculated_total", isRtl ? "ar" : "en")}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {getTranslation("ui.inline.calculated_from_the_approved_payroll_row_includi", isRtl ? "ar" : "en")}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-extrabold text-cyan-700 dark:text-cyan-300 font-mono tracking-tight">
                    ${formattedComputedTotal} {formCurrency}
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
                  ? getTranslation("ui.inline.loading_department_payroll_data", isRtl ? "ar" : "en")
                  : payrollRowStatus === "ready"
                    ? getTranslation(
                        "ui.inline.approved_payroll_loaded",
                        isRtl ? "ar" : "en",
                      ).replace(
                        "{notes}",
                        approvedPayrollRow?.notes
                          ? ` — ${approvedPayrollRow.notes}`
                          : "",
                      )
                    : payrollRowStatus === "error"
                      ? getTranslation("ui.inline.could_not_load_the_approved_payroll_row", isRtl ? "ar" : "en")
                      : getTranslation("ui.inline.no_approved_payroll_row_for_this_employee_and_mo", isRtl ? "ar" : "en")}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleCloseSalaryForm}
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
                  : getTranslation("ui.inline.authorize_voucher", isRtl ? "ar" : "en")}
              </button>
            </div>
            {voucherAlreadyExists && (
              <p
                role="alert"
                className="text-right text-rose-600 dark:text-rose-400"
              >
                {getTranslation("ui.inline.a_voucher_already_exists_for_this_employee_and_m", isRtl ? "ar" : "en")}
              </p>
            )}
          </form>
        </div>
      )}

      {showAdvanceModal && (
        <AdvancePaymentsModal
          employees={employees}
          onClose={handleCloseAdvanceModal}
          onAdvanceRecorded={handleAdvanceRecorded}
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
            onChange={handleSalarySearchChange}
            placeholder={
              getTranslation("ui.inline.search_by_employee_voucher_or_period", isRtl ? "ar" : "en")
            }
            className={`w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 ${isRtl ? "pl-3 pr-9" : "pl-9 pr-3"}`}
          />
        </div>
        <select
          value={salaryStatus}
          onChange={handleSalaryStatusChange}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950"
        >
          <option value="ALL">{getTranslation("ui.inline.all_statuses", isRtl ? "ar" : "en")}</option>
          <option value="Paid">{getTranslation("ui.inline.paid", isRtl ? "ar" : "en")}</option>
          <option value="Pending">{getTranslation("ui.inline.pending", isRtl ? "ar" : "en")}</option>
        </select>
      </div>

      {/* Salaries Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                <th className="py-3 px-3">{t("salary.voucher_number")}</th>
                <th className="py-3 px-3">{t("field.id")}</th>
                <th className="py-3 px-4">{t("field.fullName")}</th>
                <th className="py-3 px-3">{t("salary.period")}</th>
                <th className="py-3 px-3">{t("salary.base")}</th>
                <th className="py-3 px-3 text-emerald-600 dark:text-emerald-400">
                  {t("salary.bonus")}
                </th>
                <th className="py-3 px-3 text-sky-600 dark:text-sky-400">
                  {t("salary.responsibility_allowance")}
                </th>
                <th className="py-3 px-3 text-rose-600 dark:text-rose-400">
                  {t("salary.absence_deduction")}
                </th>
                <th className="py-3 px-3 text-amber-600 dark:text-amber-400">
                  {t("salary.advance_deduction")}
                </th>
                <th className="py-3 px-3 text-rose-600 dark:text-rose-400">
                  {t("salary.other_deductions")}
                </th>
                <th className="py-3 px-3 font-bold text-cyan-700 dark:text-cyan-400">
                  {t("salary.total")}
                </th>
                <th className="py-3 px-3">{t("field.status")}</th>
                <th className="py-3 px-3 text-right">{t("salary.voucher")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={13} className="py-8 text-center text-slate-500">
                    {t("salary.loading")}
                  </td>
                </tr>
              ) : filteredSalaries.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-8 text-center text-slate-500">
                    {t("salary.no_records")}
                  </td>
                </tr>
              ) : (
                salaryPageRows.map((sal) => (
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
                      {sal.baseDisplay}
                    </td>
                    <td className="py-3 px-3 font-mono text-emerald-600 dark:text-emerald-400">
                      {sal.bonusDisplay}
                    </td>
                    <td className="py-3 px-3 font-mono text-sky-600 dark:text-sky-400">
                      {sal.responsibilityDisplay}
                    </td>
                    <td className="py-3 px-3 font-mono text-rose-600 dark:text-rose-400">
                      {sal.absenceDisplay}
                    </td>
                    <td className="py-3 px-3 font-mono text-amber-600 dark:text-amber-400">
                      {sal.advanceDisplay}
                    </td>
                    <td className="py-3 px-3 font-mono text-rose-600 dark:text-rose-400">
                      {sal.otherDisplay}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                      {sal.totalDisplay}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          sal.isPaid
                            ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {sal.paymentStatusLabel}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        data-salary-id={sal.id}
                        onClick={handleOpenPayslip}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-xs cursor-pointer"
                      >
                        <Eye className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                        <span>{t("salary.view_voucher")}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={salaryPage}
          pageSize={salaryPageSize}
          totalItems={filteredSalaries.length}
          totalPages={salaryTotalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>
    </div>
  );
};
