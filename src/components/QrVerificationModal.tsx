import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  QrCode,
  Search,
  RefreshCw,
  User,
  Briefcase,
  Building2,
  Calendar,
} from "lucide-react";
import { Employee } from "../types/index.js";

interface QrVerificationModalProps {
  initialEmpId?: string;
  initialToken?: string;
  employees: Employee[];
  onClose: () => void;
}

export const QrVerificationModal: React.FC<QrVerificationModalProps> = ({
  initialEmpId = "",
  initialToken = "",
  employees,
  onClose,
}) => {
  const [empId, setEmpId] = useState(initialEmpId);
  const [token, setToken] = useState(initialToken);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const runVerification = async (targetId: string, targetToken: string) => {
    if (!targetId || !targetToken) return;
    setIsVerifying(true);
    setVerificationResult(null);

    try {
      const res = await fetch("/api/employees/verify-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ empId: targetId, token: targetToken }),
      });

      const data = await res.json();
      setVerificationResult(data);
    } catch (err) {
      console.error("Verification error:", err);
      setVerificationResult({
        valid: false,
        error: "Network error or server unavailable",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (initialEmpId && initialToken) {
      runVerification(initialEmpId, initialToken);
    }
  }, [initialEmpId, initialToken]);

  const handleSelectSample = (emp: Employee) => {
    setEmpId(emp.id);
    setToken(emp.qrCodeToken);
    runVerification(emp.id, emp.qrCodeToken);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950/60 rounded-lg border border-cyan-800/60 text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                Card QR Code Authenticity Validator
                <span className="text-[10px] text-cyan-400 font-mono bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded-full">
                  Live Engine
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Inspect and cryptographically verify credentials from an
                employee ID badge.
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

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {/* Quick Test Sample Picker */}
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Quick Test: Select Any Active Employee Badge
            </span>
            <div className="flex flex-wrap gap-2">
              {employees.slice(0, 4).map((e) => (
                <button
                  key={e.id}
                  onClick={() => handleSelectSample(e)}
                  className={`px-3 py-1.5 rounded-md border text-xs transition-colors text-left flex items-center gap-2 ${
                    empId === e.id
                      ? "bg-cyan-950/60 border-cyan-500 text-cyan-300 font-medium"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <span className="font-mono text-cyan-400 text-[11px]">
                    {e.id}
                  </span>
                  <span className="text-slate-200">{e.fullName}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Form input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/40 p-4 rounded-lg border border-slate-800">
            <div>
              <label className="block text-slate-400 mb-1">Employee ID</label>
              <input
                type="text"
                placeholder="IQRA-EMP-1001"
                value={empId}
                onChange={(e) => setEmpId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">
                Cryptographic QR Token
              </label>
              <input
                type="text"
                placeholder="IQRA-VERIFY-..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="col-span-full flex justify-end">
              <button
                onClick={() => runVerification(empId, token)}
                disabled={!empId || !token || isVerifying}
                className="flex items-center gap-2 px-4 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying in Database...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>Execute Verification</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Result Card */}
          {verificationResult && (
            <div
              className={`p-4 rounded-lg border ${
                verificationResult.valid
                  ? "bg-emerald-950/30 border-emerald-800/80"
                  : "bg-rose-950/30 border-rose-800/80"
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                {verificationResult.valid ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-400 shrink-0" />
                )}
                <div>
                  <h3
                    className={`text-sm font-bold ${
                      verificationResult.valid
                        ? "text-emerald-300"
                        : "text-rose-300"
                    }`}
                  >
                    {verificationResult.valid
                      ? "OFFICIALLY VERIFIED: AUTHENTIC IQRA CREDENTIAL"
                      : "VERIFICATION FAILED: INVALID OR REVOKED BADGE"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {verificationResult.valid
                      ? "The digital signature matches the immutable record registered in the encrypted SQLite HR database."
                      : verificationResult.error ||
                        "Token mismatch or employee does not exist."}
                  </p>
                </div>
              </div>

              {verificationResult.valid && verificationResult.employee && (
                <div className="mt-4 pt-3 border-t border-emerald-900/50 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Employee Name
                    </span>
                    <strong className="text-slate-200">
                      {verificationResult.employee.fullName}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Role
                    </span>
                    <strong className="text-slate-200">
                      {verificationResult.employee.jobTitle}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Section
                    </span>
                    <strong className="text-slate-200">
                      {verificationResult.employee.section}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Employment Type
                    </span>
                    <strong className="text-slate-200">
                      {verificationResult.employee.employmentType}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Work Place
                    </span>
                    <strong className="text-slate-200">
                      {verificationResult.employee.workingPlace}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Start Date
                    </span>
                    <strong className="font-mono text-slate-200">
                      {verificationResult.employee.workingStartDate}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-800 bg-slate-950/50 text-xs">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
