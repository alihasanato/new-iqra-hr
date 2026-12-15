import React from "react";
import { Download, FileCheck2, RefreshCw } from "lucide-react";
import type {
  ClearanceApprovalRole,
  ClearanceForm,
  User,
} from "../../types/index.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { isComplete, useClearances } from "../hooks/useClearances.js";

interface ClearancesPageProps {
  user: User | null;
  focusId?: string;
}

const approvalRoles: {
  role: ClearanceApprovalRole;
  label: string;
  userField:
    | "issuerId"
    | "representativeUserId"
    | "administrativeAffairsUserId"
    | "accountantUserId";
}[] = [
  {
    role: "employee",
    label: "clearance.employee_signature",
    userField: "issuerId",
  },
  {
    role: "representative",
    label: "clearance.representative",
    userField: "representativeUserId",
  },
  {
    role: "administrativeAffairs",
    label: "clearance.administrative_affairs",
    userField: "administrativeAffairsUserId",
  },
  {
    role: "accountant",
    label: "clearance.accountant",
    userField: "accountantUserId",
  },
];

export const ClearancesPage: React.FC<ClearancesPageProps> = ({
  user,
  focusId,
}) => {
  const { t, isRtl } = useLanguage();
  const {
    forms,
    isLoading,
    busyId,
    error,
    notice,
    pendingCount,
    handleRefreshClick,
    handleApproveClick,
    handleDownloadClick,
  } = useClearances(focusId);

  return (
    <section className="space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FileCheck2 className="h-6 w-6 text-cyan-600 dark:text-cyan-400" />
          <div>
            <h1 className="text-xl font-bold">{t("clearance.page_title")}</h1>
            <p className="text-xs text-slate-500">
              {t("clearance.pending_count", "Pending approvals")}:{" "}
              {pendingCount}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefreshClick}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
          />
          {t("action.refresh", "Refresh")}
        </button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          {notice}
        </p>
      )}

      {isLoading ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          {t("employee.report_loading")}
        </p>
      ) : forms.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          {t("clearance.empty")}
        </p>
      ) : (
        <div className="space-y-4">
          {forms.map((form) => {
            const complete = isComplete(form);
            return (
              <article
                id={`clearance-${form.id}`}
                key={form.id}
                className={`rounded-xl border bg-white p-4 shadow-sm transition-colors dark:bg-slate-900 ${
                  focusId === form.id
                    ? "border-cyan-500 ring-2 ring-cyan-500/20"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold">{form.employeeName}</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {form.employeeId} · {t("clearance.issuer")}:{" "}
                      {form.issuerName} · {t("clearance.issue_date")}:{" "}
                      {form.clearanceDate}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {t("clearance.status")}:{" "}
                      <span
                        className={
                          complete
                            ? "font-semibold text-emerald-600 dark:text-emerald-400"
                            : "font-semibold text-amber-600 dark:text-amber-400"
                        }
                      >
                        {t(
                          complete ? "clearance.complete" : "clearance.pending",
                        )}
                      </span>
                    </p>
                  </div>
                  {complete && (
                    <button
                      type="button"
                      data-form-id={form.id}
                      onClick={handleDownloadClick}
                      disabled={busyId === form.id}
                      className="inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                      {t("clearance.download_docx")}
                    </button>
                  )}
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  {approvalRoles.map(({ role, label, userField }) => {
                    const approval = form.approvals[role];
                    const assignedToUser = form[userField] === user?.id;
                    const canApprove =
                      role !== "employee" &&
                      assignedToUser &&
                      !approval &&
                      !complete;
                    return (
                      <div
                        key={role}
                        className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                      >
                        <p className="text-xs font-semibold">{t(label)}</p>
                        {approval ? (
                          <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                            {approval.userName}
                            {approval.onBehalfOfEmployee
                              ? ` · ${t("clearance.on_behalf")}`
                              : ""}
                            <br />
                            {approval.approvedAt.slice(0, 16).replace("T", " ")}
                          </p>
                        ) : (
                          <p className="mt-1 text-[11px] text-slate-500">
                            {role === "representative"
                              ? form.representativeName
                              : role === "administrativeAffairs"
                                ? form.administrativeAffairsName
                                : role === "accountant"
                                  ? form.accountantName
                                  : form.issuerName}
                            {" · "}
                            {t("clearance.awaiting_signature")}
                          </p>
                        )}
                        {canApprove && (
                          <button
                            type="button"
                            data-form-id={form.id}
                            data-role={role}
                            onClick={handleApproveClick}
                            disabled={busyId === form.id}
                            className="mt-3 w-full rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {busyId === form.id
                              ? t("app.saving")
                              : t("clearance.approve")}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <details className="mt-4">
                  <summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t("clearance.view_details")}
                  </summary>
                  <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                    <p>
                      {t("clearance.work_start")}: {form.workStartDate}
                    </p>
                    <p>
                      {t("clearance.work_end")}: {form.workEndDate}
                    </p>
                    <p className="sm:col-span-2">
                      {t("clearance.dropping_reason")}: {form.droppingReason}
                    </p>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
