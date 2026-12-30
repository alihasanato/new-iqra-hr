import { useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import type {
  Employee,
  OrganizationManager,
  OrganizationNode,
} from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import {
  flattenOrganizationNodes,
  getDescendantOrganizationNodeIds,
} from "../../utils/organizationTree.js";

export interface EmployeeTableProps {
  employees: Employee[];
  isLoading: boolean;
  onViewEmployee: (employee: Employee) => void;
  onEditEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employee: Employee) => void;
  onPrintCard: (employee: Employee) => void;
  onManageAssets: (employee: Employee) => void;
  onAddEmployee: () => void;
  onOpenImportModal: () => void;
  onCreateClearance: (employee: Employee) => void;
  onExportCsv: () => void;
  onRefresh?: () => void;
  organizationNodes?: OrganizationNode[];
  managers?: OrganizationManager[];
}

export type EmployeeColumn =
  | "id"
  | "fullName"
  | "officeProject"
  | "orgEmail"
  | "phone"
  | "jobTitle"
  | "section"
  | "workingPlace"
  | "officeLocation"
  | "employmentType"
  | "baseSalary"
  | "workingStartDate"
  | "status";

interface EmployeeSort {
  column: EmployeeColumn;
  direction: "asc" | "desc";
}

export const defaultEmployeeColumns: EmployeeColumn[] = [
  "id",
  "fullName",
  "phone",
  "officeProject",
];

export const employeeColumns: { id: EmployeeColumn; label: string }[] = [
  { id: "id", label: "field.id" },
  { id: "fullName", label: "field.fullName" },
  { id: "officeProject", label: "field.officeProject" },
  { id: "orgEmail", label: "field.orgEmail" },
  { id: "phone", label: "field.phone" },
  { id: "jobTitle", label: "field.jobTitle" },
  { id: "section", label: "field.section" },
  { id: "workingPlace", label: "field.workingPlace" },
  { id: "officeLocation", label: "field.officeLocation" },
  { id: "employmentType", label: "field.employmentType" },
  { id: "baseSalary", label: "field.baseSalary" },
  { id: "workingStartDate", label: "field.workingStartDate" },
  { id: "status", label: "field.status" },
];

type EmployeeTableHookOptions = Pick<
  EmployeeTableProps,
  | "employees"
  | "isLoading"
  | "organizationNodes"
  | "managers"
  | "onRefresh"
  | "onViewEmployee"
  | "onEditEmployee"
  | "onDeleteEmployee"
  | "onPrintCard"
  | "onManageAssets"
  | "onCreateClearance"
>;

