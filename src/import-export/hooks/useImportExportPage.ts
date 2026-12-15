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
      const response = await authFetch("/api/import-export/template-csv");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to download CSV template.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "iqra_hr_employee_template.csv";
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
            : "Failed to download CSV template.",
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
