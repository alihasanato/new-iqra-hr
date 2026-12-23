import { useEffect, useRef, useState } from "react";
import type {
  Employee,
  OrganizationCountry,
  OrganizationManager,
  OrganizationProject,
} from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import type { ActiveTab } from "../types.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import { useScrollRestoration } from "../../shared/hooks/useScrollRestoration.js";
import {
  dispatchAppDataRefresh,
  useAppDataRefresh,
} from "../../shared/hooks/useAppDataRefresh.js";

export function useDashboard() {
  const { authFetch, user } = useAuth();
  const { t, isRtl } = useLanguage();
  const [activeTab, setActiveTab] = usePersistentState<ActiveTab>(
    `iqra_hr.user.${user?.id ?? "unknown"}.activeTab`,
    "employees",
  );
  const mainContentRef = useRef<HTMLElement>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [organizationCountries, setOrganizationCountries] = useState<
    OrganizationCountry[]
  >([]);
  const [organizationProjects, setOrganizationProjects] = useState<
    OrganizationProject[]
  >([]);
  const [organizationManagers, setOrganizationManagers] = useState<
    OrganizationManager[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<
    Employee | null | undefined
  >(undefined);
  const [custodyEmployee, setCustodyEmployee] = useState<Employee | null>(null);
  const [cardEmployee, setCardEmployee] = useState<Employee | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<{
    empId: string;
    token: string;
  } | null>(null);
  const [isImportPageOpen, setIsImportPageOpen] = useState(false);
  const [clearanceCreateEmployee, setClearanceCreateEmployee] =
    useState<Employee | null>(null);
  const [clearanceFocusId, setClearanceFocusId] = useState("");
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(
    null,
  );
  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "info" | "error";
  } | null>(null);

  const showToast = (
    message: string,
    type: "success" | "info" | "error" = "success",
  ) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchEmployees = async () => {
    setIsLoading(true);
    try {
      const response = await authFetch("/api/employees");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not load employee records.");
      }
      const data = await response.json();
      setEmployees(data.employees || []);
    } catch (error) {
      console.error("Failed to load employees:", error);
      showToast(
        error instanceof Error
          ? error.message
          : isRtl
            ? "تعذر الاتصال بقاعدة البيانات عبر الإنترنت."
            : "Could not connect to the online database.",
        "error",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const fetchOrganization = async () => {
    try {
      const response = await authFetch("/api/organization");
      if (!response.ok) return;
      const data = await response.json();
      setOrganizationCountries(data.countries ?? []);
      setOrganizationProjects(data.projects ?? []);
      setOrganizationManagers(data.managers ?? []);
    } catch (error) {
      console.error("Failed to load organization structure:", error);
    }
  };

  useAppDataRefresh(() => {
    void fetchEmployees();
    void fetchOrganization();
  });

  useEffect(() => {
    void fetchEmployees();
    void fetchOrganization();
  }, [user]);

  const handleSaveEmployee = async (
    formData: Partial<Employee>,
    andOpenAssets = false,
    managedProjectAssignments?: string[],
  ): Promise<boolean> => {
    try {
      const isEdit = Boolean(editingEmployee);
      const url = isEdit
        ? `/api/employees/${editingEmployee!.id}`
        : "/api/employees";
      const method = isEdit ? "PUT" : "POST";
      const response = await authFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          ...(managedProjectAssignments
            ? { managedProjectAssignments }
            : {}),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        showToast(
          isEdit
            ? isRtl
              ? "تم تحديث بيانات الموظف بنجاح."
              : "Employee record updated successfully."
            : isRtl
              ? "تم تسجيل وتشفير الموظف الجديد بنجاح."
              : "New employee created & encrypted.",
          "success",
        );
        dispatchAppDataRefresh();
        if (!isEdit && andOpenAssets && data.employee) {
          setTimeout(() => setCustodyEmployee(data.employee), 300);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error("Save error:", error);
      return false;
    }
  };

  const executeDeleteEmployee = async () => {
    if (!employeeToDelete) return;
    try {
      const response = await authFetch(
        `/api/employees/${employeeToDelete.id}`,
        { method: "DELETE" },
      );
      if (response.ok) {
        showToast(
          isRtl
            ? `تم حذف سجل الموظف ${employeeToDelete.id}.`
            : `Employee ${employeeToDelete.id} deleted.`,
          "info",
        );
        void fetchEmployees();
      } else {
        showToast(
          isRtl ? "فشل حذف الموظف." : "Failed to delete employee.",
          "error",
        );
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setEmployeeToDelete(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await authFetch("/api/import-export/export-csv");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to export employee records.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `iqra_hr_employees_${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(
        isRtl
          ? "تم تصدير السجلات بنجاح."
          : "Employee records exported successfully.",
      );
    } catch (error) {
      console.error("Failed to export employees:", error);
      showToast(
        error instanceof Error
          ? error.message
          : isRtl
            ? "فشل تصدير السجلات."
            : "Failed to export employee records.",
        "error",
      );
    }
  };

  const handleSelectPrimaryTab = (tab: ActiveTab) => {
    setDetailEmployee(null);
    setEditingEmployee(undefined);
    setCustodyEmployee(null);
    setCardEmployee(null);
    setIsImportPageOpen(false);
    setActiveTab(tab);
  };

  const computedActiveTab: ActiveTab = isImportPageOpen
    ? "import-csv"
    : detailEmployee
      ? "employee-detail"
      : editingEmployee !== undefined
        ? "employee-form"
        : custodyEmployee
          ? "employee-custody"
          : cardEmployee
            ? "employee-card"
            : activeTab;
  const hasPermission = (permission: string) =>
    user?.role === "super_admin" ||
    Boolean(user?.permissions.includes(permission));
  const canOpenActiveTab =
    (activeTab !== "vacations" || hasPermission("attendance:manage")) &&
    (activeTab !== "reports" || hasPermission("employees:read")) &&
    (activeTab !== "department-payroll" ||
      hasPermission("department_payroll:manage") ||
      hasPermission("salary:write")) &&
    ((activeTab !== "users" && activeTab !== "organization") ||
      hasPermission("users:manage"));

  useEffect(() => {
    if (!canOpenActiveTab) setActiveTab("employees");
  }, [activeTab, canOpenActiveTab, setActiveTab]);

  useScrollRestoration(
    mainContentRef,
    `iqra_hr.user.${user?.id ?? "unknown"}.scroll.${computedActiveTab}`,
  );

  const openCreateEmployee = () => {
    setEditingEmployee(null);
    setDetailEmployee(null);
    setCustodyEmployee(null);
    setCardEmployee(null);
    setIsImportPageOpen(false);
  };
  const openVerificationFromCard = (empId: string, token: string) => {
    setCardEmployee(null);
    setVerifyTarget({ empId, token });
    setActiveTab("verify");
  };
  const handleImportComplete = () => {
    void fetchEmployees();
    setIsImportPageOpen(false);
  };
  const handleClearanceCreated = (formId: string) => {
    setClearanceCreateEmployee(null);
    setClearanceFocusId(formId);
    setActiveTab("clearances");
    showToast(t("clearance.created"), "success");
  };
  const refreshEmployees = () => void fetchEmployees();
  const openImportPage = () => setIsImportPageOpen(true);
  const backFromDetail = () => setDetailEmployee(null);
  const editEmployeeFromDetail = (employee: Employee) => {
    setDetailEmployee(null);
    setEditingEmployee(employee);
  };
  const openCardFromDetail = (employee: Employee) => {
    setDetailEmployee(null);
    setCardEmployee(employee);
  };
  const openAssetsFromDetail = (employee: Employee) => {
    setDetailEmployee(null);
    setCustodyEmployee(employee);
  };
  const backFromEmployeeForm = () => setEditingEmployee(undefined);
  const backFromCustody = () => setCustodyEmployee(null);
  const backFromCard = () => setCardEmployee(null);
  const backFromImport = () => setIsImportPageOpen(false);
  const backFromVerification = () => setActiveTab("employees");
  const closeClearanceModal = () => setClearanceCreateEmployee(null);
  const cancelDeleteEmployee = () => setEmployeeToDelete(null);

  return {
    user,
    t,
    isRtl,
    activeTab,
    setActiveTab,
    computedActiveTab,
    mainContentRef,
    employees,
    organizationCountries,
    organizationProjects,
    organizationManagers,
    isLoading,
    detailEmployee,
    editingEmployee,
    custodyEmployee,
    cardEmployee,
    verifyTarget,
    isImportPageOpen,
    clearanceCreateEmployee,
    clearanceFocusId,
    employeeToDelete,
    notification,
    setDetailEmployee,
    setEditingEmployee,
    setCustodyEmployee,
    setCardEmployee,
    setIsImportPageOpen,
    setClearanceCreateEmployee,
    setEmployeeToDelete,
    handleSaveEmployee,
    executeDeleteEmployee,
    handleExportCsv,
    fetchEmployees,
    handleSelectPrimaryTab,
    openCreateEmployee,
    openVerificationFromCard,
    handleImportComplete,
    handleClearanceCreated,
    refreshEmployees,
    openImportPage,
    backFromDetail,
    editEmployeeFromDetail,
    openCardFromDetail,
    openAssetsFromDetail,
    backFromEmployeeForm,
    backFromCustody,
    backFromCard,
    backFromImport,
    backFromVerification,
    closeClearanceModal,
    cancelDeleteEmployee,
  };
}
