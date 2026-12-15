import React, { useEffect, useState } from "react";
import type { Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";

export type ChecklistField =
  | "idReturned"
  | "stampReturned"
  | "devicesReturned"
  | "docsReturned"
  | "snsReturned"
  | "wpTgGroupsLeft"
  | "privacyConsent"
  | "numbersEmailsReturned"
  | "cashInvoicesReturned"
  | "paidOrgDebt"
  | "employeeRightsReceived";

export const checklistFields: { field: ChecklistField; label: string }[] = [
  { field: "idReturned", label: "clearance.question_id" },
  { field: "stampReturned", label: "clearance.question_stamp" },
  { field: "devicesReturned", label: "clearance.question_devices" },
  { field: "docsReturned", label: "clearance.question_docs" },
  { field: "snsReturned", label: "clearance.question_sns" },
  { field: "wpTgGroupsLeft", label: "clearance.question_groups" },
  { field: "privacyConsent", label: "clearance.question_privacy" },
  {
    field: "numbersEmailsReturned",
    label: "clearance.question_contact_details",
  },
  { field: "cashInvoicesReturned", label: "clearance.question_cash_invoices" },
  { field: "paidOrgDebt", label: "clearance.question_debt" },
  { field: "employeeRightsReceived", label: "clearance.question_rights" },
];

interface ClearanceOptions {
  employees: Pick<Employee, "id" | "fullName" | "workingStartDate">[];
  signatories: { employeeId: string; fullName: string }[];
}

interface UseClearanceFormProps {
  initialEmployee: Employee;
  onCreated: (formId: string) => void;
}

export function useClearanceForm({
  initialEmployee,
  onCreated,
}: UseClearanceFormProps) {
  const { authFetch } = useAuth();
  const { t } = useLanguage();
  const [options, setOptions] = useState<ClearanceOptions>({
    employees: [],
    signatories: [],
  });
  const [employeeId, setEmployeeId] = useState(initialEmployee.id);
  const [workStartDate, setWorkStartDate] = useState(
    initialEmployee.workingStartDate || "",
  );
  const [workEndDate, setWorkEndDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [droppingReason, setDroppingReason] = useState("");
  const [answers, setAnswers] = useState<
    Partial<Record<ChecklistField, boolean>>
  >({});
  const [representativeEmployeeId, setRepresentativeEmployeeId] = useState("");
  const [administrativeAffairsEmployeeId, setAdministrativeAffairsEmployeeId] =
    useState("");
  const [accountantEmployeeId, setAccountantEmployeeId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void authFetch("/api/clearances/options")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || t("clearance.load_error"));
        if (
          !Array.isArray(data.employees) ||
          !Array.isArray(data.signatories)
        ) {
          throw new Error(t("clearance.load_error"));
        }
        if (active) {
          setOptions(data);
          const currentEmployee = data.employees.find(
            (item: ClearanceOptions["employees"][number]) =>
              item.id === initialEmployee.id,
          );
          if (currentEmployee)
            setWorkStartDate(currentEmployee.workingStartDate);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : t("clearance.load_error"),
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, initialEmployee.id, t]);

  const selectedEmployee = options.employees.find(
    (item) => item.id === employeeId,
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (checklistFields.some(({ field }) => answers[field] === undefined)) {
      setError(t("clearance.answer_required"));
      return;
    }
    if (
      !representativeEmployeeId ||
      !administrativeAffairsEmployeeId ||
      !accountantEmployeeId
    ) {
      setError(t("clearance.approvers_required"));
      return;
    }

    setIsSaving(true);
    try {
      const response = await authFetch("/api/clearances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          workStartDate,
          workEndDate,
          droppingReason,
          ...answers,
          representativeEmployeeId,
          administrativeAffairsEmployeeId,
          accountantEmployeeId,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || t("clearance.create_error"));
      if (!data.form || typeof data.form.id !== "string") {
        throw new Error(t("clearance.create_error"));
      }
      onCreated(data.form.id);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : t("clearance.create_error"),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEmployeeChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const nextEmployeeId = event.target.value;
    setEmployeeId(nextEmployeeId);
    setWorkStartDate(
      options.employees.find((item) => item.id === nextEmployeeId)
        ?.workingStartDate ?? "",
    );
  };

  const handleDateChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { field } = event.currentTarget.dataset;
    if (field === "workStartDate") setWorkStartDate(event.currentTarget.value);
    if (field === "workEndDate") setWorkEndDate(event.currentTarget.value);
    if (field === "droppingReason")
      setDroppingReason(event.currentTarget.value);
  };

  const handleAnswerChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const field = event.currentTarget.dataset.field as
      | ChecklistField
      | undefined;
    if (!field) return;
    const value = event.currentTarget.value;
    setAnswers((current) => ({
      ...current,
      [field]: value === "yes",
    }));
  };

  const handleSignatoryChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const { field } = event.currentTarget.dataset;
    if (field === "representative") {
      setRepresentativeEmployeeId(event.currentTarget.value);
    } else if (field === "administrativeAffairs") {
      setAdministrativeAffairsEmployeeId(event.currentTarget.value);
    } else if (field === "accountant") {
      setAccountantEmployeeId(event.currentTarget.value);
    }
  };

  return {
    options,
    employeeId,
    setEmployeeId,
    workStartDate,
    setWorkStartDate,
    workEndDate,
    setWorkEndDate,
    droppingReason,
    setDroppingReason,
    answers,
    setAnswers,
    representativeEmployeeId,
    setRepresentativeEmployeeId,
    administrativeAffairsEmployeeId,
    setAdministrativeAffairsEmployeeId,
    accountantEmployeeId,
    setAccountantEmployeeId,
    isLoading,
    isSaving,
    error,
    selectedEmployee,
    submit,
    handleEmployeeChange,
    handleDateChange,
    handleAnswerChange,
    handleSignatoryChange,
  };
}
