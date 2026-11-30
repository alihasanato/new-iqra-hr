import React, { useEffect, useState } from "react";
import { Receipt, X } from "lucide-react";
import { AdvanceRecord, Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";
import { useEmployeeSearchOptions } from "../hooks/useEmployeeSearchOptions.js";

interface AdvancePaymentsModalProps {
  employees: Employee[];
  onClose: () => void;
  onAdvanceRecorded: (employeeId: string, payPeriod: string) => void;
}

export const AdvancePaymentsModal: React.FC<AdvancePaymentsModalProps> = ({
  employees,
  onClose,
  onAdvanceRecorded,
}) => {
  const { authFetch } = useAuth();
  const { isRtl } = useLanguage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
  const now = new Date();
  const [employeeId, setEmployeeId] = useState("");
  const [payPeriod, setPayPeriod] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
  );
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [monthlyLimit, setMonthlyLimit] = useState(0);
  const [limitPercentage, setLimitPercentage] = useState(30);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!employeeId || !payPeriod) {
      setMonthlyTotal(0);
      setMonthlyLimit(0);
      setAdvances([]);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ employeeId, payPeriod });
        const res = await authFetch(`/api/salaries/advances?${params}`);
        const data = await res.json();
        if (!res.ok)
          throw new Error(data.error || "Failed to load employee advances.");
        if (cancelled) return;
        setMonthlyTotal(data.total);
        setMonthlyLimit(data.limit);
        setLimitPercentage(data.advanceLimitPercentage);
        setAdvances(data.advances);
      } catch (err) {
        if (!cancelled)
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load employee advances.",
          );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [employeeId, payPeriod, authFetch]);

  const recordAdvance = async (event: React.FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!employeeId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(
        isRtl
          ? "اختر الموظف وأدخل مبلغاً أكبر من الصفر."
          : "Select an employee and enter an amount greater than zero.",
      );
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      const res = await authFetch("/api/salaries/advances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          payPeriod,
          amount: numericAmount,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record advance.");
      setMonthlyTotal(data.total);
      setMonthlyLimit(data.limit);
      setAdvances((current) => [data.advance, ...current]);
      setAmount("");
      setNotes("");
      onAdvanceRecorded(employeeId, payPeriod);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to record advance.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const selectedEmployee = employees.find(
    (employee) => employee.id === employeeId,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="advance-modal-title"
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-amber-500" />
            <h2
              id="advance-modal-title"
              className="font-bold text-slate-900 dark:text-slate-100"
            >
              {isRtl ? "سجل السلف الشهرية للموظف" : "Employee Advance Payments"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? "إغلاق" : "Close"}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SearchableSelect
              value={employeeId}
              onChange={setEmployeeId}
              options={employeeOptions}
              searchOptions={searchEmployeeOptions}
              placeholder={isRtl ? "اختر الموظف" : "Select employee"}
            />
            <input
              type="month"
              value={payPeriod}
              onChange={(event) => setPayPeriod(event.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          {selectedEmployee && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/20 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedEmployee.fullName}{" "}
                  <span className="font-mono text-slate-500">
                    {selectedEmployee.id}
                  </span>
                </div>
                <div className="font-mono font-bold text-amber-700 dark:text-amber-300">
                  ${monthlyTotal.toLocaleString()} / $
                  {monthlyLimit.toLocaleString()}
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {isRtl
                  ? `الحد ${limitPercentage}% من الراتب الأساسي لهذا الشهر. سيخصم مجموع السلف تلقائياً عند إنشاء قسيمة الراتب.`
                  : `${limitPercentage}% of base salary for this month. The total is automatically deducted when creating the salary voucher.`}
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={recordAdvance}
            className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2"
          >
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              disabled={!employeeId}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder={isRtl ? "مبلغ السلفة" : "Advance amount"}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono disabled:opacity-50"
            />
            <input
              type="text"
              maxLength={300}
              disabled={!employeeId}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={isRtl ? "ملاحظة (اختياري)" : "Note (optional)"}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isSaving || isLoading || !employeeId}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {isSaving ? "..." : isRtl ? "تسجيل السلفة" : "Record advance"}
            </button>
          </form>

          <div className="max-h-64 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 text-slate-500">
                <tr>
                  <th className="px-3 py-2">
                    {isRtl ? "التاريخ" : "Recorded"}
                  </th>
                  <th className="px-3 py-2">{isRtl ? "المبلغ" : "Amount"}</th>
                  <th className="px-3 py-2">{isRtl ? "الملاحظة" : "Note"}</th>
                  <th className="px-3 py-2">
                    {isRtl ? "بواسطة" : "Recorded by"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-5 text-center text-slate-500"
                    >
                      {isRtl ? "جاري التحميل..." : "Loading..."}
                    </td>
                  </tr>
                ) : advances.length ? (
                  advances.map((advance) => (
                    <tr key={advance.id}>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {new Date(advance.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold">
                        ${advance.amount.toLocaleString()}
                      </td>
                      <td className="px-3 py-2">{advance.notes || "—"}</td>
                      <td className="px-3 py-2">{advance.recordedBy}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-5 text-center text-slate-500"
                    >
                      {isRtl
                        ? "لا توجد سلف لهذا الموظف في الشهر."
                        : "No advances for this employee in this month."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
