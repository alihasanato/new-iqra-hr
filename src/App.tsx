import React, { useState, useEffect, useRef } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.js";
import { LanguageProvider, useLanguage } from "./context/LanguageContext.js";
import { ThemeProvider, useTheme } from "./context/ThemeContext.js";
import { DesktopTitleBar } from "./components/DesktopTitleBar.js";
import { Navigation, ActiveTab } from "./components/Navigation.js";
import { EmployeeTable } from "./components/EmployeeTable.js";
import { EmployeeDetailPage } from "./components/EmployeeDetailPage.js";
import { EmployeeFormPage } from "./components/EmployeeFormPage.js";
import { EmployeeCustodyPage } from "./components/EmployeeCustodyPage.js";
import { EmployeeIdCardPage } from "./components/EmployeeIdCardPage.js";
import { QrVerificationPage } from "./components/QrVerificationPage.js";
import { CustodyAssetView } from "./components/CustodyAssetView.js";
import { AttendanceView } from "./components/AttendanceView.js";
import { VacationView } from "./components/VacationView.js";
import { SalaryView } from "./components/SalaryView.js";
import { DepartmentPayrollView } from "./components/DepartmentPayrollView.js";
import { AuditLogView } from "./components/AuditLogView.js";
import { ReportsPage } from "./components/ReportsPage.js";
import { ImportExportPage } from "./components/ImportExportPage.js";
import { LoginPage } from "./components/LoginPage.js";
import { UsersPage } from "./components/UsersPage.js";
import { OrganizationPage } from "./components/OrganizationPage.js";
import { ConfirmDialog } from "./components/ConfirmDialog.js";
import {
  Employee,
  OrganizationCountry,
  OrganizationManager,
  OrganizationProject,
} from "./types/index.js";
import { usePersistentState } from "./hooks/usePersistentState.js";
import { useScrollRestoration } from "./hooks/useScrollRestoration.js";

