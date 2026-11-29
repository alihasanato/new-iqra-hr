import React, { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Employee } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { createXlsxBlob } from "../utils/xlsx.js";

type ReportKind = "new" | "departed";

interface ReportRow {
  id: string;
  fullName: string;
  jobTitle: string;
  section: string;
  gender: Employee["gender"];
  reportDate: string;
}

export const ReportsPage: React.FC = () => {
  const { authFetch } = useAuth();
  const { t, isRtl } = useLanguage();
  const [from, setFrom] = usePersistentState("iqra_hr.reports.from", "");
  const [to, setTo] = usePersistentState("iqra_hr.reports.to", "");
  const [activeReport, setActiveReport] = useState<ReportKind | null>(null);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loadedRange, setLoadedRange] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");

  const reportTitle = (kind: ReportKind) =>
    t(kind === "new" ? "employee.report_new" : "employee.report_departed");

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

  const reportFilename = (kind: ReportKind, extension: "xlsx" | "pdf") => {
    const label = isRtl
      ? kind === "new"
        ? "تقرير_الموظفين_الجدد"
        : "تقرير_الموظفين_المغادرين"
      : `iqra_${kind}_employees`;
    return `${label}_${loadedRange?.from}_${loadedRange?.to}.${extension}`;
  };

  const loadReport = async (kind: ReportKind) => {
    setError("");
    setExportError("");
    setActiveReport(kind);
    setRows([]);
    setLoadedRange(null);
    if (!from || !to || from > to) {
      setError(t("employee.report_date_required"));
      return;
    }

    setIsLoading(true);
    try {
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
      setLoadedRange({ from, to });
    } catch (loadError) {
      setRows([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : t("employee.report_error"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getExportRows = () => [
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
    ...rows.map((row) => [row.id, row.fullName, row.jobTitle, row.reportDate]),
  ];

  const exportXlsx = () => {
    if (!activeReport || !loadedRange || rows.length === 0) return;
    setExportError("");
    const sheetName = isRtl
      ? activeReport === "new"
        ? "موظفون جدد"
        : "موظفون مغادرون"
      : activeReport === "new"
        ? "New employees"
        : "Departed employees";
    try {
      const blob = createXlsxBlob(sheetName, getExportRows());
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
    if (!activeReport || !loadedRange || rows.length === 0) return;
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
        <h1 className="text-xl font-bold">
          {isRtl ? "التقارير" : "Reports"}
        </h1>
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
              <h2 className="text-base font-bold">{reportTitle(activeReport)}</h2>
              <p className="text-xs text-slate-500">
                {loadedRange?.from || from} – {loadedRange?.to || to} ·{" "}
                {rows.length}
              </p>
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => void exportXlsx()}
                disabled={isLoading || rows.length === 0}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                XLSX
              </button>
              <button
                type="button"
                onClick={() => void exportPdf()}
                disabled={isLoading || rows.length === 0}
                className="flex items-center gap-2 rounded-lg bg-slate-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                PDF
              </button>
            </div>
          </div>
          {!isLoading && (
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
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {isRtl ? "لا توجد نتائج للفترة المحددة." : "No results for this date range."}
            </p>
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
