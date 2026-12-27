import { useCallback, useMemo } from "react";
import type { MouseEvent } from "react";
import {
  Banknote,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Package,
  ScanQrCode,
  Sparkles,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import type { ActiveTab } from "../types.js";

type NavigationItem = {
  id: ActiveTab;
  label: string;
  icon: LucideIcon;
};

interface UseNavigationOptions {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function useNavigation({
  activeTab,
  onSelectTab,
}: UseNavigationOptions) {
  const { can } = useAuth();
  const { t } = useLanguage();
  const navItems = useMemo<NavigationItem[]>(
    () => [
      { id: "employees", label: t("nav.employees"), icon: Users },
      ...(can("assets:manage")
        ? [{ id: "assets" as ActiveTab, label: t("nav.assets"), icon: Package }]
        : []),
      ...(can("attendance:manage")
        ? [{ id: "attendance" as ActiveTab, label: t("nav.attendance"), icon: CalendarDays }]
        : []),
      ...(can("attendance:manage")
        ? [
            {
              id: "vacations" as ActiveTab,
              label: t("nav.vacations", "Vacations"),
              icon: BriefcaseBusiness,
            },
          ]
        : []),
      ...(can("salary:read_sensitive") || can("salary:write")
        ? [{ id: "salaries" as ActiveTab, label: t("nav.salaries"), icon: Banknote }]
        : []),
      ...(can("employees:read")
        ? [
            {
              id: "reports" as ActiveTab,
              label: t("nav.reports"),
              icon: FileText,
            },
          ]
        : []),
      ...(can("employees:write")
        ? [{ id: "clearances" as ActiveTab, label: t("nav.clearances"), icon: FileCheck2 }]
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
      ...(can("audit:read")
        ? [{ id: "audit" as ActiveTab, label: t("nav.audit"), icon: ClipboardList }]
        : []),
      { id: "verify", label: t("nav.verify"), icon: ScanQrCode },
      ...(can("users:manage")
        ? [
            {
              id: "organization" as ActiveTab,
              label: t("nav.organization"),
              icon: Building2,
            },
            {
              id: "users" as ActiveTab,
              label: t("nav.users", "Users"),
              icon: UserCog,
            },
          ]
        : []),
      { id: "whats-new", label: t("nav.whats_new"), icon: Sparkles },
    ],
    [can, t],
  );
  const currentPrimaryTab =
    activeTab === "employee-detail" ||
    activeTab === "employee-form" ||
    activeTab === "employee-card" ||
    activeTab === "import-csv"
      ? "employees"
      : activeTab === "employee-custody"
        ? "assets"
        : activeTab;
  const handleSelectNavItem = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const selectedItem = navItems.find(
        (item) => item.id === event.currentTarget.dataset.tab,
      );
      if (selectedItem) onSelectTab(selectedItem.id);
    },
    [navItems, onSelectTab],
  );

  return {
    navItems,
    currentPrimaryTab,
    navigationLabel: t("nav.navigation", "Main navigation"),
    handleSelectNavItem,
  };
}