function Dashboard() {
  const { authFetch, user } = useAuth();
  const { t, isRtl } = useLanguage();
  const { isDark } = useTheme();

  // Navigation tab & page state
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
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Dedicated Page Routing States (Replacing Modals with Pages)
  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<
    Employee | null | undefined
  >(undefined); // null = new, undefined = none
  const [custodyEmployee, setCustodyEmployee] = useState<Employee | null>(null);
  const [cardEmployee, setCardEmployee] = useState<Employee | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<{
    empId: string;
    token: string;
  } | null>(null);
  const [isImportPageOpen, setIsImportPageOpen] = useState<boolean>(false);

  // Custom Themed Confirmation Modal State (Replacing window.confirm / native popups)
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(
    null,
  );

  // Toast / notification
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
      const res = await authFetch("/api/employees");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not load employee records.");
      }
      const data = await res.json();
      setEmployees(data.employees || []);
    } catch (err) {
      console.error("Failed to load employees:", err);
      showToast(
        err instanceof Error
          ? err.message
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

  useEffect(() => {
    fetchEmployees();
    void fetchOrganization();
  }, [user]);

  // Save / Update Employee
  const handleSaveEmployee = async (
    formData: Partial<Employee>,
    andOpenAssets = false,
  ): Promise<boolean> => {
    try {
      const isEdit = Boolean(editingEmployee);
      const url = isEdit
        ? `/api/employees/${editingEmployee!.id}`
        : "/api/employees";
      const method = isEdit ? "PUT" : "POST";

      const res = await authFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        const data = await res.json();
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
        fetchEmployees();

        // If user chose to immediately enter assets for new employee
        if (!isEdit && andOpenAssets && data.employee) {
          setTimeout(() => {
            setCustodyEmployee(data.employee);
          }, 300);
        }

        return true;
      }
      return false;
    } catch (err) {
      console.error("Save error:", err);
      return false;
    }
  };

  // Delete Employee (Execute after Custom Confirm Dialog)
  const executeDeleteEmployee = async () => {
    if (!employeeToDelete) return;
    try {
      const res = await authFetch(`/api/employees/${employeeToDelete.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast(
          isRtl
            ? `تم حذف سجل الموظف ${employeeToDelete.id}.`
            : `Employee ${employeeToDelete.id} deleted.`,
          "info",
        );
        fetchEmployees();
      } else {
        showToast(
          isRtl ? "فشل حذف الموظف." : "Failed to delete employee.",
          "error",
        );
      }
    } catch (err) {
      showToast("Network error.", "error");
    } finally {
      setEmployeeToDelete(null);
    }
  };

  // Export CSV
  const handleExportCsv = async () => {
    try {
      const res = await authFetch("/api/import-export/export-csv");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to export employee records.");
      }
      const blob = await res.blob();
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
    } catch (err) {
      console.error("Failed to export employees:", err);
      showToast(
        err instanceof Error
          ? err.message
          : isRtl
            ? "فشل تصدير السجلات."
            : "Failed to export employee records.",
        "error",
      );
    }
  };

  // Reset all sub-page states when navigating from the top bar
  const handleSelectPrimaryTab = (tab: ActiveTab) => {
    setDetailEmployee(null);
    setEditingEmployee(undefined);
    setCustodyEmployee(null);
    setCardEmployee(null);
    setIsImportPageOpen(false);
    setActiveTab(tab);
  };

  // Compute active navigation indicator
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

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden font-sans transition-colors duration-200">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-12 ${isRtl ? "left-6" : "right-6"} z-50 px-4 py-2.5 rounded-xl border shadow-xl text-xs flex items-center gap-2 animate-in slide-in-from-top-2 ${
            notification.type === "success"
              ? "bg-cyan-50 dark:bg-cyan-950/90 border-cyan-300 dark:border-cyan-500 text-cyan-900 dark:text-cyan-200"
              : notification.type === "info"
                ? "bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                : "bg-rose-50 dark:bg-rose-950/90 border-rose-300 dark:border-rose-500 text-rose-900 dark:text-rose-200"
          }`}
        >
          <span>{notification.message}</span>
        </div>
      )}

      {/* Desktop Window Title Bar with Active Buttons & Theme Switcher */}
      <DesktopTitleBar />

      <div className="flex min-h-0 flex-1">
        <Navigation
          activeTab={computedActiveTab}
          onSelectTab={handleSelectPrimaryTab}
          onOpenCreateEmployee={() => {
            setEditingEmployee(null); // null = Create Mode
            setDetailEmployee(null);
            setCustodyEmployee(null);
            setCardEmployee(null);
            setIsImportPageOpen(false);
          }}
          onOpenVerify={() => {
            setVerifyTarget(null);
            handleSelectPrimaryTab("verify");
          }}
        />

        {/* Main Content Viewport */}
        <main
          ref={mainContentRef}
          className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6"
        >
          {/* ======================================================== */}
          {/* FULL PAGE VIEWS (Replacing Modals with Dedicated Pages) */}
          {/* ======================================================== */}

          {/* 1. Full Employee Detail Page */}
          {detailEmployee ? (
            <EmployeeDetailPage
              employee={detailEmployee}
              onBack={() => setDetailEmployee(null)}
              onEdit={(emp) => {
                setDetailEmployee(null);
                setEditingEmployee(emp);
              }}
              onPrintCard={(emp) => {
                setDetailEmployee(null);
                setCardEmployee(emp);
              }}
              onManageAssets={(emp) => {
                setDetailEmployee(null);
                setCustodyEmployee(emp);
              }}
            />
          ) : editingEmployee !== undefined ? (
            /* 2. Full Employee Create / Edit Page */
            <EmployeeFormPage
              employee={editingEmployee}
              onBack={() => setEditingEmployee(undefined)}
              onSave={handleSaveEmployee}
              countries={organizationCountries}
              projects={organizationProjects}
            />
          ) : custodyEmployee ? (
            /* 3. Full Custody Assets Management Page for Employee */
            <EmployeeCustodyPage
              employee={custodyEmployee}
              onBack={() => setCustodyEmployee(null)}
              onAssetUpdated={fetchEmployees}
            />
          ) : cardEmployee ? (
            /* 4. Full Printable Employee ID Card Studio Page */
            <EmployeeIdCardPage
              employee={cardEmployee}
              onBack={() => setCardEmployee(null)}
              onOpenVerify={(empId, token) => {
                setCardEmployee(null);
                setVerifyTarget({ empId, token });
                setActiveTab("verify");
              }}
            />
          ) : isImportPageOpen ? (
            /* 5. Full CSV Bulk Import & Schema Mapping Page */
            <ImportExportPage
              onBack={() => setIsImportPageOpen(false)}
              onImportComplete={() => {
                fetchEmployees();
                setIsImportPageOpen(false);
              }}
            />
          ) : (
            /* ======================================================== */
            /* STANDARD DIRECTORY & METRIC VIEWS                        */
            /* ======================================================== */
            <>
              {activeTab === "employees" && (
                <EmployeeTable
                  employees={employees}
                  countries={organizationCountries}
                  projects={organizationProjects}
                  managers={organizationManagers}
                  isLoading={isLoading}
                  onViewEmployee={setDetailEmployee}
                  onEditEmployee={setEditingEmployee}
                  onDeleteEmployee={setEmployeeToDelete}
                  onRefresh={() => void fetchEmployees()}
                  onPrintCard={setCardEmployee}
                  onManageAssets={setCustodyEmployee}
                  onAddEmployee={() => setEditingEmployee(null)}
                  onOpenImportModal={() => setIsImportPageOpen(true)}
                  onExportCsv={handleExportCsv}
                />
              )}

              {activeTab === "assets" && (
                <CustodyAssetView
                  employees={employees}
                  onOpenManageEmployeeAssets={setCustodyEmployee}
                />
              )}

              {activeTab === "attendance" && (
                <AttendanceView employees={employees} />
              )}

              {activeTab === "vacations" && (
                <VacationView
                  employees={employees}
                  employeesLoading={isLoading}
                  onEmployeesUpdated={fetchEmployees}
                />
              )}

              {activeTab === "salaries" && <SalaryView employees={employees} />}

              {activeTab === "department-payroll" && <DepartmentPayrollView />}

              {activeTab === "audit" && <AuditLogView />}

              {activeTab === "reports" && <ReportsPage />}

              {activeTab === "users" && (
                <UsersPage
                  employees={employees}
                  projects={organizationProjects}
                />
              )}

              {activeTab === "organization" && (
                <OrganizationPage employees={employees} />
              )}

              {activeTab === "verify" && (
                <QrVerificationPage
                  initialEmpId={verifyTarget?.empId}
                  initialToken={verifyTarget?.token}
                  employees={employees}
                  onBack={() => setActiveTab("employees")}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* ======================================================== */}
      {/* CUSTOM THEMED CONFIRMATION MODALS (Kept & Themed)         */}
      {/* ======================================================== */}
      <ConfirmDialog
        isOpen={Boolean(employeeToDelete)}
        variant="danger"
        title={isRtl ? "تأكيد حذف سجل الموظف" : "Confirm Employee Deletion"}
        message={
          isRtl
            ? `هل أنت متأكد تماماً من رغبتك في حذف ملف الموظف "${employeeToDelete?.fullName}" (${employeeToDelete?.id})؟ سيتم توثيق عملية الحذف هذه والتوقيع عليها رقمياً في سجل الرقابة المشفر.`
            : `Are you sure you want to permanently delete record for "${employeeToDelete?.fullName}" (${employeeToDelete?.id})? This operation will be signed and recorded in the audit trail.`
        }
        confirmLabel={isRtl ? "تأكيد الحذف" : "Delete Record"}
        cancelLabel={isRtl ? "إلغاء" : "Cancel"}
        onConfirm={executeDeleteEmployee}
        onCancel={() => setEmployeeToDelete(null)}
      />
    </div>
  );
}

function AppContent() {
  const { isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading...
      </div>
    );
  }

  return user ? <Dashboard /> : <LoginPage />;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
