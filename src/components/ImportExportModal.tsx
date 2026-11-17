import React, { useState } from "react";
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.js";

interface ImportExportModalProps {
  onClose: () => void;
  onImportComplete: () => void;
}

const SAMPLE_CSV = `"Full name","Personal Email Address","Organization Email Address","Phone number","Gender","Birth place","Birth date","Current residence","Marital Status","Weekly Working Days","Weekly Working Hours","Working Hours","ID Number","Working Start Date","Section","Office/Project","Working Place (City-District)","Office Location","Job Title","Permanent or volunteer","Academic Degree","Certificate Issuer","College/Institute - Department","Skills (comma separated)","Job duties","English level (scale 1-5)","Base Salary"
"Sultan Al-Otaibi","sultan.otaibi@gmail.com","s.otaibi@iqra.org","+966 50 998 7766","Male","Riyadh","1987-03-12","Riyadh, Al Malqa","Married","5","40","08:00 - 16:00","1087459123","2020-05-01","Operations & Logistics","Central Fleet","Riyadh - Al Malqa","Logistics Hub 1","Logistics Manager","Permanent","Master in Supply Chain","King Saud Univ","College of Business","Fleet Management, ERP Systems, Auditing","Fleet coordination and logistics planning","4","$5,200"`;

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  onClose,
  onImportComplete,
}) => {
  const { authFetch } = useAuth();
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [isImporting, setIsImporting] = useState(false);
  const [copiedSample, setCopiedSample] = useState(false);
  const [result, setResult] = useState<{
    count?: number;
    errors?: string[];
  } | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        setCsvText(text);
      }
    };
    reader.readAsText(file);
  };

  const handleCopySample = () => {
    navigator.clipboard.writeText(SAMPLE_CSV);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  const handleExecuteImport = async () => {
    if (!csvText.trim()) return;
    setIsImporting(true);
    setResult(null);

    try {
      const res = await authFetch("/api/import-export/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });

      const data = await res.json();
      if (res.ok) {
        setResult({ count: data.importedCount, errors: data.errors });
        if (data.importedCount > 0) {
          onImportComplete();
        }
      } else {
        setResult({ errors: [data.error || "Failed to import CSV."] });
      }
    } catch (err: any) {
      setResult({ errors: [err.message || "Network error"] });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950/60 rounded-lg border border-cyan-800/60 text-cyan-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                Bulk Employee CSV Importer
                <span className="text-[10px] text-cyan-400 font-mono bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded-full">
                  27 Fields
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Use one CSV column per field. Attachments are not included in
                exported data.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-300">
          {/* Result Alert */}
          {result && (
            <div
              className={`p-3 rounded-lg border ${
                result.count && result.count > 0
                  ? "bg-emerald-950/40 border-emerald-800/80 text-emerald-300"
                  : "bg-rose-950/40 border-rose-800/80 text-rose-300"
              }`}
            >
              {result.count && result.count > 0 ? (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>
                    Successfully imported and encrypted{" "}
                    <strong>{result.count}</strong> employee records!
                  </span>
                </div>
              ) : null}

              {result.errors && result.errors.length > 0 && (
                <div className="mt-2 text-[11px] text-rose-300 space-y-1">
                  {result.errors.map((err, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>{err}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Schema & File Upload Box */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div>
              <span className="text-slate-200 font-semibold block">
                Select a .csv file from your computer
              </span>
              <span className="text-[11px] text-slate-500">
                Supports comma (,) or semicolon (;) delimited CSV files
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md cursor-pointer border border-slate-700 transition-colors">
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Upload CSV File</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                onClick={handleCopySample}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md border border-slate-700 transition-colors"
                title="Copy standard sample CSV row"
              >
                {copiedSample ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Copy Schema Row</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Text Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-slate-400 font-semibold">
                CSV Content Preview & Editor
              </label>
              <span className="text-[11px] text-slate-500">
                {csvText.split(/\r?\n/).filter((l) => l.trim()).length} lines
                detected
              </span>
            </div>
            <textarea
              rows={10}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste comma-separated CSV here..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-slate-200 font-mono text-[11px] leading-relaxed focus:outline-none focus:border-cyan-500 whitespace-pre"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-800 bg-slate-950/70">
          <span className="text-[11px] text-slate-500">
            Records are verified and encrypted at rest before persisting.
          </span>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleExecuteImport}
              disabled={isImporting || !csvText.trim()}
              className="px-5 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold rounded-lg transition-colors disabled:opacity-50"
            >
              {isImporting ? "Validating & Importing..." : "Import Records"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
