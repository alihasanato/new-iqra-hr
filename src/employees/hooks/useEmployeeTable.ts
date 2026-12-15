import { useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import type {
  Employee,
  OrganizationCountry,
  OrganizationManager,
  OrganizationProject,
  OrganizationSubProject,
} from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";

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
  countries?: OrganizationCountry[];
  projects?: OrganizationProject[];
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
  | "countries"
  | "projects"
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
  countries = [],
  projects = [],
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
  const [selectedSection, setSelectedSection] = usePersistentState<string[]>(
    "iqra_hr.employees.sections.v2",
    [],
  );
  const [selectedOfficeProject, setSelectedOfficeProject] = usePersistentState<
    string[]
  >("iqra_hr.employees.officeProjects.v2", []);
  const [selectedType, setSelectedType] = usePersistentState(
    "iqra_hr.employees.type",
    "ALL",
  );
  const [selectedStatus, setSelectedStatus] = usePersistentState(
    "iqra_hr.employees.status",
    "ALL",
  );
  const [selectedCountry, setSelectedCountry] = usePersistentState<string[]>(
    "iqra_hr.employees.countries.v2",
    [],
  );
  const [selectedCity, setSelectedCity] = usePersistentState<string[]>(
    "iqra_hr.employees.cities.v2",
    [],
  );
  const [selectedOffice, setSelectedOffice] = usePersistentState<string[]>(
    "iqra_hr.employees.offices.v2",
    [],
  );
  const [selectedProject, setSelectedProject] = usePersistentState<string[]>(
    "iqra_hr.employees.projects.v2",
    [],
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
  const sections = Array.from(
    new Set(employees.map((employee) => employee.section).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  const allCityEntries = countries.flatMap((country) =>
    country.cities.map((city) => ({
      ...city,
      countryName: country.name,
      countryId: country.id,
    })),
  );
  const officeEntries = allCityEntries.flatMap((city) =>
    city.offices.map((office) => ({
      ...office,
      cityName: city.name,
      cityId: city.id,
      countryName: city.countryName,
    })),
  );
  const collectProjectManagerIds = (
    items: OrganizationSubProject[] = [],
  ): string[] =>
    (items ?? []).flatMap((item) => [
      item.managerId,
      ...collectProjectManagerIds(item.children),
    ]);
  const managerIds = new Set(
    projects.flatMap((project) => [
      project.mainManagerId,
      ...project.cityAssignments.map((assignment) => assignment.managerId),
      ...collectProjectManagerIds(project.subProjects),
    ]),
  );
  const managerOptions = managers.filter((manager) =>
    managerIds.has(manager.id),
  );
  const officeProjectOptions = Array.from(
    new Set(
      employees
        .map((employee) => employee.officeProject.trim())
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  const countryOptions = countries.map((country) => ({
    value: country.id,
    label: country.name,
  }));
  const cityOptions = allCityEntries.map((city) => ({
    value: city.id,
    label: `${city.name} · ${city.countryName}`,
  }));
  const officeOptions = officeEntries.map((office) => ({
    value: office.id,
    label: `${office.name} · ${office.cityName}, ${office.countryName}`,
  }));
  const sectionOptions = sections.map((section) => ({
    value: section,
    label: section,
  }));
  const officeProjectFilterOptions = officeProjectOptions.map(
    (officeProject) => ({ value: officeProject, label: officeProject }),
  );
  const projectOptions = projects.map((project) => ({
    value: project.id,
    label: project.name,
  }));

  const flattenProjectLevels = (
    items: OrganizationSubProject[] = [],
  ): OrganizationSubProject[] =>
    items.flatMap((item) => [
      item,
      ...flattenProjectLevels(item.children ?? []),
    ]);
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
    const matchesSection =
      selectedSection.length === 0 || selectedSection.includes(emp.section);
    const matchesOfficeProject =
      selectedOfficeProject.length === 0 ||
      selectedOfficeProject.includes(emp.officeProject);
    const matchesType =
      selectedType === "ALL" || emp.employmentType === selectedType;
    const matchesStatus =
      selectedStatus === "ALL" || emp.status === selectedStatus;
    const employeeCountry = countries.find(
      (country) =>
        country.id === emp.countryId ||
        (Boolean(emp.country) && country.name === emp.country),
    );
    const employeeCity =
      allCityEntries.find((entry) => entry.id === emp.cityId) ||
      allCityEntries.find(
        (entry) =>
          entry.countryId === employeeCountry?.id &&
          (entry.name === emp.city || entry.name === emp.workingPlace),
      );
    const matchesCountry =
      selectedCountry.length === 0 ||
      selectedCountry.includes(emp.countryId ?? "") ||
      selectedCountry.includes(employeeCountry?.id ?? "");
    const matchesCity =
      selectedCity.length === 0 ||
      selectedCity.includes(emp.cityId ?? "") ||
      selectedCity.includes(employeeCity?.id ?? "");
    const employeeOffice = officeEntries.find(
      (office) =>
        office.id === emp.officeId || office.name === emp.officeLocation,
    );
    const matchesOffice =
      selectedOffice.length === 0 ||
      selectedOffice.includes(emp.officeId ?? "") ||
      selectedOffice.includes(employeeOffice?.id ?? "");
    const matchingProject = projects.find(
      (project) =>
        project.id === emp.projectId || project.name === emp.officeProject,
    );
    const assignedSubProject = matchingProject
      ? flattenProjectLevels(matchingProject.subProjects).find(
          (subProject) => subProject.id === emp.subProjectId,
        )
      : undefined;
    const matchesProject =
      selectedProject.length === 0 ||
      selectedProject.includes(matchingProject?.id ?? "");
    const matchesManager =
      selectedManager === "ALL" ||
      matchingProject?.mainManagerId === selectedManager ||
      assignedSubProject?.managerId === selectedManager ||
      matchingProject?.cityAssignments.some(
        (assignment) =>
          assignment.cityId === employeeCity?.id &&
          assignment.managerId === selectedManager,
      );
    const matchesManagerFlag =
      managerFilter === "ALL" ||
      (managerFilter === "MANAGER"
        ? Boolean(emp.isManager)
        : !Boolean(emp.isManager));

    return (
      matchesSearch &&
      matchesSection &&
      matchesOfficeProject &&
      matchesType &&
      matchesStatus &&
      matchesCountry &&
      matchesCity &&
      matchesOffice &&
      matchesProject &&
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
    country: (values: string[]) => setSelectedCountry(values),
    city: (values: string[]) => setSelectedCity(values),
    office: (values: string[]) => setSelectedOffice(values),
    officeProject: (values: string[]) => setSelectedOfficeProject(values),
    project: (values: string[]) => setSelectedProject(values),
    section: (values: string[]) => setSelectedSection(values),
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
    selectedSection.length > 0 ||
    selectedOfficeProject.length > 0 ||
    selectedType !== "ALL" ||
    selectedStatus !== "ALL" ||
    selectedCountry.length > 0 ||
    selectedCity.length > 0 ||
    selectedOffice.length > 0 ||
    selectedProject.length > 0 ||
    selectedManager !== "ALL" ||
    managerFilter !== "ALL",
  );
  const clearEmployeeFilters = () => {
    setSearchTerm("");
    setSelectedSection([]);
    setSelectedOfficeProject([]);
    setSelectedType("ALL");
    setSelectedStatus("ALL");
    setSelectedCountry([]);
    setSelectedCity([]);
    setSelectedOffice([]);
    setSelectedProject([]);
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
      selectedSection,
      selectedOfficeProject,
      selectedType,
      selectedStatus,
      selectedCountry,
      selectedCity,
      selectedOffice,
      selectedProject,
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
    selectedSection,
    selectedOfficeProject,
    selectedType,
    selectedStatus,
    selectedCountry,
    selectedCity,
    selectedOffice,
    selectedProject,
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
    countryOptions,
    cityOptions,
    officeOptions,
    sectionOptions,
    officeProjectFilterOptions,
    projectOptions,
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
