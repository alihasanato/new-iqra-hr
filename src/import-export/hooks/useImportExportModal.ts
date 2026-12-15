import { useState } from "react";
import type React from "react";
import { useAuth } from "../../context/AuthContext.js";

const SAMPLE_CSV = `"Full name","Personal Email Address","Organization Email Address","Phone number","Gender","Birth place","Birth date","Current residence","Marital Status","Weekly Working Days","Weekly Working Hours","Working Hours","ID Number","Working Start Date","Section","Office/Project","Working Place (City-District)","Office Location","Job Title","Permanent or volunteer","Academic Degree","Certificate Issuer","College/Institute - Department","Skills (comma separated)","Job duties","English level (scale 1-5)","Base Salary"
"Sultan Al-Otaibi","sultan.otaibi@gmail.com","s.otaibi@iqra.org","+966 50 998 7766","Male","Riyadh","1987-03-12","Riyadh, Al Malqa","Married","5","40","08:00 - 16:00","1087459123","2020-05-01","Operations & Logistics","Central Fleet","Riyadh - Al Malqa","Logistics Hub 1","Logistics Manager","Permanent","Master in Supply Chain","King Saud Univ","College of Business","Fleet Management, ERP Systems, Auditing","Fleet coordination and logistics planning","4","$5,200"`;

export function useImportExportModal(onImportComplete: () => void) {
  const { authFetch } = useAuth();
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [isImporting, setIsImporting] = useState(false);
  const [copiedSample, setCopiedSample] = useState(false);
  const [result, setResult] = useState<{
    count?: number;
    errors?: string[];
  } | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const text = loadEvent.target?.result as string;
      if (text) {
        setCsvText(text);
      }
    };
    reader.readAsText(file);
  };

  const handleCsvTextChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setCsvText(event.currentTarget.value);
  };

  const handleCopySample = () => {
    void navigator.clipboard.writeText(SAMPLE_CSV);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  const handleExecuteImport = async () => {
    if (!csvText.trim()) return;
    setIsImporting(true);
    setResult(null);

    try {
      const response = await authFetch("/api/import-export/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });

      const data = await response.json();
      if (response.ok) {
        setResult({ count: data.importedCount, errors: data.errors });
        if (data.importedCount > 0) {
          onImportComplete();
        }
      } else {
        setResult({ errors: [data.error || "Failed to import CSV."] });
      }
    } catch (error: unknown) {
      setResult({
        errors: [error instanceof Error ? error.message : "Network error"],
      });
    } finally {
      setIsImporting(false);
    }
  };

  return {
    csvText,
    setCsvText,
    isImporting,
    copiedSample,
    result,
    lineCount: csvText.split(/\r?\n/).filter((line) => line.trim()).length,
    handleFileUpload,
    handleCsvTextChange,
    handleCopySample,
    handleExecuteImport,
  };
}
