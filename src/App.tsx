import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { LanguageProvider, useLanguage } from './context/LanguageContext.js';
import { DesktopTitleBar } from './components/DesktopTitleBar.js';
import { Navigation, ActiveTab } from './components/Navigation.js';
import { EmployeeTable } from './components/EmployeeTable.js';
import { EmployeeDetailModal } from './components/EmployeeDetailModal.js';
import { EmployeeFormModal } from './components/EmployeeFormModal.js';
import { EmployeeIdCardModal } from './components/EmployeeIdCardModal.js';
import { QrVerificationModal } from './components/QrVerificationModal.js';
import { CustodyAssetModal } from './components/CustodyAssetModal.js';
import { CustodyAssetView } from './components/CustodyAssetView.js';
import { AttendanceView } from './components/AttendanceView.js';
import { SalaryView } from './components/SalaryView.js';
import { AuditLogView } from './components/AuditLogView.js';
import { SyncSettingsModal } from './components/SyncSettingsModal.js';
import { ImportExportModal } from './components/ImportExportModal.js';
import { Employee, SyncConfig } from './types/index.js';

function Dashboard() {
  const { authFetch, user } = useAuth();
  const { t, isRtl } = useLanguage();
  const [activeTab, setActiveTab] = useState<ActiveTab>('employees');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [syncConfig, setSyncConfig] = useState<SyncConfig | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Modals state
  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null | undefined>(undefined); // null = create new, undefined = closed
  const [custodyEmployee, setCustodyEmployee] = useState<Employee | null>(null);
  const [cardEmployee, setCardEmployee] = useState<Employee | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<{ empId: string; token: string } | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState<boolean>(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);

  // Toast / notification
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchEmployees = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/employees');
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.employees || []);
      }
    } catch (err) {
      console.error('Failed to load employees:', err);
      showToast(isRtl ? 'تعذر جلب الموظفين عبر الشبكة. يتم استخدام النسخة المحلية.' : 'Network error loading employees. Using offline cache.', 'info');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSyncStatus = async () => {
    try {
      const res = await authFetch('/api/sync/status');
      if (res.ok) {
        const data = await res.json();
        setSyncConfig(data);
      }
    } catch (err) {
      console.error('Failed to fetch sync status:', err);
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
      showToast(isRtl ? 'تم التحويل لوضع عدم الاتصال. تحفظ التعديلات في SQLite محلياً.' : 'Switched to Offline Mode. Changes will queue locally in SQLite.', 'info');
    } else {
      showToast(isRtl ? 'تم الاتصال بالإنترنت والمزامنة مع خوادم MongoDB السحابية.' : 'Switched to Online Mode. Connected to remote MongoDB Cloud Replica.', 'success');
      handleTriggerSync();
    }
  };

  // Trigger Sync with MongoDB
  const handleTriggerSync = async () => {
    if (isOfflineMode) {
      showToast(isRtl ? 'لا يمكن المزامنة في وضع عدم الاتصال.' : 'Cannot sync while in Offline Mode.', 'error');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await authFetch('/api/sync/trigger', { method: 'POST' });
      if (res.ok) {
        showToast(isRtl ? 'اكتملت مزامنة SQLite و MongoDB السحابية بنجاح.' : 'Bidirectional SQLite & MongoDB synchronization completed.', 'success');
        fetchEmployees();
        fetchSyncStatus();
      }
    } catch (err) {
      showToast(isRtl ? 'خطأ في عملية المزامنة.' : 'Sync request error.', 'error');
    } finally {
      setTimeout(() => setIsSyncing(false), 900);
    }
  };

  // Save Sync Configuration
  const handleSaveSyncConfig = async (updated: Partial<SyncConfig>) => {
    const res = await authFetch('/api/sync/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (res.ok) {
      fetchSyncStatus();
      showToast(isRtl ? 'تم تحديث إعدادات مزامنة MongoDB.' : 'MongoDB sync configuration updated.', 'success');
    }
  };

  // Save / Update Employee
  const handleSaveEmployee = async (formData: Partial<Employee>, andOpenAssets = false): Promise<boolean> => {
    try {
      const isEdit = Boolean(editingEmployee);
      const url = isEdit ? `/api/employees/${editingEmployee!.id}` : '/api/employees';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        const data = await res.json();
        showToast(
          isEdit 
            ? (isRtl ? 'تم تحديث بيانات الموظف بنجاح.' : 'Employee record updated successfully.') 
            : (isRtl ? 'تم تسجيل وتشفير الموظف الجديد بنجاح.' : 'New employee created & encrypted.'),
          'success'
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
      console.error('Save error:', err);
      return false;
    }
  };

  // Delete Employee
  const handleDeleteEmployee = async (employee: Employee) => {
    if (!window.confirm(`${t('action.confirm_delete')}: ${employee.fullName} (${employee.id})?`)) {
      return;
    }

    try {
      const res = await authFetch(`/api/employees/${employee.id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(isRtl ? `تم حذف سجل الموظف ${employee.id}.` : `Employee ${employee.id} deleted.`, 'info');
        fetchEmployees();
        fetchSyncStatus();
      } else {
        showToast(isRtl ? 'فشل حذف الموظف.' : 'Failed to delete employee.', 'error');
      }
    } catch (err) {
      showToast('Network error.', 'error');
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    window.location.href = '/api/import-export/export-csv';
    showToast(isRtl ? 'جاري تصدير جميع السجلات والمهام كملف CSV...' : 'Exporting all 28-field records to CSV...', 'info');
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-12 ${isRtl ? 'left-6' : 'right-6'} z-50 px-4 py-2.5 rounded-lg border shadow-xl text-xs flex items-center gap-2 animate-in slide-in-from-top-2 ${
          notification.type === 'success' 
            ? 'bg-cyan-950/90 border-cyan-500 text-cyan-200' 
            : notification.type === 'info'
            ? 'bg-slate-900 border-slate-700 text-slate-200'
            : 'bg-rose-950/90 border-rose-500 text-rose-200'
        }`}>
          <span>{notification.message}</span>
        </div>
      )}

      {/* Desktop Window Title Bar */}
      <DesktopTitleBar
        syncConfig={syncConfig}
        isOfflineMode={isOfflineMode}
        onToggleOffline={handleToggleOffline}
        onTriggerSync={handleTriggerSync}
        onOpenSyncSettings={() => setIsSyncModalOpen(true)}
        isSyncing={isSyncing}
      />

      {/* Top Navigation Bar adhering to Top Bar Contract */}
      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCreateEmployee={() => setEditingEmployee(null)}
        onOpenVerifyModal={() => {
          setVerifyTarget(null);
          setIsVerifyModalOpen(true);
        }}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full">
        {activeTab === 'employees' && (
          <EmployeeTable
            employees={employees}
            isLoading={isLoading}
            onViewEmployee={setDetailEmployee}
            onEditEmployee={setEditingEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            onPrintCard={setCardEmployee}
            onManageAssets={setCustodyEmployee}
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onExportCsv={handleExportCsv}
          />
        )}

        {activeTab === 'assets' && (
          <CustodyAssetView
            employees={employees}
            onOpenManageEmployeeAssets={setCustodyEmployee}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceView employees={employees} />
        )}

        {activeTab === 'salaries' && (
          <SalaryView employees={employees} />
        )}

        {activeTab === 'audit' && (
          <AuditLogView />
        )}

        {activeTab === 'verify' && (
          <div className="max-w-2xl mx-auto py-6">
            <QrVerificationModal
              employees={employees}
              onClose={() => setActiveTab('employees')}
            />
          </div>
        )}
      </main>

      {/* MODALS */}
      {/* 1. Full 28-field Employee Detail with Job Duties and Custody Link */}
      {detailEmployee && (
        <EmployeeDetailModal
          employee={detailEmployee}
          onClose={() => setDetailEmployee(null)}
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
      )}

      {/* 2. Employee Create / Edit Modal (With Job Duties & Custody Action Prompt) */}
      {editingEmployee !== undefined && (
        <EmployeeFormModal
          employee={editingEmployee}
          onClose={() => setEditingEmployee(undefined)}
          onSave={handleSaveEmployee}
        />
      )}

      {/* 3. Employee Custody Assets Modal (Add, Edit, Specs, Serial, Warranty, Handover Receipt) */}
      {custodyEmployee && (
        <CustodyAssetModal
          employee={custodyEmployee}
          onClose={() => setCustodyEmployee(null)}
          onAssetUpdated={fetchEmployees}
        />
      )}

      {/* 4. Printable Employee ID Card Modal with QR */}
      {cardEmployee && (
        <EmployeeIdCardModal
          employee={cardEmployee}
          onClose={() => setCardEmployee(null)}
          onOpenVerify={(empId, token) => {
            setCardEmployee(null);
            setVerifyTarget({ empId, token });
            setIsVerifyModalOpen(true);
          }}
        />
      )}

      {/* 5. Instant QR Validator Modal */}
      {isVerifyModalOpen && (
        <QrVerificationModal
          initialEmpId={verifyTarget?.empId}
          initialToken={verifyTarget?.token}
          employees={employees}
          onClose={() => {
            setIsVerifyModalOpen(false);
            setVerifyTarget(null);
          }}
        />
      )}

      {/* 6. Sync Settings Modal (MongoDB + SQLite) */}
      {isSyncModalOpen && (
        <SyncSettingsModal
          syncConfig={syncConfig}
          onClose={() => setIsSyncModalOpen(false)}
          onSaveConfig={handleSaveSyncConfig}
          onTriggerSync={handleTriggerSync}
          isSyncing={isSyncing}
        />
      )}

      {/* 7. Bulk CSV Importer (All 28 Fields + Job Duties) */}
      {isImportModalOpen && (
        <ImportExportModal
          onClose={() => setIsImportModalOpen(false)}
          onImportComplete={() => {
            fetchEmployees();
            fetchSyncStatus();
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    </LanguageProvider>
  );
}
