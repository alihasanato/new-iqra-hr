import { getTranslation } from "../../context/LanguageContext.js";
import { useEffect, useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { AdvanceRecord, Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import type { AdvancePaymentsModalProps } from "../components/AdvancePaymentsModal.js";

export const useAdvancePaymentsModal = (props: AdvancePaymentsModalProps) => {
  const { employees, onClose, onAdvanceRecorded } = props;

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
        getTranslation("ui.inline.select_an_employee_and_enter_an_amount_greater_t", isRtl ? "ar" : "en"),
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
  const formattedMonthlyTotal = monthlyTotal.toLocaleString();
  const formattedMonthlyLimit = monthlyLimit.toLocaleString();
  const advanceRows = advances.map((advance) => ({
    ...advance,
    createdDateLabel: new Date(advance.createdAt).toLocaleDateString(),
    formattedAmount: advance.amount.toLocaleString(),
  }));

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };
  const handleClose = () => onClose();
  const handleEmployeeChange = (value: string) => setEmployeeId(value);
  const handlePayPeriodChange = (event: ChangeEvent<HTMLInputElement>) =>
    setPayPeriod(event.currentTarget.value);
  const handleAmountChange = (event: ChangeEvent<HTMLInputElement>) =>
    setAmount(event.currentTarget.value);
  const handleNotesChange = (event: ChangeEvent<HTMLInputElement>) =>
    setNotes(event.currentTarget.value);

  return {
    recordAdvance,
    selectedEmployee,
    employeeId,
    payPeriod,
    amount,
    notes,
    formattedMonthlyTotal,
    formattedMonthlyLimit,
    limitPercentage,
    advanceRows,
    error,
    isLoading,
    isSaving,
    handleBackdropMouseDown,
    handleClose,
    handleEmployeeChange,
    handlePayPeriodChange,
    handleAmountChange,
    handleNotesChange,
    isRtl,
    employeeOptions,
    searchEmployeeOptions,
  };
};
