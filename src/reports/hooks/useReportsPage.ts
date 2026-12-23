import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { Employee, SalaryRecord } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";
import { createXlsxBlob } from "../../utils/xlsx.js";

type ReportKind = "new" | "departed" | "payroll" | "general";
type GeneralScope = "all" | "employee" | "department" | "city";

interface ReportRow {
  id: string;
  fullName: string;
  jobTitle: string;
  section: string;
  gender: Employee["gender"];
  reportDate: string;
}

interface PayrollSummary {
  payPeriod: string;
  currency: string;
  voucherCount: number;
  gross: number;
  deductions: number;
  net: number;
  paid: number;
  outstanding: number;
}

interface GeneralReportRow {
  employeeId: string;
  employeeName: string;
  department: string;
  city: string;
  jobTitle: string;
  status: string;
  scheduledDays: number;
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  lateDays: number;
  remoteDays: number;
  expectedHours: number;
  totalHours: number;
  overtimeHours: number;
}

function normalizePayPeriod(value: string): string | null {
  const numericMonth = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (numericMonth) {
    const month = Number(numericMonth[2]);
    return month >= 1 && month <= 12 ? value.trim() : null;
  }

  const namedMonth = /^([a-z]+)\s+(\d{4})$/i.exec(value.trim());
  if (!namedMonth) return null;
  const month = [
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
  ].indexOf(namedMonth[1].toLowerCase());
  return month < 0
    ? null
    : `${namedMonth[2]}-${String(month + 1).padStart(2, "0")}`;
}

