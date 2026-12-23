import { useState } from "react";
import type React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";

export function useImportExportPage(onImportComplete: () => void) {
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

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const text = loadEvent.target?.result as string;
      setCsvContent(text);
      setResult(null);
    };
    reader.readAsText(file);
  };

  const handleCsvContentChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setCsvContent(event.currentTarget.value);
  };

  const handleExecuteImport = async () => {
    if (!csvContent.trim()) return;

    setIsProcessing(true);
    setResult(null);

    try {
      const response = await authFetch("/api/import-export/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: csvContent }),
      });

      const data = await response.json();
      if (response.ok) {
        const importedCount = Number(data.importedCount) || 0;
        const errors = Array.isArray(data.errors) ? data.errors : [];
        setResult({
          success: data.success === true && importedCount > 0,
          importedCount,
          errors:
            importedCount === 0 && errors.length === 0
              ? [
                  isRtl
                    ? "لم يتم استيراد أي سجلات. تحقق من تنسيق الملف والبيانات."
                    : "No records were imported. Check the file format and row data.",
                ]
              : errors,
        });
        if (importedCount > 0) onImportComplete();
      } else {
        setResult({
          success: false,
          errors: [data.error || "Failed to parse and import CSV file"],
        });
      }
    } catch (error: unknown) {
      setResult({
        success: false,
        errors: [
          error instanceof Error
            ? error.message
            : "Network communication error",
        ],
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);
    setResult(null);
    try {
      const response = await authFetch("/api/import-export/template-xlsx");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to download Excel template.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "iqra_hr_employee_template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: unknown) {
      setResult({
        success: false,
        errors: [
          error instanceof Error
            ? error.message
            : "Failed to download Excel template.",
        ],
      });
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  return {
    t,
    isRtl,
    ArrowIcon,
    csvContent,
    setCsvContent,
    selectedFileName,
    isProcessing,
    isDownloadingTemplate,
    result,
    handleFileUpload,
    handleCsvContentChange,
    handleExecuteImport,
    handleDownloadTemplate,
  };
}
