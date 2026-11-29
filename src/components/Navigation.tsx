import React from "react";
import { IqraLogo } from "./IqraLogo.js";
import {
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  Building2,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  Package,
  QrCode,
  ScanQrCode,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";

export type ActiveTab =
  | "employees"
  | "assets"
  | "attendance"
  | "vacations"
  | "salaries"
  | "department-payroll"
  | "audit"
  | "reports"
  | "verify"
  | "employee-detail"
  | "employee-form"
  | "employee-custody"
  | "employee-card"
  | "import-csv"
  | "users"
  | "organization";

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCreateEmployee: () => void;
  onOpenVerify: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  onOpenCreateEmployee,
  onOpenVerify,
}) => {
  const { can } = useAuth();
  const { t } = useLanguage();

  const navItems: { id: ActiveTab; label: string; icon: LucideIcon }[] = [
    { id: "employees", label: t("nav.employees"), icon: Users },
    { id: "assets", label: t("nav.assets"), icon: Package },
    { id: "attendance", label: t("nav.attendance"), icon: CalendarDays },
    ...(can("attendance:manage")
      ? [
          {
            id: "vacations" as ActiveTab,
            label: t("nav.vacations", "Vacations"),
            icon: BriefcaseBusiness,
          },
        ]
      : []),
    { id: "salaries", label: t("nav.salaries"), icon: Banknote },
    ...(can("employees:read")
      ? [
          {
            id: "reports" as ActiveTab,
            label: t("nav.reports"),
            icon: FileText,
          },
        ]
      : []),
    ...(can("department_payroll:manage") || can("salary:write")
      ? [
          {
            id: "department-payroll" as ActiveTab,
            label: t("nav.department_payroll", "Department payroll"),
            icon: FileSpreadsheet,
          },
        ]
      : []),
    { id: "audit", label: t("nav.audit"), icon: ClipboardList },
    { id: "verify", label: t("nav.verify"), icon: ScanQrCode },
  ];
  if (can("users:manage")) {
    navItems.push({
      id: "organization",
      label: t("nav.organization"),
      icon: Building2,
    });
    navItems.push({
      id: "users",
      label: t("nav.users", "Users"),
      icon: UserCog,
    });
  }

  // Map subpages to their primary parent tab for highlighting
  const currentPrimaryTab =
    activeTab === "employee-detail" ||
    activeTab === "employee-form" ||
    activeTab === "employee-card" ||
    activeTab === "import-csv"
      ? "employees"
      : activeTab === "employee-custody"
        ? "assets"
        : activeTab;

  return (
    <aside className="flex h-full w-16 shrink-0 flex-col border-e border-slate-200 bg-white transition-[width] dark:border-slate-800 dark:bg-slate-900 sm:w-60">
      <div className="flex min-h-16 items-center justify-center border-b border-slate-200 px-2 dark:border-slate-800 sm:justify-start sm:px-4">
        <IqraLogo
          size="sm"
          showWordmark={false}
          className="[&>img]:w-8 sm:hidden"
        />
        <IqraLogo size="sm" showWordmark={true} className="hidden sm:flex" />
      </div>
      <nav
        aria-label={t("nav.navigation", "Main navigation")}
        className="flex-1 space-y-1 overflow-y-auto p-2 sm:p-3"
      >
        {navItems.map((item) => {
          const isActive = currentPrimaryTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              type="button"
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-10 w-full items-center justify-center gap-3 rounded-lg px-2 text-start text-sm font-medium transition-colors sm:justify-start sm:px-3 ${
                isActive
                  ? "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-400"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="hidden truncate sm:inline">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
