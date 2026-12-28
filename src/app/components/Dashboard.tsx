import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import { DesktopTitleBar } from "./DesktopTitleBar.js";
import { Navigation } from "./Navigation.js";
import { EmployeeTable } from "../../employees/components/EmployeeTable.js";
import { EmployeeDetailPage } from "../../employees/components/EmployeeDetailPage.js";
import { EmployeeFormPage } from "../../employees/components/EmployeeFormPage.js";
import { EmployeeCustodyPage } from "../../employees/components/EmployeeCustodyPage.js";
import { EmployeeIdCardPage } from "../../employees/components/EmployeeIdCardPage.js";
import { QrVerificationPage } from "../../verification/components/QrVerificationPage.js";
import { CustodyAssetView } from "../../assets/components/CustodyAssetView.js";
import { AttendanceView } from "../../attendance/components/AttendanceView.js";
import { VacationView } from "../../vacations/components/VacationView.js";
import { SalaryView } from "../../payroll/components/SalaryView.js";
import { DepartmentPayrollView } from "../../payroll/components/DepartmentPayrollView.js";
import { AuditLogView } from "../../audit/components/AuditLogView.js";
import { ReportsPage } from "../../reports/components/ReportsPage.js";
import { ImportExportPage } from "../../import-export/components/ImportExportPage.js";
import { UsersPage } from "../../users/components/UsersPage.js";
import { OrganizationPage } from "../../organization/components/OrganizationPage.js";
import { WhatsNewPage } from "../../updates/components/WhatsNewPage.js";
import { ConfirmDialog } from "../../shared/components/ConfirmDialog.js";
import { ClearanceFormModal } from "../../clearances/components/ClearanceFormModal.js";
import { ClearancesPage } from "../../clearances/components/ClearancesPage.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useDashboard } from "../hooks/useDashboard.js";

export const Dashboard: React.FC = () => {
  const { isRtl } = useLanguage();
  const {
    user,
    activeTab,
    computedActiveTab,
    mainContentRef,
    employees,
    organizationNodes,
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
    setClearanceCreateEmployee,
    setEmployeeToDelete,
    handleSaveEmployee,
    executeDeleteEmployee,
    handleExportCsv,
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
  } = useDashboard();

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
              onBack={backFromDetail}
              onEdit={editEmployeeFromDetail}
              onPrintCard={openCardFromDetail}
              onManageAssets={openAssetsFromDetail}
            />
          ) : editingEmployee !== undefined ? (
            /* 2. Full Employee Create / Edit Page */
            <EmployeeFormPage
              employee={editingEmployee}
              onBack={backFromEmployeeForm}
              onSave={handleSaveEmployee}
              organizationNodes={organizationNodes}
            />
          ) : custodyEmployee ? (
            /* 3. Full Custody Assets Management Page for Employee */
            <EmployeeCustodyPage
              employee={custodyEmployee}
              onBack={backFromCustody}
              onAssetUpdated={refreshEmployees}
            />
          ) : cardEmployee ? (
            /* 4. Full Printable Employee ID Card Studio Page */
            <EmployeeIdCardPage
              employee={cardEmployee}
              onBack={backFromCard}
              onOpenVerify={openVerificationFromCard}
            />
          ) : isImportPageOpen ? (
            /* 5. Full CSV Bulk Import & Schema Mapping Page */
            <ImportExportPage
              onBack={backFromImport}
              onImportComplete={handleImportComplete}
            />
          ) : (
            /* ======================================================== */
            /* STANDARD DIRECTORY & METRIC VIEWS                        */
            /* ======================================================== */
            <>
              {activeTab === "employees" && (
                <EmployeeTable
                  employees={employees}
                  organizationNodes={organizationNodes}
                  managers={organizationManagers}
                  isLoading={isLoading}
                  onViewEmployee={setDetailEmployee}
                  onEditEmployee={setEditingEmployee}
                  onDeleteEmployee={setEmployeeToDelete}
                  onRefresh={refreshEmployees}
                  onPrintCard={setCardEmployee}
                  onManageAssets={setCustodyEmployee}
                  onAddEmployee={openCreateEmployee}
                  onOpenImportModal={openImportPage}
                  onCreateClearance={setClearanceCreateEmployee}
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
                  onEmployeesUpdated={refreshEmployees}
                />
              )}

              {activeTab === "salaries" && <SalaryView employees={employees} />}

              {activeTab === "department-payroll" && <DepartmentPayrollView />}

              {activeTab === "audit" && <AuditLogView />}

              {activeTab === "reports" && <ReportsPage />}

              {activeTab === "clearances" && (
                <ClearancesPage user={user} focusId={clearanceFocusId} />
              )}

              {activeTab === "users" && (
                <UsersPage
                  employees={employees}
                  organizationNodes={organizationNodes}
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
                  onBack={backFromVerification}
                />
              )}

              {activeTab === "whats-new" && <WhatsNewPage />}
            </>
          )}
        </main>
      </div>

      {clearanceCreateEmployee && (
        <ClearanceFormModal
          employee={clearanceCreateEmployee}
          user={user}
          onClose={closeClearanceModal}
          onCreated={handleClearanceCreated}
        />
      )}

      {/* ======================================================== */}
      {/* CUSTOM THEMED CONFIRMATION MODALS (Kept & Themed)         */}
      {/* ======================================================== */}
      <ConfirmDialog
        isOpen={Boolean(employeeToDelete)}
        variant="danger"
        title={getTranslation("ui.inline.confirm_employee_deletion", isRtl ? "ar" : "en")}
        message={getTranslation(
          "ui.inline.confirm_delete_employee",
          isRtl ? "ar" : "en",
        )
          .replace("{name}", employeeToDelete?.fullName ?? "")
          .replace("{id}", employeeToDelete?.id ?? "")}
        confirmLabel={getTranslation("ui.inline.delete_record", isRtl ? "ar" : "en")}
        cancelLabel={getTranslation("ui.inline.cancel", isRtl ? "ar" : "en")}
        onConfirm={executeDeleteEmployee}
        onCancel={cancelDeleteEmployee}
      />
    </div>
  );
};
