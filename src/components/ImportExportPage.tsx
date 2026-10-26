import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";

interface ImportExportPageProps {
  onBack: () => void;
  onImportComplete: () => void;
}

export const ImportExportPage: React.FC<ImportExportPageProps> = ({
  onBack,
  onImportComplete,
}) => {
  const { authFetch } = useAuth();
  const { t, isRtl } = useLanguage();

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  const [csvContent, setCsvContent] = useState("");
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    importedCount?: number;
    errors?: string[];
  } | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvContent(text);
      setResult(null);
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    if (!csvContent.trim()) return;

    setIsProcessing(true);
    setResult(null);

    try {
      const res = await authFetch("/api/import-export/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: csvContent }),
      });

      const data = await res.json();
      if (res.ok) {
        setResult({
          success: true,
          importedCount: data.importedCount,
          errors: data.errors,
        });
        onImportComplete();
      } else {
        setResult({
          success: false,
          errors: [data.error || "Failed to parse and import CSV file"],
        });
      }
    } catch (err: any) {
      setResult({
        success: false,
        errors: [err.message || "Network communication error"],
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);
    setResult(null);
    try {
      const res = await authFetch("/api/import-export/template-csv");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to download CSV template.");
      }
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "iqra_hr_employee_template.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setResult({
        success: false,
        errors: [
          err instanceof Error
            ? err.message
            : "Failed to download CSV template.",
        ],
      });
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
            title={isRtl ? "العودة للسجل" : "Back to Directory"}
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isRtl ? "العودة للسجل" : "Back to Directory"}</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/60 rounded-xl border border-cyan-200 dark:border-cyan-800/60 text-cyan-600 dark:text-cyan-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isRtl
                  ? "استيراد الكوادر من ملف CSV"
                  : "Bulk CSV Employee Data Import"}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isRtl
                  ? "استيراد جماعي لكافة سجلات الموظفين."
                  : "Batch import employee records."}
              </p>
            </div>
          </div>
        </div>

        {/* Download CSV Template Button */}
        <button
          onClick={handleDownloadTemplate}
          disabled={isDownloadingTemplate}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-cyan-700 dark:text-cyan-300 font-semibold rounded-xl text-xs border border-slate-200 dark:border-slate-700 transition-colors shadow-xs disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>
            {isDownloadingTemplate
              ? isRtl
                ? "جاري التحميل..."
                : "Downloading..."
              : isRtl
                ? "تحميل قالب CSV المعتمد"
                : "Download CSV Template"}
          </span>
        </button>
      </div>

      {/* Main Import Interface */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6 text-xs text-slate-700 dark:text-slate-300 transition-colors">
        {/* Results Banner */}
        {result && (
          <div
            className={`p-4 rounded-xl border ${
              result.success
                ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
            }`}
          >
            <div className="flex items-center gap-2 font-bold mb-1">
              {result.success ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-500" />
              )}
              <span>
                {result.success
                  ? isRtl
                    ? `تم استيراد وتشفير ${result.importedCount} سجلاً بنجاح!`
                    : `Successfully imported and encrypted ${result.importedCount} employee records!`
                  : isRtl
                    ? "فشل استيراد الملف. راجع الأخطاء الموضحة أدناه:"
                    : "Import failed. See detailed errors below:"}
              </span>
            </div>
            {result.errors && result.errors.length > 0 && (
              <ul className="list-disc list-inside mt-2 space-y-1 text-xs font-mono">
                {result.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Upload Zone */}
        <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-cyan-500 rounded-2xl p-8 text-center transition-colors bg-slate-50 dark:bg-slate-950/50">
          <input
            type="file"
            id="csv-file-input"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <label htmlFor="csv-file-input" className="cursor-pointer block">
            <Upload className="w-10 h-10 text-cyan-600 dark:text-cyan-400 mx-auto mb-3" />
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100 block mb-1">
              {selectedFileName
                ? selectedFileName
                : isRtl
                  ? "انقر هنا لاختيار ملف CSV أو قم بسحبه وإفلاته"
                  : "Click to select CSV file or drag and drop"}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">
              {isRtl ? "يدعم ملفات CSV بترميز UTF-8." : "Supports UTF-8 CSV."}
            </span>
          </label>
        </div>

        {/* Text Area for Direct CSV Paste */}
        <div>
          <label className="block text-slate-800 dark:text-slate-200 font-bold mb-1.5">
            {isRtl
              ? "أو الصق محتوى CSV مباشرة هنا:"
              : "Or paste raw CSV text directly:"}
          </label>
          <textarea
            rows={8}
            value={csvContent}
            onChange={(e) => setCsvContent(e.target.value)}
            placeholder="ID,Full_Name,Personal_Email,Org_Email,Job_Title,Job_Duties..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 leading-relaxed shadow-xs"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>
              {isRtl
                ? "تشفير فوري لكافة الرواتب والأرقام الوطنية."
                : "Instant encryption applied to all incoming salary & ID records."}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl transition-colors text-xs"
            >
              {t("action.cancel")}
            </button>
            <button
              type="button"
              onClick={handleExecuteImport}
              disabled={isProcessing || !csvContent.trim()}
              className="flex items-center gap-2 px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-colors shadow-md shadow-cyan-500/20 disabled:opacity-50 text-xs"
            >
              {isProcessing ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>
                {isProcessing
                  ? isRtl
                    ? "جاري التحقق والاستيراد..."
                    : "Processing..."
                  : isRtl
                    ? "بدء استيراد البيانات"
                    : "Import Records"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
