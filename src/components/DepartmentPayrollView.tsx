import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  FileSpreadsheet,
  LoaderCircle,
  Send,
  Save,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { Pagination } from "./Pagination.js";
import { usePagination } from "../hooks/usePagination.js";
import { usePersistentState } from "../hooks/usePersistentState.js";

interface PayrollRow {
  employeeId: string;
  employeeName: string;
  jobTitle: string;
  officeProject: string;
  baseSalary: number;
  financialBonus: number;
  responsibilityAllowance: number;
  absenceDeduction: number;
  advanceDeduction: number;
  otherDeduction: number;
  netSalary: number;
  notes: string;
}

interface PayrollSubmission {
  id: string;
  department: string;
  payPeriod: string;
  rows: PayrollRow[];
  status: "Draft" | "Submitted" | "Approved" | "Rejected";
  createdBy: string;
  submittedBy?: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

interface DepartmentEmployee {
  id: string;
  fullName: string;
  jobTitle: string;
  officeProject: string;
  baseSalary: number;
}

const monthNow = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const amount = (value: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);

export const DepartmentPayrollView: React.FC = () => {
  const { authFetch, user, can } = useAuth();
  const { language } = useLanguage();
  const isArabic = language === "ar";
  const isManager = user?.role === "department_manager";
  const isFinance = can("salary:write");
  const [payPeriod, setPayPeriod] = usePersistentState(
    "iqra_hr.departmentPayroll.payPeriod",
    monthNow(),
  );
  const [searchTerm, setSearchTerm] = usePersistentState(
    "iqra_hr.departmentPayroll.search",
    "",
  );
  const [pageSize, setPageSize] = usePersistentState(
    "iqra_hr.departmentPayroll.pageSize",
    25,
  );
  const [submissions, setSubmissions] = useState<PayrollSubmission[]>([]);
  const [employees, setEmployees] = useState<DepartmentEmployee[]>([]);
  const [selectedId, setSelectedId] = usePersistentState(
    "iqra_hr.departmentPayroll.submission",
    "",
  );
  const [rows, setRows] = useState<PayrollRow[]>([]);
  const [reviewNotes, setReviewNotes] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const selected = submissions.find(
    (submission) => submission.id === selectedId,
  );
  const currentSubmission = isFinance ? selected : submissions[0];
  const editable =
    isManager &&
    currentSubmission?.status !== "Submitted" &&
    currentSubmission?.status !== "Approved";
  const filteredRows = rows.filter((row) => {
    const query = searchTerm.trim().toLowerCase();
    return (
      !query ||
      row.employeeName.toLowerCase().includes(query) ||
      row.employeeId.toLowerCase().includes(query) ||
      row.jobTitle.toLowerCase().includes(query) ||
      row.officeProject.toLowerCase().includes(query)
    );
  });
  const { currentPage, setCurrentPage, totalPages, pageItems, startIndex } =
    usePagination(
      filteredRows,
      pageSize,
      JSON.stringify([searchTerm, payPeriod, selectedId]),
      "iqra_hr.departmentPayroll.pagination",
      loading,
    );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await authFetch(
        `/api/department-payroll?payPeriod=${encodeURIComponent(payPeriod)}`,
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to load department payroll.");
      const nextSubmissions = data.submissions as PayrollSubmission[];
      const nextEmployees = data.employees as DepartmentEmployee[];
      setSubmissions(nextSubmissions);
      setEmployees(nextEmployees);
      const nextSelected =
        nextSubmissions.find((item) => item.id === selectedId) ??
        nextSubmissions[0];
      setSelectedId(nextSelected?.id ?? "");
      if (nextSelected) {
        setRows(nextSelected.rows);
        setReviewNotes(nextSelected.reviewNotes ?? "");
      } else {
        setRows(
          nextEmployees.map((employee) => ({
            employeeId: employee.id,
            employeeName: employee.fullName,
            jobTitle: employee.jobTitle,
            officeProject: employee.officeProject,
            baseSalary: employee.baseSalary,
            financialBonus: 0,
            responsibilityAllowance: 0,
            absenceDeduction: 0,
            advanceDeduction: 0,
            otherDeduction: 0,
            netSalary: employee.baseSalary,
            notes: "",
          })),
        );
        setReviewNotes("");
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load department payroll.",
      );
    } finally {
      setLoading(false);
    }
  }, [authFetch, payPeriod, selectedId]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (total, row) => ({
          baseSalary: total.baseSalary + row.baseSalary,
          netSalary:
            total.netSalary +
            row.baseSalary +
            row.financialBonus +
            row.responsibilityAllowance -
            row.absenceDeduction -
            row.advanceDeduction -
            row.otherDeduction,
        }),
        { baseSalary: 0, netSalary: 0 },
      ),
    [rows],
  );

  const updateRow = (index: number, field: keyof PayrollRow, value: string) => {
    setRows((current) =>
      current.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        if (field === "notes") return { ...row, notes: value };
        const numericValue = Number(value);
        return {
          ...row,
          [field]: Number.isFinite(numericValue)
            ? Math.max(0, numericValue)
            : 0,
        };
      }),
    );
  };

  const save = async (action: "draft" | "submit") => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await authFetch("/api/department-payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payPeriod,
          department: user?.department,
          rows: rows.map(
            ({
              employeeId,
              financialBonus,
              responsibilityAllowance,
              absenceDeduction,
              otherDeduction,
              notes,
            }) => ({
              employeeId,
              financialBonus,
              responsibilityAllowance,
              absenceDeduction,
              otherDeduction,
              notes,
            }),
          ),
          action,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        const missing = Array.isArray(data.missingEmployees)
          ? `: ${data.missingEmployees.join(", ")}`
          : "";
        throw new Error(
          `${data.error || "Unable to save department payroll."}${missing}`,
        );
      }
      const submission = data.submission as PayrollSubmission;
      setNotice(
        action === "submit"
          ? isArabic
            ? "تم إرسال المسير إلى الإدارة المالية للمراجعة."
            : "Payroll submitted to Finance for review."
          : isArabic
            ? "تم حفظ المسودة."
            : "Draft saved.",
      );
      setSubmissions((current) => [
        submission,
        ...current.filter((item) => item.id !== submission.id),
      ]);
      setSelectedId(submission.id);
      setRows(submission.rows);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save department payroll.",
      );
    } finally {
      setSaving(false);
    }
  };

  const review = async (status: "Approved" | "Rejected") => {
    if (!selected) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await authFetch(
        `/api/department-payroll/${selected.id}/review`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, reviewNotes }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to review payroll.");
      setNotice(
        status === "Approved"
          ? isArabic
            ? "تم اعتماد المسير."
            : "Payroll approved."
          : isArabic
            ? "تم رفض المسير وإعادته للقسم."
            : "Payroll rejected and returned to the department.",
      );
      await load();
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Unable to review payroll.",
      );
    } finally {
      setSaving(false);
    }
  };

  const statusLabel = (status: PayrollSubmission["status"]) => {
    const labels: Record<PayrollSubmission["status"], string> = isArabic
      ? {
          Draft: "مسودة",
          Submitted: "مرسل للمراجعة",
          Approved: "معتمد",
          Rejected: "مرفوض",
        }
      : {
          Draft: "Draft",
          Submitted: "Submitted",
          Approved: "Approved",
          Rejected: "Rejected",
        };
    return labels[status];
  };
  const headers = isArabic
    ? [
        "م",
        "المكتب / المشروع",
        "اسم الموظف",
        "المسمى الوظيفي",
        "الراتب الأساسي",
        "المكافأة",
        "بدل المسؤولية",
        "خصم الغياب",
        "السلفة",
        "خصومات أخرى",
        "صافي الراتب",
        "ملاحظات",
      ]
    : [
        "#",
        "Office / Project",
        "Employee name",
        "Job title",
        "Base salary",
        "Bonus",
        "Responsibility allowance",
        "Absence deduction",
        "Advance",
        "Other deductions",
        "Net salary",
        "Notes",
      ];

  return (
    <section className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400">
            <FileSpreadsheet className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              IQRA HR
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold">
            {isArabic
              ? "كشوف الرواتب الشهرية للقسم"
              : "Monthly department payroll"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isArabic
              ? "أدخل بيانات الشهر، ثم احفظ كمسودة أو أرسلها إلى الإدارة المالية للاعتماد."
              : "Prepare the monthly sheet, save a draft, or submit it to Finance for approval."}
          </p>
        </div>
        <label className="space-y-1 text-xs font-semibold">
          {isArabic ? "الشهر" : "Payroll month"}
          <input
            type="month"
            value={payPeriod}
            onChange={(event) => setPayPeriod(event.target.value)}
            className="block rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </label>
      </header>

      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300" : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"}`}
        >
          {error || notice}
        </div>
      )}

      {isFinance && submissions.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <label className="text-sm font-semibold">
            {isArabic ? "كشوفات القسم" : "Department submission"}
          </label>
          <select
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            className="min-w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {submissions.map((submission) => (
              <option key={submission.id} value={submission.id}>
                {submission.department} · {statusLabel(submission.status)}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          {isArabic ? "جارٍ تحميل البيانات..." : "Loading payroll..."}
        </div>
      ) : isManager || selected ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="font-bold">
                {isManager ? user?.department : selected?.department}
              </span>
              <span className="mx-2 text-slate-400">·</span>
              <span>{payPeriod}</span>
              {currentSubmission && (
                <span className="ms-3 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold dark:bg-slate-800">
                  {statusLabel(currentSubmission.status)}
                </span>
              )}
            </div>
            <div className="text-slate-500">
              {isArabic ? "إجمالي الرواتب الصافية" : "Total net payroll"}:{" "}
              <strong className="font-mono text-slate-900 dark:text-white">
                {amount(totals.netSalary)}
              </strong>
            </div>
          </div>
          {isFinance && selected && (
            <div className="text-sm text-slate-500">
              {isArabic ? "أعدّ بواسطة" : "Prepared by"}: {selected.createdBy}
              {selected.submittedBy
                ? ` · ${isArabic ? "أرسل بواسطة" : "Submitted by"}: ${selected.submittedBy}`
                : ""}
            </div>
          )}

          <div className="overflow-x-auto rounded-t-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder={
                  isArabic
                    ? "ابحث بالاسم أو الرمز أو المسمى..."
                    : "Search employees, IDs, job titles..."
                }
                className="w-full max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <table className="min-w-[1450px] w-full text-start text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <tr>
                  {headers.map((header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap px-3 py-3 font-bold"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pageItems.map((row, pageIndex) => {
                  const index = startIndex + pageIndex;
                  const net =
                    row.baseSalary +
                    row.financialBonus +
                    row.responsibilityAllowance -
                    row.absenceDeduction -
                    row.advanceDeduction -
                    row.otherDeduction;
                  const numericFields: Array<[keyof PayrollRow, number]> = [
                    ["baseSalary", row.baseSalary],
                    ["financialBonus", row.financialBonus],
                    ["responsibilityAllowance", row.responsibilityAllowance],
                    ["absenceDeduction", row.absenceDeduction],
                    ["advanceDeduction", row.advanceDeduction],
                    ["otherDeduction", row.otherDeduction],
                  ];
                  return (
                    <tr key={row.employeeId} className="align-middle">
                      <td className="px-3 py-3 text-slate-400">{index + 1}</td>
                      <td className="px-3 py-3">{row.officeProject || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold">
                        {row.employeeName}
                      </td>
                      <td className="px-3 py-3">{row.jobTitle || "—"}</td>
                      {numericFields.map(([field, value]) => (
                        <td key={field} className="px-2 py-2">
                          {field === "baseSalary" ||
                          field === "advanceDeduction" ||
                          !editable ? (
                            <span className="font-mono">{amount(value)}</span>
                          ) : (
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={value}
                              onChange={(event) =>
                                updateRow(index, field, event.target.value)
                              }
                              className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-right font-mono dark:border-slate-700 dark:bg-slate-950"
                              aria-label={`${headers[numericFields.findIndex(([key]) => key === field) + 4]} ${row.employeeName}`}
                            />
                          )}
                        </td>
                      ))}
                      <td
                        className={`whitespace-nowrap px-3 py-3 font-mono font-bold ${net < 0 ? "text-rose-600" : "text-emerald-700 dark:text-emerald-400"}`}
                      >
                        {amount(net)}
                      </td>
                      <td className="px-2 py-2">
                        {editable ? (
                          <input
                            value={row.notes}
                            maxLength={500}
                            onChange={(event) =>
                              updateRow(index, "notes", event.target.value)
                            }
                            className="w-40 rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950"
                            aria-label={`${headers[11]} ${row.employeeName}`}
                          />
                        ) : (
                          <span>{row.notes || "—"}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      {isArabic
                        ? "لا يوجد موظفون في هذا القسم."
                        : "No employees found for this department."}
                    </td>
                  </tr>
                )}
              </tbody>
              {rows.length > 0 && (
                <tfoot className="bg-slate-50 font-bold dark:bg-slate-800/70">
                  <tr>
                    <td colSpan={4} className="px-3 py-3">
                      {isArabic ? "الإجمالي" : "Totals"}
                    </td>
                    <td className="px-3 py-3 font-mono">
                      {amount(totals.baseSalary)}
                    </td>
                    <td colSpan={6}></td>
                    <td className="px-3 py-3 font-mono">
                      {amount(totals.netSalary)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredRows.length}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />

          {editable && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => void save("draft")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Save className="h-4 w-4" />
                {isArabic ? "حفظ كمسودة" : "Save draft"}
              </button>
              <button
                type="button"
                disabled={saving || rows.length === 0}
                onClick={() => void save("submit")}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {isArabic ? "إرسال إلى المالية" : "Submit to Finance"}
              </button>
            </div>
          )}

          {isFinance && selected?.status === "Submitted" && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <label className="block space-y-1.5 text-sm font-semibold">
                {isArabic ? "ملاحظات المراجعة" : "Review notes"}
                <textarea
                  value={reviewNotes}
                  maxLength={500}
                  onChange={(event) => setReviewNotes(event.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void review("Approved")}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {isArabic ? "اعتماد الكشف" : "Approve payroll"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void review("Rejected")}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                  {isArabic ? "إرجاع للقسم" : "Reject and return"}
                </button>
              </div>
            </div>
          )}
          {selected?.reviewNotes && selected.status !== "Submitted" && (
            <p className="text-sm text-slate-500">
              {isArabic ? "ملاحظات المالية" : "Finance notes"}:{" "}
              {selected.reviewNotes}
            </p>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500 dark:border-slate-700">
          {isFinance
            ? isArabic
              ? "لا توجد كشوفات لهذا الشهر."
              : "No department submissions for this month."
            : isArabic
              ? "هذه الصفحة متاحة لمديري الأقسام والإدارة المالية."
              : "This page is available to department managers and Finance."}
        </div>
      )}
    </section>
  );
};
