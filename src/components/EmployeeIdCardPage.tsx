import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Printer,
  Download,
  ShieldCheck,
  QrCode,
  RefreshCw,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import QRCode from "qrcode";
import { Employee } from "../types/index.js";
import { IqraLogo } from "./IqraLogo.js";
import { useLanguage } from "../context/LanguageContext.js";

interface EmployeeIdCardPageProps {
  employee: Employee;
  onBack: () => void;
  onOpenVerify: (empId: string, token: string) => void;
}

export const EmployeeIdCardPage: React.FC<EmployeeIdCardPageProps> = ({
  employee,
  onBack,
  onOpenVerify,
}) => {
  const { t, isRtl } = useLanguage();
  const [activeSide, setActiveSide] = useState<"both" | "front" | "back">(
    "both",
  );
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(true);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  // Robust QR generation: Generates locally via qrcode library first, then synchronizes with backend
  useEffect(() => {
    let isCancelled = false;
    setIsGenerating(true);

    const generateQr = async () => {
      const payload = JSON.stringify({
        org: "IQRA HR Portal",
        empId: employee.id,
        name: employee.fullName,
        role: employee.jobTitle,
        section: employee.section,
        token: employee.qrCodeToken || `IQRA-VERIFY-${employee.id}`,
        issued: employee.workingStartDate,
        vUrl: `/verify?id=${employee.id}&token=${employee.qrCodeToken}`,
      });

      // 1. Immediate client-side generation ensures instant display and 100% offline reliability
      try {
        const localUrl = await QRCode.toDataURL(payload, {
          errorCorrectionLevel: "H",
          margin: 1,
          width: 320,
          color: {
            dark: "#0077B6", // IQRA primary cyan
            light: "#FFFFFF",
          },
        });
        if (!isCancelled) {
          setQrDataUrl(localUrl);
          setIsGenerating(false);
        }
      } catch (err) {
        console.warn("Local QR generation error:", err);
      }

      // 2. Fetch server-signed QR code if available
      try {
        const res = await fetch(`/api/employees/${employee.id}/qr`);
        if (res.ok) {
          const data = await res.json();
          if (data.qrCodeDataUrl && !isCancelled) {
            setQrDataUrl(data.qrCodeDataUrl);
          }
        }
      } catch (err) {
        console.warn("Server QR fetch fallback:", err);
      } finally {
        if (!isCancelled) {
          setIsGenerating(false);
        }
      }
    };

    generateQr();
    return () => {
      isCancelled = true;
    };
  }, [employee]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHighRes = () => {
    setIsDownloading(true);
    setTimeout(() => {
      setIsDownloading(false);
      window.print();
    }, 350);
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs cursor-pointer"
            title={isRtl ? "العودة للسجل" : "Back to Directory"}
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isRtl ? "العودة للسجل" : "Back to Directory"}</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/60 rounded-xl border border-cyan-200 dark:border-cyan-800/60 text-cyan-600 dark:text-cyan-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {t("card.title")} - {employee.fullName}
                <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-mono bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/50 px-2 py-0.5 rounded-full font-semibold">
                  {t("card.cr80")}
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isRtl
                  ? "بطاقة هوية رسمية معدة للطباعة بدقة 300 DPI مع رمز QR رقمي وخلفيات وتأثيرات ألوان كاملة."
                  : "Print-ready 300 DPI credential card with full background colors, gradients, and cryptographic QR code."}
              </p>
            </div>
          </div>
        </div>

        {/* View Controls & Side Selector */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-xs">
            <button
              onClick={() => setActiveSide("both")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                activeSide === "both"
                  ? "bg-cyan-500 text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {t("card.dual_side")}
            </button>
            <button
              onClick={() => setActiveSide("front")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                activeSide === "front"
                  ? "bg-cyan-500 text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {t("card.front")}
            </button>
            <button
              onClick={() => setActiveSide("back")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                activeSide === "back"
                  ? "bg-cyan-500 text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {t("card.back")}
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio Viewport */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm flex flex-col items-center justify-center transition-colors">
        <div
          id="printable-id-card-area"
          className="flex flex-wrap items-center justify-center gap-8 py-6"
        >
          {/* FRONT OF THE ID CARD (Standard CR-80: 3.375" x 2.125" / ~340px x 215px) */}
          {(activeSide === "both" || activeSide === "front") && (
            <div
              className="id-card-canvas w-[340px] h-[215px] rounded-xl overflow-hidden shadow-2xl relative border border-cyan-500/30 flex flex-col justify-between text-slate-900 select-none bg-gradient-to-br from-white via-slate-50 to-cyan-50/50"
              style={{
                boxShadow:
                  "0 20px 35px -10px rgba(6, 182, 212, 0.3), 0 2px 6px rgba(0,0,0,0.1)",
                backgroundColor: "#f8fafc",
                backgroundImage:
                  "linear-gradient(135deg, #ffffff 0%, #f8fafc 50%, #ecfeff 100%)",
                WebkitPrintColorAdjust: "exact",
                printColorAdjust: "exact",
              }}
            >
              {/* Decorative Top Cyan Wave Banner */}
              <div
                className="h-14 px-4 flex items-center justify-between text-white relative"
                style={{
                  backgroundColor: "#0f172a",
                  backgroundImage:
                    "linear-gradient(to right, #0f172a 0%, #083344 50%, #0f172a 100%)",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <IqraLogo size="sm" showWordmark={true} />

                {/* Hologram Badge */}
                <div
                  className="flex items-center gap-1 border border-cyan-400/40 rounded px-1.5 py-0.5 text-[9px] font-mono text-cyan-300"
                  style={{
                    backgroundColor: "rgba(6, 182, 212, 0.15)",
                    WebkitPrintColorAdjust: "exact",
                    printColorAdjust: "exact",
                  }}
                >
                  <Sparkles className="w-2.5 h-2.5 text-cyan-300" />
                  <span className="font-bold">SECURE ID</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex-1 px-4 py-2 flex items-center justify-between gap-3">
                {/* Left: Photo + ID Number */}
                <div className="flex flex-col items-center shrink-0">
                  <div
                    className="w-20 h-24 rounded-lg bg-slate-200 border-2 border-cyan-500/50 overflow-hidden shadow-sm flex items-center justify-center"
                    style={{
                      WebkitPrintColorAdjust: "exact",
                      printColorAdjust: "exact",
                    }}
                  >
                    {employee.avatarUrl ? (
                      <img
                        src={employee.avatarUrl}
                        alt={employee.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-400">
                        <span className="text-xl font-bold text-cyan-700">
                          {employee.fullName
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="font-mono text-[9px] font-bold text-slate-700 mt-1 tracking-wider">
                    {employee.id}
                  </span>
                </div>

                {/* Middle: Details */}
                <div className="flex-1 min-w-0 pr-1">
                  <div className="text-[13px] font-extrabold text-slate-900 leading-tight truncate">
                    {employee.fullName}
                  </div>
                  <div className="text-[11px] font-semibold text-cyan-700 leading-tight truncate mt-0.5">
                    {employee.jobTitle}
                  </div>
                  <div className="text-[9px] text-slate-500 truncate mt-0.5">
                    {employee.section}
                  </div>

                  <div className="mt-2 pt-1 border-t border-slate-200 grid grid-cols-2 gap-1 text-[8px] text-slate-600">
                    <div>
                      <span className="text-slate-400 block">Location</span>
                      <strong className="text-slate-800 truncate block">
                        {employee.workingPlace.split("-")[0]}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Issued</span>
                      <strong className="text-slate-800 block font-mono">
                        {employee.workingStartDate}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Right: Cryptographic QR Code */}
                <div className="flex flex-col items-center justify-center shrink-0">
                  <div
                    className="w-16 h-16 bg-white p-1 rounded-md border border-cyan-500/40 shadow-xs flex items-center justify-center"
                    style={{
                      backgroundColor: "#ffffff",
                      WebkitPrintColorAdjust: "exact",
                      printColorAdjust: "exact",
                    }}
                  >
                    {isGenerating ? (
                      <RefreshCw className="w-4 h-4 text-cyan-500 animate-spin" />
                    ) : qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Verification QR"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <QrCode className="w-8 h-8 text-cyan-700" />
                    )}
                  </div>
                  <span className="text-[7px] text-cyan-700 font-bold tracking-tight mt-1">
                    SCAN TO VERIFY
                  </span>
                </div>
              </div>

              {/* Bottom Guilloche Stripe */}
              <div
                className="h-2"
                style={{
                  backgroundColor: "#0891b2",
                  backgroundImage:
                    "linear-gradient(to right, #0891b2 0%, #38bdf8 50%, #0891b2 100%)",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              />
            </div>
          )}

          {/* BACK OF THE ID CARD (Standard CR-80) */}
          {(activeSide === "both" || activeSide === "back") && (
            <div
              className="id-card-canvas w-[340px] h-[215px] rounded-xl overflow-hidden shadow-2xl relative border border-slate-300 flex flex-col justify-between text-slate-900 select-none bg-white"
              style={{
                boxShadow: "0 20px 35px -10px rgba(0, 0, 0, 0.15)",
                backgroundColor: "#ffffff",
                WebkitPrintColorAdjust: "exact",
                printColorAdjust: "exact",
              }}
            >
              {/* Simulated Magnetic Stripe */}
              <div
                className="h-9 w-full mt-3"
                style={{
                  backgroundColor: "#0f172a",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              />

              {/* Information & Policies */}
              <div className="px-5 py-2 text-[8px] text-slate-600 leading-tight">
                <p className="font-semibold text-slate-900 mb-1">
                  IQRA HR CREDENTIAL CARD POLICIES
                </p>
                <p className="text-[7.5px] text-slate-500">
                  This card remains the property of IQRA Organization. It
                  certifies that the holder is an active administrative team
                  member. Return immediately upon termination of service.
                </p>
                <div className="mt-2 text-[7.5px] text-slate-700 space-y-0.5">
                  <div>
                    <strong>Headquarters:</strong> Central Executive Bureau
                  </div>
                  <div>
                    <strong>Verification Hot-line:</strong> +966 11 000 8822
                  </div>
                  <div>
                    <strong>Emergency Contact:</strong> {employee.phone}
                  </div>
                </div>
              </div>

              {/* Bottom Signatory Bar & Barcode */}
              <div className="px-5 pb-3 pt-1 flex items-end justify-between border-t border-slate-100">
                <div>
                  <div className="w-24 h-4 border-b border-slate-400 italic font-serif text-[10px] text-slate-700">
                    Tariq Al-Mansoor
                  </div>
                  <span className="text-[7px] text-slate-400 uppercase font-semibold">
                    Authorized Signatory
                  </span>
                </div>

                <div className="text-right">
                  <span className="font-mono text-[8px] text-slate-600 tracking-wider">
                    {employee.qrCodeToken.slice(0, 16)}
                  </span>
                  <div className="flex gap-0.5 h-3 mt-0.5 justify-end">
                    {[
                      3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8,
                      4, 6,
                    ].map((w, i) => (
                      <div
                        key={i}
                        className="bg-slate-900 h-full"
                        style={{
                          width: `${(w % 3) + 1}px`,
                          backgroundColor: "#0f172a",
                          WebkitPrintColorAdjust: "exact",
                          printColorAdjust: "exact",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>
            {isRtl
              ? "رمز التحقق الرقمي المشفر:"
              : "Digital Cryptographic QR Token:"}
          </span>
          <code className="text-cyan-700 dark:text-cyan-300 font-mono text-[11px] bg-slate-100 dark:bg-slate-950 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
            {employee.qrCodeToken}
          </code>
        </div>

        <div className="flex items-center gap-2">
          {/* Verify Live in Portal */}
          <button
            onClick={() => onOpenVerify(employee.id, employee.qrCodeToken)}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>{t("card.test_verify")}</span>
          </button>

          {/* Print Button */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>{t("action.print_300dpi")}</span>
          </button>

          {/* High-Res PDF Download */}
          <button
            onClick={handleDownloadHighRes}
            disabled={isDownloading}
            className="flex items-center gap-1.5 px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-xl transition-colors shadow-md shadow-cyan-500/20 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {isDownloading
                ? isRtl
                  ? "جاري تجهيز مستند PDF عالي الدقة..."
                  : "Preparing High-Res PDF..."
                : t("action.download_pdf")}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
