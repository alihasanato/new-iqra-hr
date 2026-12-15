import React from "react";
import { X } from "lucide-react";
import type { Employee, User } from "../../types/index.js";
import { useLanguage } from "../../context/LanguageContext.js";
import {
  checklistFields,
  useClearanceForm,
} from "../hooks/useClearanceForm.js";

interface ClearanceFormModalProps {
  employee: Employee;
  user: User | null;
  onClose: () => void;
  onCreated: (formId: string) => void;
}

export const ClearanceFormModal: React.FC<ClearanceFormModalProps> = ({
  employee: initialEmployee,
  user,
  onClose,
  onCreated,
}) => {
  const { t, isRtl } = useLanguage();
  const {
    options,
    employeeId,
    workStartDate,
    workEndDate,
    droppingReason,
    answers,
    representativeEmployeeId,
    administrativeAffairsEmployeeId,
    accountantEmployeeId,
    isLoading,
    isSaving,
    error,
    selectedEmployee,
    submit,
    handleEmployeeChange,
    handleDateChange,
    handleAnswerChange,
    handleSignatoryChange,
  } = useClearanceForm({ initialEmployee, onCreated });

  const renderSignatorySelect = (
    field: "representative" | "administrativeAffairs" | "accountant",
    labelKey: string,
    value: string,
  ) => (
    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
      {t(labelKey)}
      <select
        required
        value={value}
        data-field={field}
        onChange={handleSignatoryChange}
        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-950"
      >
        <option value="">{t("clearance.select_signatory")}</option>
        {options.signatories.map((signatory) => (
          <option key={signatory.employeeId} value={signatory.employeeId}>
            {signatory.fullName}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="clearance-create-title"
        dir={isRtl ? "rtl" : "ltr"}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 id="clearance-create-title" className="text-lg font-bold">
              {t("clearance.create_title")}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {t("clearance.create_hint")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("action.close")}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={submit} className="min-h-0 overflow-y-auto">
          <div className="space-y-5 p-5">
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {error}
              </p>
            )}

            <section className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("clearance.issuer")}
                <input
                  readOnly
                  value={user?.fullName ?? ""}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm dark:border-slate-800 dark:bg-slate-950"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("clearance.employee")}
                <select
                  required
                  value={employeeId}
                  onChange={handleEmployeeChange}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {options.employees.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.fullName} · {item.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("clearance.work_start")}
                <input
                  required
                  type="date"
                  value={workStartDate}
                  data-field="workStartDate"
                  onChange={handleDateChange}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("clearance.work_end")}
                <input
                  required
                  type="date"
                  value={workEndDate}
                  data-field="workEndDate"
                  onChange={handleDateChange}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 sm:col-span-2">
                {t("clearance.dropping_reason")}
                <textarea
                  required
                  maxLength={1000}
                  rows={3}
                  value={droppingReason}
                  data-field="droppingReason"
                  onChange={handleDateChange}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              {selectedEmployee && (
                <p className="text-[11px] text-slate-500 sm:col-span-2">
                  {t("clearance.start_date_hint")}:{" "}
                  {selectedEmployee.workingStartDate || t("clearance.not_set")}
                </p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
              <h3 className="mb-3 text-sm font-bold">
                {t("clearance.checklist")}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {checklistFields.map(({ field, label }) => (
                  <label
                    key={field}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {t(label)}
                    </span>
                    <select
                      required
                      value={
                        answers[field] === undefined
                          ? ""
                          : answers[field]
                            ? "yes"
                            : "no"
                      }
                      data-field={field}
                      onChange={handleAnswerChange}
                      className="shrink-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="">{t("clearance.choose_answer")}</option>
                      <option value="yes">{t("clearance.yes")}</option>
                      <option value="no">{t("clearance.no")}</option>
                    </select>
                  </label>
                ))}
              </div>
            </section>

            <section className="grid gap-3 sm:grid-cols-3">
              {renderSignatorySelect(
                "representative",
                "clearance.representative",
                representativeEmployeeId,
              )}
              {renderSignatorySelect(
                "administrativeAffairs",
                "clearance.administrative_affairs",
                administrativeAffairsEmployeeId,
              )}
              {renderSignatorySelect(
                "accountant",
                "clearance.accountant",
                accountantEmployeeId,
              )}
            </section>
            {!isLoading && options.signatories.length === 0 && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {t("clearance.no_signatories")}
              </p>
            )}
          </div>
          <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              {t("action.cancel")}
            </button>
            <button
              type="submit"
              disabled={
                isLoading || isSaving || options.signatories.length === 0
              }
              className="rounded-lg bg-cyan-700 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
            >
              {isSaving ? t("app.saving") : t("clearance.create_submit")}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
};