export function useEmployeeTable({
  employees,
  isLoading,
  organizationNodes = [],
  managers = [],
  onRefresh,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onPrintCard,
  onManageAssets,
  onCreateClearance,
}: EmployeeTableHookOptions) {
  const { canViewSalary, authFetch } = useAuth();
  const { t, isRtl } = useLanguage();
  const [searchTerm, setSearchTerm] = usePersistentState(
    "iqra_hr.employees.search",
    "",
  );
  const [selectedOrganizationNodes, setSelectedOrganizationNodes] =
    usePersistentState<string[]>("iqra_hr.employees.organizationNodes.v1", []);
  const [selectedRegions, setSelectedRegions] = usePersistentState<string[]>(
    "iqra_hr.employees.regions.v1",
    [],
  );
  const [selectedPrograms, setSelectedPrograms] = usePersistentState<string[]>(
    "iqra_hr.employees.programs.v1",
    [],
  );
  const [selectedProjects, setSelectedProjects] = usePersistentState<string[]>(
    "iqra_hr.employees.projects.v1",
    [],
  );
  const [selectedPortfolios, setSelectedPortfolios] =
    usePersistentState<string[]>("iqra_hr.employees.portfolios.v1", []);
  const [selectedType, setSelectedType] = usePersistentState(
    "iqra_hr.employees.type",
    "ALL",
  );
  const [selectedStatus, setSelectedStatus] = usePersistentState(
    "iqra_hr.employees.status",
    "ALL",
  );
  const [selectedManager, setSelectedManager] = usePersistentState(
    "iqra_hr.employees.manager",
    "ALL",
  );
  const [managerFilter, setManagerFilter] = usePersistentState(
    "iqra_hr.employees.managerFilter",
    "ALL",
  );
  const [departureTarget, setDepartureTarget] = useState<Employee | null>(null);
  const [departureDate, setDepartureDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [departureSaving, setDepartureSaving] = useState(false);
  const [departureError, setDepartureError] = useState("");
  const [pageSize, setPageSize] = usePersistentState(
    "iqra_hr.employees.pageSize",
    25,
  );
  const [selectedColumns, setSelectedColumns] = usePersistentState<
    EmployeeColumn[]
  >("iqra_hr.employees.columns.v2", defaultEmployeeColumns);
  const [sort, setSort] = usePersistentState<EmployeeSort>(
    "iqra_hr.employees.sort",
    { column: "id", direction: "asc" },
  );

  const visibleColumns = selectedColumns.filter((column) =>
    employeeColumns.some((item) => item.id === column),
  );
  const displayedColumns = visibleColumns.length
    ? visibleColumns
    : defaultEmployeeColumns;
  const flatOrganizationNodes = flattenOrganizationNodes(organizationNodes);
  const managerIds = new Set(
    flatOrganizationNodes
      .map((option) => option.node.managerId)
      .filter((id): id is string => Boolean(id)),
  );
  const managerOptions = managers.filter((manager) =>
    managerIds.has(manager.id),
  );
  const organizationOptions = flatOrganizationNodes.map((option) => ({
    value: option.id,
    label: option.label,
  }));
  const getLevelOptions = (level: OrganizationNode["level"]) => {
    const names = new Set<string>();
    return flatOrganizationNodes
      .filter(({ node }) => node.level === level)
      .map(({ node }) => node.name.trim())
      .filter((name) => {
        if (!name || names.has(name)) return false;
        names.add(name);
        return true;
      })
      .map((name) => ({ value: name, label: name }))
      .sort((first, second) =>
        first.label.localeCompare(second.label, isRtl ? "ar" : "en"),
      );
  };
  const organizationLevelOptions = {
    regions: getLevelOptions("area"),
    programs: getLevelOptions("program"),
    projects: getLevelOptions("project"),
    portfolios: getLevelOptions("portfolio"),
  };
  const selectedOrganizationNodeIds = getDescendantOrganizationNodeIds(
    organizationNodes,
    selectedOrganizationNodes,
  );
  const organizationPathsByNodeId = new Map(
    flatOrganizationNodes.map((option) => [option.id, option.path]),
  );
  const organizationNodesByManager = new Map<string, Set<string>>();
  for (const manager of managerOptions) {
    const managedNodeIds = flatOrganizationNodes
      .filter((option) => option.node.managerId === manager.id)
      .map((option) => option.id);
    organizationNodesByManager.set(
      manager.id,
      getDescendantOrganizationNodeIds(organizationNodes, managedNodeIds),
    );
  }
  const matchesOrganizationLevel = (
    employee: Employee,
    level: OrganizationNode["level"],
    selectedNames: string[],
  ) => {
    if (selectedNames.length === 0) return true;
    return Boolean(
      organizationPathsByNodeId
        .get(employee.organizationNodeId ?? "")
        ?.some(
          (node) =>
            node.level === level && selectedNames.includes(node.name.trim()),
        ),
    );
  };
  const filteredEmployees = employees.filter((emp) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      emp.fullName.toLowerCase().includes(query) ||
      emp.id.toLowerCase().includes(query) ||
      emp.jobTitle.toLowerCase().includes(query) ||
      emp.section.toLowerCase().includes(query) ||
      (emp.orgEmail || "").toLowerCase().includes(query) ||
      (emp.phone || "").toLowerCase().includes(query) ||
      (emp.officeProject || "").toLowerCase().includes(query) ||
      (emp.workingPlace || "").toLowerCase().includes(query) ||
      (emp.jobDuties && emp.jobDuties.toLowerCase().includes(query)) ||
      (emp.skills && emp.skills.toLowerCase().includes(query));
    const matchesType =
      selectedType === "ALL" || emp.employmentType === selectedType;
    const matchesStatus =
      selectedStatus === "ALL" || emp.status === selectedStatus;
    const matchesOrganization =
      selectedOrganizationNodes.length === 0 ||
      selectedOrganizationNodeIds.has(emp.organizationNodeId ?? "");
    const matchesRegion = matchesOrganizationLevel(emp, "area", selectedRegions);
    const matchesProgram = matchesOrganizationLevel(
      emp,
      "program",
      selectedPrograms,
    );
    const matchesProject = matchesOrganizationLevel(
      emp,
      "project",
      selectedProjects,
    );
    const matchesPortfolio = matchesOrganizationLevel(
      emp,
      "portfolio",
      selectedPortfolios,
    );
    const matchesManager =
      selectedManager === "ALL" ||
      Boolean(
        emp.organizationNodeId &&
          organizationNodesByManager
            .get(selectedManager)
            ?.has(emp.organizationNodeId),
      );
    const matchesManagerFlag =
      managerFilter === "ALL" ||
      (managerFilter === "MANAGER"
        ? Boolean(emp.isManager)
        : !Boolean(emp.isManager));

    return (
      matchesSearch &&
      matchesType &&
      matchesStatus &&
      matchesOrganization &&
      matchesRegion &&
      matchesProgram &&
      matchesProject &&
      matchesPortfolio &&
      matchesManager &&
      matchesManagerFlag
    );
  });
  const sortedEmployees = [...filteredEmployees].sort((a, b) => {
    const first = String(a[sort.column] ?? "");
    const second = String(b[sort.column] ?? "");
    const comparison = first.localeCompare(second, undefined, {
      numeric: true,
      sensitivity: "base",
    });
    return sort.direction === "asc" ? comparison : -comparison;
  });
  const toggleSort = (column: EmployeeColumn) => {
    setSort((current) => ({
      column,
      direction:
        current.column === column && current.direction === "asc"
          ? "desc"
          : "asc",
    }));
  };
  const filterChangeHandlers = {
    organization: (values: string[]) => setSelectedOrganizationNodes(values),
    regions: (values: string[]) => setSelectedRegions(values),
    programs: (values: string[]) => setSelectedPrograms(values),
    projects: (values: string[]) => setSelectedProjects(values),
    portfolios: (values: string[]) => setSelectedPortfolios(values),
  };
  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) =>
    setSearchTerm(event.currentTarget.value);
  const handleFilterChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const value = event.currentTarget.value;
    switch (event.currentTarget.dataset.filter) {
      case "manager":
        setSelectedManager(value);
        break;
      case "manager-status":
        setManagerFilter(value);
        break;
      case "employment-type":
        setSelectedType(value);
        break;
      case "employee-status":
        setSelectedStatus(value);
        break;
      case "departure-date":
        setDepartureDate(value);
        break;
    }
  };
  const handleColumnToggle = (event: ChangeEvent<HTMLInputElement>) => {
    const column = event.currentTarget.dataset.column as EmployeeColumn;
    const checked = event.currentTarget.checked;
    if (!employeeColumns.some((item) => item.id === column)) return;
    setSelectedColumns((current) => {
      const selected = current.filter((item) =>
        employeeColumns.some((available) => available.id === item),
      );
      if (checked) {
        return selected.includes(column) ? selected : [...selected, column];
      }
      return selected.length > 1
        ? selected.filter((item) => item !== column)
        : selected;
    });
  };
  const handleResetColumns = () => setSelectedColumns(defaultEmployeeColumns);
  const handleCancelDeparture = () => setDepartureTarget(null);
  const handleSortClick = (event: MouseEvent<HTMLButtonElement>) => {
    const column = event.currentTarget.dataset.sortColumn as EmployeeColumn;
    if (employeeColumns.some((item) => item.id === column)) toggleSort(column);
  };
  const handleEmployeeAction = (event: MouseEvent<HTMLButtonElement>) => {
    const employee = employees.find(
      (item) => item.id === event.currentTarget.dataset.employeeId,
    );
    const action = event.currentTarget.dataset.employeeAction;
    if (!employee) return;
    switch (action) {
      case "assets":
        onManageAssets(employee);
        break;
      case "view":
        onViewEmployee(employee);
        break;
      case "card":
        onPrintCard(employee);
        break;
      case "edit":
        onEditEmployee(employee);
        break;
      case "departure":
        setDepartureError("");
        setDepartureTarget(employee);
        break;
      case "clearance":
        onCreateClearance(employee);
        break;
      case "delete":
        onDeleteEmployee(employee);
        break;
    }
  };
  const hasEmployeeFilters = Boolean(
    searchTerm ||
    selectedType !== "ALL" ||
    selectedStatus !== "ALL" ||
    selectedOrganizationNodes.length > 0 ||
    selectedRegions.length > 0 ||
    selectedPrograms.length > 0 ||
    selectedProjects.length > 0 ||
    selectedPortfolios.length > 0 ||
    selectedManager !== "ALL" ||
    managerFilter !== "ALL",
  );
  const clearEmployeeFilters = () => {
    setSearchTerm("");
    setSelectedType("ALL");
    setSelectedStatus("ALL");
    setSelectedOrganizationNodes([]);
    setSelectedRegions([]);
    setSelectedPrograms([]);
    setSelectedProjects([]);
    setSelectedPortfolios([]);
    setSelectedManager("ALL");
    setManagerFilter("ALL");
  };
  const totalMonthlySalary = filteredEmployees.reduce((sum, emp) => {
    if (
      !canViewSalary ||
      emp.baseSalary.includes("Restricted") ||
      emp.baseSalary.includes("محجوب") ||
      emp.baseSalary.startsWith("••••")
    )
      return sum;
    const amounts = emp.baseSalary.match(/\d[\d,.]*/g);
    if (!amounts?.length) return sum;
    const value = Number(amounts[0].replace(/,/g, ""));
    if (!Number.isFinite(value)) return sum;
    const lower = emp.baseSalary.toLowerCase();
    return (
      sum +
      (lower.includes("year") || lower.includes("سنوي") ? value / 12 : value)
    );
  }, 0);
  const currency =
    filteredEmployees
      .map((emp) => emp.baseSalary.match(/\$|€|£|\b[A-Z]{3}\b/)?.[0])
      .find(Boolean) || "USD";
  const maleCount = filteredEmployees.filter(
    (emp) => emp.gender === "Male",
  ).length;
  const femaleCount = filteredEmployees.filter(
    (emp) => emp.gender === "Female",
  ).length;
  const activeCount = filteredEmployees.filter(
    (emp) => emp.status === "Active",
  ).length;
  const formatMoney = new Intl.NumberFormat(isRtl ? "ar" : "en", {
    style: "currency",
    currency:
      currency === "$"
        ? "USD"
        : currency === "€"
          ? "EUR"
          : currency === "£"
            ? "GBP"
            : currency,
    maximumFractionDigits: 0,
  });

  const markDeparted = async () => {
    if (!departureTarget) return;
    setDepartureSaving(true);
    setDepartureError("");
    try {
      const response = await authFetch(
        `/api/employees/${departureTarget.id}/departure`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ departureDate }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || t("employee.departure_error"));
      setDepartureTarget(null);
      onRefresh?.();
    } catch (error) {
      setDepartureError(
        error instanceof Error ? error.message : t("employee.departure_error"),
      );
    } finally {
      setDepartureSaving(false);
    }
  };
  const { currentPage, setCurrentPage, totalPages, pageItems } = usePagination(
    sortedEmployees,
    pageSize,
    JSON.stringify([
      searchTerm,
      selectedType,
      selectedStatus,
      selectedOrganizationNodes,
      selectedRegions,
      selectedPrograms,
      selectedProjects,
      selectedPortfolios,
      selectedManager,
      managerFilter,
      sort,
    ]),
    "iqra_hr.employees.pagination",
    isLoading,
  );
  const handlePageChange = (page: number) => setCurrentPage(page);
  const handlePageSizeChange = (size: number) => setPageSize(size);

  return {
    searchTerm,
    selectedOrganizationNodes,
    selectedRegions,
    selectedPrograms,
    selectedProjects,
    selectedPortfolios,
    selectedType,
    selectedStatus,
    selectedManager,
    managerFilter,
    departureTarget,
    departureDate,
    departureSaving,
    departureError,
    pageSize,
    sort,
    visibleColumns,
    displayedColumns,
    managerOptions,
    organizationOptions,
    organizationLevelOptions,
    filteredEmployees,
    totalMonthlySalary,
    maleCount,
    femaleCount,
    activeCount,
    formatMoney,
    currentPage,
    handlePageChange,
    totalPages,
    pageItems,
    handlePageSizeChange,
    toggleSort,
    filterChangeHandlers,
    handleSearchChange,
    handleFilterChange,
    handleColumnToggle,
    handleResetColumns,
    handleCancelDeparture,
    handleSortClick,
    handleEmployeeAction,
    hasEmployeeFilters,
    clearEmployeeFilters,
    markDeparted,
  };
}
