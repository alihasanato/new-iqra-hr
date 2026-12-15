import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { Employee } from "../../types/index.js";

export function useEmployeeIdCard(
  employee: Employee | null,
  organization: string,
  downloadDelay: number,
  onOpenVerify: (empId: string, token: string) => void,
) {
  const [activeSide, setActiveSide] = useState<"both" | "front" | "back">(
    "both",
  );
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (!employee) return;
    let isCancelled = false;
    setIsGenerating(true);
    const payload = JSON.stringify({
      org: organization,
      empId: employee.id,
      name: employee.fullName,
      role: employee.jobTitle,
      section: employee.section,
      token: employee.qrCodeToken || `IQRA-VERIFY-${employee.id}`,
      issued: employee.workingStartDate,
      vUrl: `/verify?id=${employee.id}&token=${employee.qrCodeToken}`,
    });

    const generateQr = async () => {
      try {
        const localUrl = await QRCode.toDataURL(payload, {
          errorCorrectionLevel: "H",
          margin: 1,
          width: 320,
          color: { dark: "#0077B6", light: "#FFFFFF" },
        });
        if (!isCancelled) {
          setQrDataUrl(localUrl);
          setIsGenerating(false);
        }
      } catch (error) {
        console.warn("Local QR generation error:", error);
      }

      try {
        const response = await fetch(`/api/employees/${employee.id}/qr`);
        if (response.ok) {
          const data = await response.json();
          if (data.qrCodeDataUrl && !isCancelled) {
            setQrDataUrl(data.qrCodeDataUrl);
          }
        }
      } catch (error) {
        console.warn("Server QR fetch fallback:", error);
      } finally {
        if (!isCancelled) setIsGenerating(false);
      }
    };

    generateQr();
    return () => {
      isCancelled = true;
    };
  }, [employee, organization]);

  const handlePrint = () => window.print();
  const handleShowBoth = () => setActiveSide("both");
  const handleShowFront = () => setActiveSide("front");
  const handleShowBack = () => setActiveSide("back");
  const handleOpenVerify = () => {
    if (employee) onOpenVerify(employee.id, employee.qrCodeToken);
  };
  const handleDownloadHighRes = () => {
    setIsDownloading(true);
    setTimeout(() => {
      setIsDownloading(false);
      window.print();
    }, downloadDelay);
  };

  return {
    activeSide,
    setActiveSide,
    qrDataUrl,
    isGenerating,
    isDownloading,
    handlePrint,
    handleDownloadHighRes,
    handleShowBoth,
    handleShowFront,
    handleShowBack,
    handleOpenVerify,
  };
}
