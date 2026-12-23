import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";

export interface PayrollRow {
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

export const useDepartmentPayrollView = () => {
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

  useAppDataRefresh(load);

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

  const getPayrollRowValues = (row: PayrollRow, pageIndex: number) => {
    const index = startIndex + pageIndex;
    const net =
      row.baseSalary +
      row.financialBonus +
      row.responsibilityAllowance -
      row.absenceDeduction -
      row.advanceDeduction -
      row.otherDeduction;
    const fieldValues: Array<[keyof PayrollRow, number]> = [
      ["baseSalary", row.baseSalary],
      ["financialBonus", row.financialBonus],
      ["responsibilityAllowance", row.responsibilityAllowance],
      ["absenceDeduction", row.absenceDeduction],
      ["advanceDeduction", row.advanceDeduction],
      ["otherDeduction", row.otherDeduction],
    ];
    const numericFields = fieldValues.map(
      ([field, value], fieldIndex) =>
        [field, value, amount(value), headers[fieldIndex + 4]] as [
          keyof PayrollRow,
          number,
          string,
          string,
        ],
    );

    return {
      index,
      displayIndex: index + 1,
      net,
      formattedNet: amount(net),
      isNegativeNet: net < 0,
      numericFields,
    };
  };

  const pageRows = pageItems.map((row, pageIndex) => ({
    ...row,
    ...getPayrollRowValues(row, pageIndex),
  }));
  const formattedTotals = {
    baseSalary: amount(totals.baseSalary),
    netSalary: amount(totals.netSalary),
  };
  const notesLabel = headers[11];
  const handlePayPeriodChange = (event: ChangeEvent<HTMLInputElement>) =>
    setPayPeriod(event.currentTarget.value);
  const handleSubmissionChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setSelectedId(event.currentTarget.value);
  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) =>
    setSearchTerm(event.currentTarget.value);
  const handlePayrollFieldChange = (event: ChangeEvent<HTMLInputElement>) => {
    const rowIndex = Number(event.currentTarget.dataset.rowIndex);
    const field = event.currentTarget.dataset.field as keyof PayrollRow;
    if (Number.isInteger(rowIndex) && field) {
      updateRow(rowIndex, field, event.currentTarget.value);
    }
  };
  const handlePayrollNotesChange = (event: ChangeEvent<HTMLInputElement>) => {
    const rowIndex = Number(event.currentTarget.dataset.rowIndex);
    if (Number.isInteger(rowIndex)) {
      updateRow(rowIndex, "notes", event.currentTarget.value);
    }
  };
  const handleSaveAction = (event: MouseEvent<HTMLButtonElement>) => {
    const action = event.currentTarget.dataset.action;
    if (action === "draft" || action === "submit") void save(action);
  };
  const handleReviewAction = (event: MouseEvent<HTMLButtonElement>) => {
    const status = event.currentTarget.dataset.status;
    if (status === "Approved" || status === "Rejected") void review(status);
  };
  const handleReviewNotesChange = (event: ChangeEvent<HTMLTextAreaElement>) =>
    setReviewNotes(event.currentTarget.value);
  const handlePageChange = (page: number) => setCurrentPage(page);
  const handlePageSizeChange = (size: number) => setPageSize(size);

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

  return {
    isArabic,
    isManager,
    isFinance,
    selected,
    currentSubmission,
    editable,
    filteredRows,
    load,
    totals,
    updateRow,
    statusLabel,
    headers,
    pageRows,
    formattedTotals,
    notesLabel,
    handlePayPeriodChange,
    handleSubmissionChange,
    handleSearchChange,
    handlePayrollFieldChange,
    handlePayrollNotesChange,
    handleSaveAction,
    handleReviewAction,
    handleReviewNotesChange,
    handlePageChange,
    handlePageSizeChange,
    payPeriod,
    searchTerm,
    pageSize,
    submissions,
    employees,
    selectedId,
    rows,
    reviewNotes,
    error,
    notice,
    loading,
    saving,
    user,
    can,
    language,
    currentPage,
    totalPages,
  };
};
