import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Employee, SalaryRecord } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { createXlsxBlob } from "../utils/xlsx.js";

type ReportKind = "new" | "departed" | "payroll";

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

export const ReportsPage: React.FC = () => {
  const { authFetch, canViewSalary } = useAuth();
  const { t, isRtl } = useLanguage();
  const [from, setFrom] = usePersistentState("iqra_hr.reports.from", "");
  const [to, setTo] = usePersistentState("iqra_hr.reports.to", "");
  const [activeReport, setActiveReport] = useState<ReportKind | null>(null);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [payrollRows, setPayrollRows] = useState<SalaryRecord[]>([]);
  const [loadedRange, setLoadedRange] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");

  const reportTitle = (kind: ReportKind) =>
    t(
      kind === "new"
        ? "employee.report_new"
        : kind === "departed"
          ? "employee.report_departed"
          : "reports.payroll",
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

  const reportRowCount =
    activeReport === "payroll" ? payrollRows.length : rows.length;

  const reportFilename = (kind: ReportKind, extension: "xlsx" | "pdf") => {
    const labels = {
      new: ["تقرير_الموظفين_الجدد", "iqra_new_employees"],
      departed: ["تقرير_الموظفين_المغادرين", "iqra_departed_employees"],
      payroll: ["تقرير_الرواتب_والتكاليف", "iqra_payroll_costs"],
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
      setError(
        loadError instanceof Error
          ? loadError.message
          : t("employee.report_error"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getExportRows = () => {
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

  return (
    <section
      className="report-print-root space-y-5"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <header className="flex items-center gap-3">
        <FileSpreadsheet className="h-6 w-6 text-cyan-600 dark:text-cyan-400" />
        <h1 className="text-xl font-bold">{isRtl ? "التقارير" : "Reports"}</h1>
      </header>

      <div className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label
            htmlFor="report-from"
            className="mb-1 block text-xs font-semibold"
          >
            {t("employee.report_from")}
          </label>
          <input
            id="report-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label
            htmlFor="report-to"
            className="mb-1 block text-xs font-semibold"
          >
            {t("employee.report_to")}
          </label>
          <input
            id="report-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadReport("new")}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {reportTitle("new")}
        </button>
        <button
          type="button"
          onClick={() => void loadReport("departed")}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {reportTitle("departed")}
        </button>
        {canViewSalary && (
          <button
            type="button"
            onClick={() => void loadReport("payroll")}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {reportTitle("payroll")}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="no-print text-sm text-rose-600">
          {error}
        </p>
      )}
      {exportError && (
        <p role="alert" className="no-print text-sm text-rose-600">
          {exportError}
        </p>
      )}

      {activeReport && !error && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                {reportTitle(activeReport)}
              </h2>
              <p className="text-xs text-slate-500">
                {loadedRange?.from || from} – {loadedRange?.to || to} ·{" "}
                {reportRowCount}
              </p>
              {activeReport === "payroll" && (
                <p className="mt-1 max-w-3xl text-xs text-slate-500">
                  {t("reports.payroll_note")}
                </p>
              )}
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => void exportXlsx()}
                disabled={isLoading || reportRowCount === 0}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                XLSX
              </button>
              <button
                type="button"
                onClick={() => void exportPdf()}
                disabled={isLoading || reportRowCount === 0}
                className="flex items-center gap-2 rounded-lg bg-slate-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                PDF
              </button>
            </div>
          </div>
          {!isLoading && activeReport !== "payroll" && (
            <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
              {reportStats.map((stat, index) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950"
                >
                  <p className="text-xs text-slate-500">{stat.label}</p>
                  <p
                    className={`mt-1 text-xl font-bold ${
                      [
                        "text-cyan-700 dark:text-cyan-300",
                        "text-indigo-700 dark:text-indigo-300",
                        "text-rose-700 dark:text-rose-300",
                        "text-amber-700 dark:text-amber-300",
                        "text-emerald-700 dark:text-emerald-300",
                      ][index]
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {t("employee.report_loading")}
            </p>
          ) : reportRowCount === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {isRtl
                ? "لا توجد نتائج للفترة المحددة."
                : "No results for this date range."}
            </p>
          ) : activeReport === "payroll" ? (
            <div className="space-y-6">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      {[
                        "reports.period",
                        "reports.currency",
                        "reports.vouchers",
                        "reports.gross",
                        "reports.deductions",
                        "reports.net",
                        "reports.paid",
                        "reports.outstanding",
                      ].map((key) => (
                        <th key={key} className="p-2">
                          {t(key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payrollSummaries.map((summary) => (
                      <tr
                        key={`${summary.payPeriod}:${summary.currency}`}
                        className="border-b border-slate-100 dark:border-slate-800"
                      >
                        <td className="p-2">{summary.payPeriod}</td>
                        <td className="p-2">{summary.currency}</td>
                        <td className="p-2">{summary.voucherCount}</td>
                        <td className="p-2">
                          {formatAmount(summary.gross, summary.currency)}
                        </td>
                        <td className="p-2">
                          {formatAmount(summary.deductions, summary.currency)}
                        </td>
                        <td className="p-2 font-semibold">
                          {formatAmount(summary.net, summary.currency)}
                        </td>
                        <td className="p-2">
                          {formatAmount(summary.paid, summary.currency)}
                        </td>
                        <td className="p-2">
                          {formatAmount(summary.outstanding, summary.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="overflow-x-auto">
                <h3 className="mb-2 text-sm font-bold">
                  {t("reports.vouchers")}
                </h3>
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="p-2">{t("reports.period")}</th>
                      <th className="p-2">{t("field.id")}</th>
                      <th className="p-2">{t("field.fullName")}</th>
                      <th className="p-2">{t("reports.base_salary")}</th>
                      <th className="p-2">{t("reports.allowances")}</th>
                      <th className="p-2">{t("reports.deductions")}</th>
                      <th className="p-2">{t("reports.net")}</th>
                      <th className="p-2">{t("reports.currency")}</th>
                      <th className="p-2">{t("reports.payment_status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollRows.map((record) => (
                      <tr
                        key={record.id}
                        className="border-b border-slate-100 dark:border-slate-800"
                      >
                        <td className="p-2">
                          {normalizePayPeriod(record.payPeriod) ||
                            record.payPeriod}
                        </td>
                        <td className="p-2">{record.employeeId}</td>
                        <td className="p-2">{record.employeeName}</td>
                        <td className="p-2">
                          {formatAmount(record.baseSalary, record.currency)}
                        </td>
                        <td className="p-2">
                          {formatAmount(
                            record.financialBonus +
                              record.responsibilityAllowance,
                            record.currency,
                          )}
                        </td>
                        <td className="p-2">
                          {formatAmount(
                            record.absenceDeduction +
                              record.advanceDeduction +
                              (record.otherDeduction ?? 0),
                            record.currency,
                          )}
                        </td>
                        <td className="p-2 font-semibold">
                          {formatAmount(record.netSalary, record.currency)}
                        </td>
                        <td className="p-2">{record.currency}</td>
                        <td className="p-2">
                          {t(
                            `reports.status_${getPaymentStatus(record).toLowerCase()}`,
                            getPaymentStatus(record),
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="p-2">{t("field.id")}</th>
                    <th className="p-2">{t("field.fullName")}</th>
                    <th className="p-2">{t("field.jobTitle")}</th>
                    <th className="p-2">
                      {t(
                        activeReport === "new"
                          ? "employee.registered_date"
                          : "employee.departure_date",
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-100 dark:border-slate-800"
                    >
                      <td className="p-2">{row.id}</td>
                      <td className="p-2">{row.fullName}</td>
                      <td className="p-2">{row.jobTitle}</td>
                      <td className="p-2">{row.reportDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
