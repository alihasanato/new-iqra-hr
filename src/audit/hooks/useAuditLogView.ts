import { useState, useEffect } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { AuditLog } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";

export const useAuditLogView = () => {
  const { authFetch } = useAuth();
  const { t, isRtl } = useLanguage();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = usePersistentState(
    "iqra_hr.audit.search",
    "",
  );
  const [filterAction, setFilterAction] = usePersistentState(
    "iqra_hr.audit.action",
    "ALL",
  );
  const [filterEntity, setFilterEntity] = usePersistentState(
    "iqra_hr.audit.entity",
    "ALL",
  );
  const [pageSize, setPageSize] = usePersistentState(
    "iqra_hr.audit.pageSize",
    25,
  );
  const [activeDiffLog, setActiveDiffLog] = useState<AuditLog | null>(null);

  // Integrity Check State
  const [isVerifyingIntegrity, setIsVerifyingIntegrity] = useState(false);
  const [integrityReport, setIntegrityReport] = useState<any>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch("/api/audit-logs");
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Failed to fetch audit logs:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useAppDataRefresh(fetchLogs);

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleVerifyIntegrity = async () => {
    setIsVerifyingIntegrity(true);
    try {
      const res = await authFetch("/api/audit-logs/verify");
      if (res.ok) {
        const data = await res.json();
        setIntegrityReport(data);
      }
    } catch (err) {
      console.error("Verification error:", err);
    } finally {
      setIsVerifyingIntegrity(false);
    }
  };

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.actorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = filterAction === "ALL" || log.action === filterAction;
    const matchesEntity =
      filterEntity === "ALL" || log.entityType === filterEntity;

    return matchesSearch && matchesAction && matchesEntity;
  });
  const { currentPage, setCurrentPage, totalPages, pageItems } = usePagination(
    filteredLogs,
    pageSize,
    JSON.stringify([searchTerm, filterAction, filterEntity]),
    "iqra_hr.audit.pagination",
    isLoading,
  );

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iqra_audit_trail_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getActionFlags = (action: string) => ({
    isCreate:
      action.includes("CREATE") ||
      action.includes("ASSIGN") ||
      action.includes("ISSUE"),
    isDelete: action.includes("DELETE"),
  });
  const pageLogs = pageItems.map((log) => ({
    ...log,
    ...getActionFlags(log.action),
    timestampLabel: new Date(log.timestamp).toLocaleString(),
  }));
  const handleCloseIntegrityReport = () => setIntegrityReport(null);
  const handleCloseDiff = () => setActiveDiffLog(null);
  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) =>
    setSearchTerm(event.currentTarget.value);
  const handleActionFilterChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setFilterAction(event.currentTarget.value);
  const handleEntityFilterChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setFilterEntity(event.currentTarget.value);
  const handleOpenDiff = (event: MouseEvent<HTMLButtonElement>) => {
    const log = logs.find(
      (item) => item.id === event.currentTarget.dataset.logId,
    );
    if (log) setActiveDiffLog(log);
  };
  const handlePageChange = (page: number) => setCurrentPage(page);
  const handlePageSizeChange = (size: number) => setPageSize(size);

  return {
    handleVerifyIntegrity,
    handleExportJson,
    handleCloseIntegrityReport,
    handleCloseDiff,
    handleSearchChange,
    handleActionFilterChange,
    handleEntityFilterChange,
    handleOpenDiff,
    handlePageChange,
    handlePageSizeChange,
    filteredLogs,
    pageLogs,
    isLoading,
    searchTerm,
    filterAction,
    filterEntity,
    pageSize,
    activeDiffLog,
    isVerifyingIntegrity,
    integrityReport,
    t,
    isRtl,
    currentPage,
    totalPages,
  };
};