function formatAmount(amount: number, currency: string): string {
  return `${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

function getPaymentStatus(record: SalaryRecord): SalaryRecord["paymentStatus"] {
  return record.paymentStatus || "Paid";
}

export const useReportsPage = () => {
  const { authFetch, canViewSalary } = useAuth();
  const { t, isRtl } = useLanguage();
  const [from, setFrom] = usePersistentState("iqra_hr.reports.from", "");
  const [to, setTo] = usePersistentState("iqra_hr.reports.to", "");
  const [activeReport, setActiveReport] = useState<ReportKind | null>(null);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [payrollRows, setPayrollRows] = useState<SalaryRecord[]>([]);
  const [generalRows, setGeneralRows] = useState<GeneralReportRow[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [generalScope, setGeneralScope] =
    useState<GeneralScope>("all");
  const [generalSelections, setGeneralSelections] = useState<string[]>([]);
  const [loadedRange, setLoadedRange] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    authFetch("/api/employees?limit=100")
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data.employees)) setEmployees(data.employees);
      })
      .catch((loadError) =>
        console.error("Could not load report filters:", loadError),
      );
  }, [authFetch]);

  const reportTitle = (kind: ReportKind) =>
    t(
      kind === "new"
        ? "employee.report_new"
        : kind === "departed"
          ? "employee.report_departed"
          : kind === "payroll"
            ? "reports.payroll"
            : "reports.general",
    );

  const reportStats = [
    { label: t("employee.stat_employees"), value: rows.length },
    {
      label: t("employee.males"),
      value: rows.filter((row) => row.gender === "Male").length,
    },
    {
      label: t("employee.females"),
      value: rows.filter((row) => row.gender === "Female").length,
    },
    {
      label: t("employee.other_gender", "Other"),
      value: rows.filter((row) => row.gender === "Other").length,
    },
    {
      label: t("field.section"),
      value: new Set(rows.map((row) => row.section).filter(Boolean)).size,
    },
  ];

  const payrollSummaries = useMemo(() => {
    const grouped = new Map<string, PayrollSummary>();
    for (const record of payrollRows) {
      const payPeriod = normalizePayPeriod(record.payPeriod);
      if (!payPeriod) continue;

      const key = `${payPeriod}:${record.currency}`;
      const summary = grouped.get(key) ?? {
        payPeriod,
        currency: record.currency,
        voucherCount: 0,
        gross: 0,
        deductions: 0,
        net: 0,
        paid: 0,
        outstanding: 0,
      };
      const gross =
        record.baseSalary +
        record.financialBonus +
        record.responsibilityAllowance;
      const deductions =
        record.absenceDeduction +
        record.advanceDeduction +
        (record.otherDeduction ?? 0);
      const net = record.netSalary;

      summary.voucherCount += 1;
      summary.gross += gross;
      summary.deductions += deductions;
      summary.net += net;
      if (getPaymentStatus(record) === "Paid") {
        summary.paid += net;
      } else {
        summary.outstanding += net;
      }
      grouped.set(key, summary);
    }

    return Array.from(grouped.values()).sort(
      (a, b) =>
        b.payPeriod.localeCompare(a.payPeriod) ||
        a.currency.localeCompare(b.currency),
    );
  }, [payrollRows]);

  const payrollSummaryDisplayRows = payrollSummaries.map((summary) => ({
    ...summary,
    formattedGross: formatAmount(summary.gross, summary.currency),
    formattedDeductions: formatAmount(summary.deductions, summary.currency),
    formattedNet: formatAmount(summary.net, summary.currency),
    formattedPaid: formatAmount(summary.paid, summary.currency),
    formattedOutstanding: formatAmount(summary.outstanding, summary.currency),
  }));
  const payrollDisplayRows = payrollRows.map((record) => {
    const paymentStatus = getPaymentStatus(record);
    return {
      ...record,
      displayPayPeriod:
        normalizePayPeriod(record.payPeriod) || record.payPeriod,
      formattedBaseSalary: formatAmount(record.baseSalary, record.currency),
      formattedAllowances: formatAmount(
        record.financialBonus + record.responsibilityAllowance,
        record.currency,
      ),
      formattedDeductions: formatAmount(
        record.absenceDeduction +
          record.advanceDeduction +
          (record.otherDeduction ?? 0),
        record.currency,
      ),
      formattedNetSalary: formatAmount(record.netSalary, record.currency),
      paymentStatusLabel: t(
        `reports.status_${paymentStatus.toLowerCase()}`,
        paymentStatus,
      ),
    };
  });

  const reportRowCount =
    activeReport === "payroll"
      ? payrollRows.length
      : activeReport === "general"
        ? generalRows.length
        : rows.length;
  const canExport = !isLoading && reportRowCount > 0;

  const reportFilename = (kind: ReportKind, extension: "xlsx" | "pdf") => {
    const labels = {
      new: ["تقرير_الموظفين_الجدد", "iqra_new_employees"],
      departed: ["تقرير_الموظفين_المغادرين", "iqra_departed_employees"],
      payroll: ["تقرير_الرواتب_والتكاليف", "iqra_payroll_costs"],
      general: ["تقرير_العمالة_والحضور", "iqra_general_attendance"],
    };
    const label = labels[kind][isRtl ? 0 : 1];
    return `${label}_${loadedRange?.from}_${loadedRange?.to}.${extension}`;
  };

  const loadReport = async (kind: ReportKind) => {
    setError("");
    setExportError("");
    setActiveReport(kind);
    setRows([]);
    setPayrollRows([]);
    setGeneralRows([]);
    setLoadedRange(null);
    if (!from || !to || from > to) {
      setError(t("employee.report_date_required"));
      return;
    }
    if (kind === "payroll" && !canViewSalary) {
      setError(t("employee.salary_restricted"));
      return;
    }

    setIsLoading(true);
    try {
      if (kind === "payroll") {
        const params = new URLSearchParams({
          fromPeriod: from.slice(0, 7),
          toPeriod: to.slice(0, 7),
        });
        const response = await authFetch(`/api/salaries?${params}`);
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || t("employee.report_error"));
        if (!Array.isArray(data.salaries))
          throw new Error(t("employee.report_error"));

        setPayrollRows(data.salaries);
      } else if (kind === "general") {
        const params = new URLSearchParams({ from, to });
        if (generalScope === "employee" && generalSelections.length) {
          params.set("employeeIds", generalSelections.join(","));
        } else if (
          generalScope === "department" &&
          generalSelections.length
        ) {
          params.set("departments", generalSelections.join(","));
        } else if (generalScope === "city" && generalSelections.length) {
          params.set("cities", generalSelections.join(","));
        }
        const response = await authFetch(
          `/api/employees/reports/general?${params}`,
        );
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || t("employee.report_error"));
        if (!Array.isArray(data.rows))
          throw new Error(t("employee.report_error"));
        setGeneralRows(data.rows);
      } else {
        const response = await authFetch(
          `/api/employees/reports?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        );
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || t("employee.report_error"));

        const employees: Employee[] =
          kind === "new" ? data.newEmployees : data.departedEmployees;
        setRows(
          employees.map((employee) => ({
            id: employee.id,
            fullName: employee.fullName,
            jobTitle: employee.jobTitle,
            section: employee.section || "",
            gender: employee.gender,
            reportDate:
              kind === "new"
                ? (employee.createdAt || employee.workingStartDate).slice(0, 10)
                : employee.departureDate || "",
          })),
        );
      }
      setLoadedRange({ from, to });
    } catch (loadError) {
      setRows([]);
      setPayrollRows([]);
      setGeneralRows([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : t("employee.report_error"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  useAppDataRefresh(() => {
    authFetch("/api/employees?limit=100")
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data.employees)) setEmployees(data.employees);
      })
      .catch((loadError) =>
        console.error("Could not refresh report filters:", loadError),
      );
    if (activeReport) void loadReport(activeReport);
  });

  const getExportRows = () => {
    if (activeReport === "general") {
      return [
        [reportTitle("general")],
        [loadedRange?.from || from, loadedRange?.to || to],
        [],
        [
          t("field.id"),
          t("field.fullName"),
          t("field.department", "Department"),
          t("field.city", "City"),
          t("field.jobTitle"),
          t("reports.scheduled_days"),
          t("reports.present_days"),
          t("reports.absent_days"),
          t("reports.leave_days"),
          t("reports.late_days"),
          t("reports.remote_days"),
          t("reports.expected_hours"),
          t("reports.worked_hours"),
          t("reports.overtime_hours"),
        ],
        ...generalRows.map((row) => [
          row.employeeId,
          row.employeeName,
          row.department,
          row.city,
          row.jobTitle,
          String(row.scheduledDays),
          String(row.presentDays),
          String(row.absentDays),
          String(row.leaveDays),
          String(row.lateDays),
          String(row.remoteDays),
          row.expectedHours.toFixed(1),
          row.totalHours.toFixed(1),
          row.overtimeHours.toFixed(1),
        ]),
      ];
    }

    if (activeReport === "payroll") {
      return [
        [reportTitle("payroll")],
        [loadedRange?.from || from, loadedRange?.to || to],
        [],
        [
          t("reports.period"),
          t("reports.currency"),
          t("reports.vouchers"),
          t("reports.gross"),
          t("reports.deductions"),
          t("reports.net"),
          t("reports.paid"),
          t("reports.outstanding"),
        ],
        ...payrollSummaries.map((summary) => [
          summary.payPeriod,
          summary.currency,
          String(summary.voucherCount),
          summary.gross.toFixed(2),
          summary.deductions.toFixed(2),
          summary.net.toFixed(2),
          summary.paid.toFixed(2),
          summary.outstanding.toFixed(2),
        ]),
        [],
        [t("reports.vouchers")],
        [
          t("reports.period"),
          t("field.id"),
          t("field.fullName"),
          t("reports.base_salary"),
          t("reports.allowances"),
          t("reports.deductions"),
          t("reports.net"),
          t("reports.currency"),
          t("reports.payment_status"),
        ],
        ...payrollRows.map((record) => [
          normalizePayPeriod(record.payPeriod) || record.payPeriod,
          record.employeeId,
          record.employeeName,
          record.baseSalary.toFixed(2),
          (record.financialBonus + record.responsibilityAllowance).toFixed(2),
          (
            record.absenceDeduction +
            record.advanceDeduction +
            (record.otherDeduction ?? 0)
          ).toFixed(2),
          record.netSalary.toFixed(2),
          record.currency,
          getPaymentStatus(record),
        ]),
      ];
    }

    return [
      [activeReport ? reportTitle(activeReport) : ""],
      [loadedRange?.from || from, loadedRange?.to || to],
      ...reportStats.map((stat) => [stat.label, String(stat.value)]),
      [],
      [
        t("field.id"),
        t("field.fullName"),
        t("field.jobTitle"),
        t(
          activeReport === "new"
            ? "employee.registered_date"
            : "employee.departure_date",
        ),
      ],
      ...rows.map((row) => [
        row.id,
        row.fullName,
        row.jobTitle,
        row.reportDate,
      ]),
    ];
  };

  const exportXlsx = () => {
    if (!activeReport || !loadedRange || reportRowCount === 0) return;
    setExportError("");
    const sheetNames = {
      new: ["موظفون جدد", "New employees"],
      departed: ["موظفون مغادرون", "Departed employees"],
      payroll: ["تكاليف الرواتب", "Payroll costs"],
      general: ["الحضور والعمل", "General attendance"],
    };
    try {
      const blob = createXlsxBlob(
        sheetNames[activeReport][isRtl ? 0 : 1],
        getExportRows(),
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = reportFilename(activeReport, "xlsx");
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (exportError) {
      setExportError(
        exportError instanceof Error
          ? exportError.message
          : t("employee.report_error"),
      );
    }
  };

  const exportPdf = async () => {
    if (!activeReport || !loadedRange || reportRowCount === 0) return;
    setExportError("");
    const filename = reportFilename(activeReport, "pdf");
    document.body.classList.add("report-print-mode");
    try {
      const electronAPI = (
        window as Window & {
          electronAPI?: {
            printToPDF?: (options: {
              filename: string;
            }) => Promise<{ canceled: boolean }>;
          };
        }
      ).electronAPI;
      if (electronAPI?.printToPDF) {
        await electronAPI.printToPDF({ filename });
      } else {
        window.print();
      }
    } catch (exportError) {
      setExportError(
        exportError instanceof Error
          ? exportError.message
          : t("employee.report_error"),
      );
    } finally {
      window.setTimeout(
        () => document.body.classList.remove("report-print-mode"),
        500,
      );
    }
  };

  const handleFromDateChange = (event: ChangeEvent<HTMLInputElement>) =>
    setFrom(event.currentTarget.value);
  const handleToDateChange = (event: ChangeEvent<HTMLInputElement>) =>
    setTo(event.currentTarget.value);
  const handleLoadReportClick = (event: MouseEvent<HTMLButtonElement>) => {
    const kind = event.currentTarget.dataset.reportKind;
    if (
      kind === "new" ||
      kind === "departed" ||
      kind === "payroll" ||
      kind === "general"
    ) {
      void loadReport(kind);
    }
  };
  const handleExportClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.currentTarget.dataset.exportKind === "xlsx") {
      exportXlsx();
    } else if (event.currentTarget.dataset.exportKind === "pdf") {
      void exportPdf();
    }
  };

  const handleGeneralScopeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const scope = event.currentTarget.value;
    if (
      scope === "all" ||
      scope === "employee" ||
      scope === "department" ||
      scope === "city"
    ) {
      setGeneralScope(scope);
      setGeneralSelections([]);
    }
  };

  const handleGeneralSelectionsChange = (values: string[]) =>
    setGeneralSelections(values);

  const departmentOptions = Array.from(
    new Set(
      employees
        .map((employee) => employee.section)
        .filter((department): department is string => Boolean(department)),
    ),
  ).sort((a, b) => a.localeCompare(b));
  const cityOptions = Array.from(
    new Set(
      employees
        .map((employee) => employee.city)
        .filter((city): city is string => Boolean(city)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  return {
    reportTitle,
    reportStats,
    payrollSummaryDisplayRows,
    payrollDisplayRows,
    generalRows,
    employees,
    generalScope,
    generalSelections,
    departmentOptions,
    cityOptions,
    handleGeneralScopeChange,
    handleGeneralSelectionsChange,
    reportRowCount,
    canExport,
    handleFromDateChange,
    handleToDateChange,
    handleLoadReportClick,
    handleExportClick,
    from,
    to,
    activeReport,
    rows,
    loadedRange,
    isLoading,
    error,
    exportError,
    canViewSalary,
    t,
    isRtl,
  };
};
