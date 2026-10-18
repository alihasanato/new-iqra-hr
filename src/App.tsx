import React, { useState, useEffect } from "react";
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
import { SalaryView } from "./components/SalaryView.js";
import { AuditLogView } from "./components/AuditLogView.js";
import { SyncSettingsPage } from "./components/SyncSettingsPage.js";
import { ImportExportPage } from "./components/ImportExportPage.js";
import { LoginPage } from "./components/LoginPage.js";
import { UsersPage } from "./components/UsersPage.js";
import { ConfirmDialog } from "./components/ConfirmDialog.js";
import { Employee, SyncConfig } from "./types/index.js";

function Dashboard() {
  const { authFetch, user } = useAuth();
  const { t, isRtl } = useLanguage();
  const { isDark } = useTheme();

  // Navigation tab & page state
  const [activeTab, setActiveTab] = useState<ActiveTab>("employees");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [syncConfig, setSyncConfig] = useState<SyncConfig | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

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
  const [isSyncPageOpen, setIsSyncPageOpen] = useState<boolean>(false);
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
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.employees || []);
      }
    } catch (err) {
      console.error("Failed to load employees:", err);
      showToast(
        isRtl
          ? "تعذر جلب الموظفين عبر الشبكة. يتم استخدام النسخة المحلية."
          : "Network error loading employees. Using offline cache.",
        "info",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSyncStatus = async () => {
    try {
      const res = await authFetch("/api/sync/status");
      if (res.ok) {
        const data = await res.json();
        setSyncConfig(data);
      }
    } catch (err) {
      console.error("Failed to fetch sync status:", err);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchSyncStatus();
  }, [user]);

  // Handle Offline Toggle
  const handleToggleOffline = () => {
    const nextState = !isOfflineMode;
    setIsOfflineMode(nextState);
    if (nextState) {
      showToast(
        isRtl
          ? "تم التحويل لوضع عدم الاتصال. تحفظ التعديلات في SQLite محلياً."
          : "Switched to Offline Mode. Changes will queue locally in SQLite.",
        "info",
      );
    } else {
      showToast(
        isRtl
          ? "تم الاتصال بالإنترنت والمزامنة مع خوادم MongoDB السحابية."
          : "Switched to Online Mode. Connected to remote MongoDB Cloud Replica.",
        "success",
      );
      handleTriggerSync(true);
    }
  };

  // Trigger Sync with MongoDB
  const handleTriggerSync = async (allowOnlineTransition = false) => {
    if (isOfflineMode && !allowOnlineTransition) {
      showToast(
        isRtl
          ? "لا يمكن المزامنة في وضع عدم الاتصال."
          : "Cannot sync while in Offline Mode.",
        "error",
      );
      return;
    }
    setIsSyncing(true);
    try {
      const res = await authFetch("/api/sync/trigger", { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        showToast(
          data?.error ||
            (isRtl ? "فشلت مزامنة MongoDB." : "MongoDB sync failed."),
          "error",
        );
        await fetchSyncStatus();
        return;
      }

      const data = (await res.json()) as { synchronizedRecords?: number };
      showToast(
        isRtl
          ? `اكتملت مزامنة MongoDB بنجاح (${data.synchronizedRecords ?? 0} سجل).`
          : `MongoDB sync completed (${data.synchronizedRecords ?? 0} records).`,
        "success",
      );
      await fetchEmployees();
      await fetchSyncStatus();
    } catch (err) {
      console.error("MongoDB sync request failed:", err);
      showToast(
        isRtl ? "خطأ في عملية المزامنة." : "Sync request error.",
        "error",
      );
      await fetchSyncStatus();
    } finally {
      setIsSyncing(false);
    }
  };

  // Save Sync Configuration
  const handleSaveSyncConfig = async (updated: Partial<SyncConfig>) => {
    const res = await authFetch("/api/sync/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(
        data?.error ||
          (isRtl
            ? "فشل تحديث إعدادات مزامنة MongoDB."
            : "Failed to update MongoDB sync settings."),
      );
    }
    await fetchSyncStatus();
    showToast(
      isRtl
        ? "تم تحديث إعدادات مزامنة MongoDB."
        : "MongoDB sync configuration updated.",
      "success",
    );
  };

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
        fetchSyncStatus();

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
        fetchSyncStatus();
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
  const handleExportCsv = () => {
    window.location.href = "/api/import-export/export-csv";
    showToast(
      isRtl
        ? "جاري تصدير جميع السجلات والمهام كملف CSV..."
        : "Exporting all 28-field records to CSV...",
      "info",
    );
  };

  // Reset all sub-page states when navigating from the top bar
  const handleSelectPrimaryTab = (tab: ActiveTab) => {
    setDetailEmployee(null);
    setEditingEmployee(undefined);
    setCustodyEmployee(null);
    setCardEmployee(null);
    setIsSyncPageOpen(false);
    setIsImportPageOpen(false);
    setActiveTab(tab);
  };

  // Compute active navigation indicator
  const computedActiveTab: ActiveTab = isSyncPageOpen
    ? "sync-settings"
    : isImportPageOpen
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
      <DesktopTitleBar
        syncConfig={syncConfig}
        isOfflineMode={isOfflineMode}
        onToggleOffline={handleToggleOffline}
        onTriggerSync={handleTriggerSync}
        onOpenSyncSettings={() => {
          setIsSyncPageOpen(true);
          setIsImportPageOpen(false);
          setDetailEmployee(null);
          setEditingEmployee(undefined);
          setCustodyEmployee(null);
          setCardEmployee(null);
        }}
        isSyncing={isSyncing}
      />

      {/* Top Navigation Bar adhering to Top Bar Contract */}
      <Navigation
        activeTab={computedActiveTab}
        onSelectTab={handleSelectPrimaryTab}
        onOpenCreateEmployee={() => {
          setEditingEmployee(null); // null = Create Mode
          setDetailEmployee(null);
          setCustodyEmployee(null);
          setCardEmployee(null);
          setIsSyncPageOpen(false);
          setIsImportPageOpen(false);
        }}
        onOpenVerify={() => {
          setVerifyTarget(null);
          handleSelectPrimaryTab("verify");
        }}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full">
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
        ) : isSyncPageOpen ? (
          /* 5. Full Hybrid Sync Configuration Page */
          <SyncSettingsPage
            syncConfig={syncConfig}
            onBack={() => setIsSyncPageOpen(false)}
            onSaveConfig={handleSaveSyncConfig}
            onTriggerSync={handleTriggerSync}
            isSyncing={isSyncing}
          />
        ) : isImportPageOpen ? (
          /* 6. Full CSV Bulk Import & Schema Mapping Page */
          <ImportExportPage
            onBack={() => setIsImportPageOpen(false)}
            onImportComplete={() => {
              fetchEmployees();
              fetchSyncStatus();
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
                isLoading={isLoading}
                onViewEmployee={setDetailEmployee}
                onEditEmployee={setEditingEmployee}
                onDeleteEmployee={setEmployeeToDelete}
                onPrintCard={setCardEmployee}
                onManageAssets={setCustodyEmployee}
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

            {activeTab === "salaries" && <SalaryView employees={employees} />}

            {activeTab === "audit" && <AuditLogView />}

            {activeTab === "users" && <UsersPage />}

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
