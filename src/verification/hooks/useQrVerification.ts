import { useCallback, useEffect, useState } from "react";
import type React from "react";
import type { Employee } from "../../types/index.js";

interface VerificationResult {
  valid?: boolean;
  error?: string;
  employee?: Record<string, string>;
}

export function useQrVerification(initialEmpId: string, initialToken: string) {
  const [empId, setEmpId] = useState(initialEmpId);
  const [token, setToken] = useState(initialToken);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] =
    useState<VerificationResult | null>(null);

  const runVerification = useCallback(
    async (targetId: string, targetToken: string) => {
      if (!targetId || !targetToken) return;
      setIsVerifying(true);
      setVerificationResult(null);

      try {
        const response = await fetch("/api/employees/verify-qr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ empId: targetId, token: targetToken }),
        });

        const data = await response.json();
        setVerificationResult(data);
      } catch (error) {
        console.error("Verification error:", error);
        setVerificationResult({
          valid: false,
          error: "Network error or server unavailable",
        });
      } finally {
        setIsVerifying(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (initialEmpId && initialToken) {
      void runVerification(initialEmpId, initialToken);
    }
  }, [initialEmpId, initialToken, runVerification]);

  const handleSelectSample = (employee: Employee) => {
    setEmpId(employee.id);
    setToken(employee.qrCodeToken);
    void runVerification(employee.id, employee.qrCodeToken);
  };

  const handleEmployeeIdChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setEmpId(event.currentTarget.value);
  };

  const handleTokenChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setToken(event.currentTarget.value);
  };

  const handleVerifyClick = () => {
    void runVerification(empId, token);
  };

  const getSampleSelectionHandler = (employee: Employee) => () => {
    handleSelectSample(employee);
  };

  return {
    empId,
    setEmpId,
    token,
    setToken,
    isVerifying,
    verificationResult,
    runVerification,
    handleSelectSample,
    handleEmployeeIdChange,
    handleTokenChange,
    handleVerifyClick,
    getSampleSelectionHandler,
  };
}
