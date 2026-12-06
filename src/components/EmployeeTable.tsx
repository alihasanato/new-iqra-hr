import React from "react";
import {
  Search,
  FileSpreadsheet,
  Upload,
  Eye,
  Edit3,
  Trash2,
  CreditCard,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  Package,
  Briefcase,
  Users,
  Banknote,
  UserRoundCheck,
  UserPlus,
} from "lucide-react";
import {
  Employee,
  OrganizationCountry,
  OrganizationManager,
  OrganizationProject,
  OrganizationSubProject,
} from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { SearchableSelect } from "./SearchableSelect.js";
import { Pagination } from "./Pagination.js";
import { usePagination } from "../hooks/usePagination.js";
import { usePersistentState } from "../hooks/usePersistentState.js";

interface EmployeeTableProps {
  employees: Employee[];
  isLoading: boolean;
  onViewEmployee: (employee: Employee) => void;
  onEditEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employee: Employee) => void;
  onPrintCard: (employee: Employee) => void;
  onManageAssets: (employee: Employee) => void;
  onAddEmployee: () => void;
  onOpenImportModal: () => void;
  onExportCsv: () => void;
  onRefresh?: () => void;
  countries?: OrganizationCountry[];
  projects?: OrganizationProject[];
  managers?: OrganizationManager[];
}

export const EmployeeTable: React.FC<EmployeeTableProps> = ({
  employees,
  isLoading,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onPrintCard,
  onManageAssets,
  onAddEmployee,
  onOpenImportModal,
  onExportCsv,
  onRefresh,
  countries = [],
  projects = [],
  managers = [],
}) => {
  const { can, canViewSalary, canEditEmployees, authFetch } = useAuth();
  const { t, isRtl } = useLanguage();

  const [searchTerm, setSearchTerm] = usePersistentState(
    "iqra_hr.employees.search",
    "",
  );
  const [selectedSection, setSelectedSection] = usePersistentState(
    "iqra_hr.employees.section",
    "ALL",
  );
  const [selectedType, setSelectedType] = usePersistentState(
    "iqra_hr.employees.type",
    "ALL",
  );
  const [selectedStatus, setSelectedStatus] = usePersistentState(
    "iqra_hr.employees.status",
    "ALL",
  );
  const [selectedCountry, setSelectedCountry] = usePersistentState(
    "iqra_hr.employees.country",
    "ALL",
  );
  const [selectedCity, setSelectedCity] = usePersistentState(
    "iqra_hr.employees.city",
    "ALL",
  );
  const [selectedOffice, setSelectedOffice] = usePersistentState(
    "iqra_hr.employees.office",
    "ALL",
  );
  const [selectedProject, setSelectedProject] = usePersistentState(
    "iqra_hr.employees.project",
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
  const [departureTarget, setDepartureTarget] = React.useState<Employee | null>(
    null,
  );
  const [departureDate, setDepartureDate] = React.useState(
    new Date().toISOString().slice(0, 10),
  );
  const [departureSaving, setDepartureSaving] = React.useState(false);
  const [departureError, setDepartureError] = React.useState("");
  const [pageSize, setPageSize] = usePersistentState(
    "iqra_hr.employees.pageSize",
    25,
  );

  const sections = [
    "ALL",
    ...Array.from(new Set(employees.map((e) => e.section).filter(Boolean))),
  ];

  const allCityEntries = countries.flatMap((country) =>
    country.cities.map((city) => ({
      ...city,
      countryName: country.name,
      countryId: country.id,
    })),
  );
  const cityEntries = allCityEntries.filter(
    (city) => selectedCountry === "ALL" || city.countryId === selectedCountry,
  );
  const officeEntries = cityEntries
    .filter((city) => selectedCity === "ALL" || city.id === selectedCity)
    .flatMap((city) =>
      city.offices.map((office) => ({
        ...office,
        cityName: city.name,
        cityId: city.id,
      })),
    );
  const collectProjectManagerIds = (
    items: (typeof projects)[number]["subProjects"] = [],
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
  const departments = Array.from(
    new Set(employees.map((employee) => employee.section).filter(Boolean)),
  );

  const filteredEmployees = employees.filter((emp) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      emp.fullName.toLowerCase().includes(q) ||
      emp.id.toLowerCase().includes(q) ||
      emp.jobTitle.toLowerCase().includes(q) ||
      emp.section.toLowerCase().includes(q) ||
      (emp.orgEmail || "").toLowerCase().includes(q) ||
      (emp.phone || "").toLowerCase().includes(q) ||
      (emp.officeProject || "").toLowerCase().includes(q) ||
      (emp.workingPlace || "").toLowerCase().includes(q) ||
      (emp.jobDuties && emp.jobDuties.toLowerCase().includes(q)) ||
      (emp.skills && emp.skills.toLowerCase().includes(q));

    const matchesSection =
      selectedSection === "ALL" || emp.section === selectedSection;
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
    const selectedCountryOption = countries.find(
      (country) => country.id === selectedCountry,
    );
    const selectedCityOption = cityEntries.find(
      (city) => city.id === selectedCity,
    );
    const selectedOfficeOption = officeEntries.find(
      (office) => office.id === selectedOffice,
    );
    const matchesCountry =
      selectedCountry === "ALL" ||
      emp.countryId === selectedCountry ||
      employeeCountry?.id === selectedCountry ||
      selectedCountryOption?.name === emp.country;
    const matchesCity =
      selectedCity === "ALL" ||
      emp.cityId === selectedCity ||
      employeeCity?.id === selectedCity ||
      selectedCityOption?.name === emp.city ||
      selectedCityOption?.name === emp.workingPlace;
    const matchesOffice =
      selectedOffice === "ALL" ||
      emp.officeId === selectedOffice ||
      selectedOfficeOption?.name === emp.officeLocation;
    const matchingProject = projects.find(
      (project) =>
        project.id === emp.projectId || project.name === emp.officeProject,
    );
    const flattenProjectLevels = (
      items: OrganizationSubProject[] = [],
    ): OrganizationSubProject[] =>
      items.flatMap((item) => [
        item,
        ...flattenProjectLevels(item.children ?? []),
      ]);
    const assignedSubProject = matchingProject
      ? flattenProjectLevels(matchingProject.subProjects).find(
          (subProject) => subProject.id === emp.subProjectId,
        )
      : undefined;
    const matchesProject =
      selectedProject === "ALL" || matchingProject?.id === selectedProject;
    const matchesManager =
      selectedManager === "ALL" ||
      matchingProject?.mainManagerId === selectedManager ||
      assignedSubProject?.managerId === selectedManager ||
      matchingProject?.cityAssignments.some(
        (assignment) =>
          assignment.cityId === employeeCity?.id &&
          assignment.managerId === selectedManager,
      );
    const isManager = Boolean(emp.isManager);
    const matchesManagerFlag =
      managerFilter === "ALL" ||
      (managerFilter === "MANAGER" ? isManager : !isManager);

    return (
      matchesSearch &&
      matchesSection &&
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
  const hasEmployeeFilters = Boolean(
    searchTerm ||
    selectedSection !== "ALL" ||
    selectedType !== "ALL" ||
    selectedStatus !== "ALL" ||
    selectedCountry !== "ALL" ||
    selectedCity !== "ALL" ||
    selectedOffice !== "ALL" ||
    selectedProject !== "ALL" ||
    selectedManager !== "ALL" ||
    managerFilter !== "ALL",
  );
  const clearEmployeeFilters = () => {
    setSearchTerm("");
    setSelectedSection("ALL");
    setSelectedType("ALL");
    setSelectedStatus("ALL");
    setSelectedCountry("ALL");
    setSelectedCity("ALL");
    setSelectedOffice("ALL");
    setSelectedProject("ALL");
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
    filteredEmployees,
    pageSize,
    JSON.stringify([
      searchTerm,
      selectedSection,
      selectedType,
      selectedStatus,
      selectedCountry,
      selectedCity,
      selectedOffice,
      selectedProject,
      selectedManager,
      managerFilter,
    ]),
    "iqra_hr.employees.pagination",
    isLoading,
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Search, filters, and employee actions */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900/60 xl:grid-cols-[minmax(0,1fr)_11rem]">
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(12rem,1fr)]">
            <div className="relative min-w-0">
              <Search
                className={`absolute ${isRtl ? "right-3" : "left-3"} top-2.5 h-4 w-4 text-slate-400`}
              />
              <input
                type="text"
                placeholder={t(
                  "action.search",
                  "Search by name, ID, role, department, duties...",
                )}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full ${isRtl ? "pr-9 pl-4" : "pl-9 pr-4"} rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs text-slate-800 transition-colors placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200`}
              />
            </div>
            <SearchableSelect
              value={selectedSection}
              onChange={setSelectedSection}
              options={sections.map((section) => ({
                value: section,
                label:
                  section === "ALL"
                    ? isRtl
                      ? "جميع الأقسام"
                      : "All Sections"
                    : section,
              }))}
              placeholder={isRtl ? "تصفية بالقسم..." : "Filter section..."}
            />
          </div>

          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t("employee.location_filters")}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <select
                value={selectedCountry}
                onChange={(e) => {
                  setSelectedCountry(e.target.value);
                  setSelectedCity("ALL");
                  setSelectedOffice("ALL");
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">{t("employee.all_countries")}</option>
                {countries.map((country) => (
                  <option key={country.id} value={country.id}>
                    {country.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  setSelectedOffice("ALL");
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">{t("employee.all_cities")}</option>
                {cityEntries.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedOffice}
                onChange={(e) => setSelectedOffice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">{t("employee.all_offices")}</option>
                {officeEntries.map((office) => (
                  <option key={office.id} value={office.id}>
                    {office.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t("employee.employee_filters")}
              </h3>
              {hasEmployeeFilters && (
                <button
                  type="button"
                  onClick={clearEmployeeFilters}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                >
                  {t("action.clear")}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">{t("employee.all_projects")}</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedManager}
                onChange={(e) => setSelectedManager(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">{t("employee.all_managers")}</option>
                {managerOptions.map((manager) => (
                  <option key={manager.id} value={manager.id}>
                    {manager.fullName}
                  </option>
                ))}
              </select>
              <select
                value={managerFilter}
                onChange={(e) => setManagerFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">{t("employee.manager_status_all")}</option>
                <option value="MANAGER">{t("employee.managers_only")}</option>
                <option value="NON_MANAGER">
                  {t("employee.non_managers")}
                </option>
              </select>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">
                  {isRtl ? "جميع أنواع العقود" : "All Types"}
                </option>
                <option value="Permanent">{t("status.Permanent")}</option>
                <option value="Volunteer">{t("status.Volunteer")}</option>
                <option value="Contract">{t("status.Contract")}</option>
              </select>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              >
                <option value="ALL">
                  {isRtl ? "جميع الحالات" : "All Statuses"}
                </option>
                <option value="Active">{t("status.Active")}</option>
                <option value="On Leave">{t("status.On Leave")}</option>
                <option value="Suspended">{t("status.Suspended")}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 xl:border-s xl:border-slate-200 xl:ps-4 dark:xl:border-slate-800">
          {canEditEmployees && (
            <button
              type="button"
              onClick={onAddEmployee}
              className="flex w-full items-center gap-2 rounded-lg bg-cyan-600 px-3 py-2.5 text-start text-xs font-semibold text-white shadow-xs transition-colors hover:bg-cyan-700"
              title={t("action.add_employee")}
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>{t("action.add_employee")}</span>
            </button>
          )}
          {canEditEmployees && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-start text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title={t("action.import_csv")}
            >
              <Upload className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
              <span>{t("action.import_csv")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-start text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t("action.export_csv")}
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{t("action.export_csv")}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 dark:border-cyan-900 dark:bg-cyan-950/40">
          <div className="flex items-center gap-2 text-cyan-800 dark:text-cyan-300">
            <Banknote className="h-4 w-4" />
            <span className="text-xs font-semibold">
              {t("employee.stat_monthly_salary")}
            </span>
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {canViewSalary
              ? formatMoney.format(totalMonthlySalary)
              : t("employee.salary_restricted")}
          </div>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40">
          <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300">
            <Users className="h-4 w-4" />
            <span className="text-xs font-semibold">
              {t("employee.stat_employees")}
            </span>
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {filteredEmployees.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {t("employee.males")}: {maleCount} · {t("employee.females")}:{" "}
            {femaleCount}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <UserRoundCheck className="h-4 w-4" />
            <span className="text-xs font-semibold">
              {t("employee.stat_active")}
            </span>
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {activeCount}
          </div>
        </div>
      </div>

      {departureTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <h2 className="text-lg font-bold">{t("employee.mark_departed")}</h2>
            <p className="text-sm text-slate-500">{departureTarget.fullName}</p>
            <label className="block text-xs font-semibold">
              {t("employee.departure_date")}
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </label>
            {departureError && (
              <p role="alert" className="text-sm text-rose-600">
                {departureError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDepartureTarget(null)}
                className="rounded-lg px-3 py-2 text-sm"
              >
                {t("action.cancel")}
              </button>
              <button
                onClick={() => void markDeparted()}
                disabled={departureSaving}
                className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {departureSaving
                  ? t("app.saving")
                  : t("employee.confirm_departure")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Density Data Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                <th className="text-start py-3 px-4">{t("field.id")}</th>
                <th className="text-start py-3 px-4">{t("field.fullName")}</th>
                <th className="text-start py-3 px-4">{t("field.jobTitle")}</th>
                <th className="text-start py-3 px-4">
                  {t("field.workingPlace")}
                </th>
                <th className="text-start py-3 px-4">
                  {t("field.employmentType")}
                </th>
                <th className="text-start py-3 px-4">
                  {t("field.baseSalary")}
                </th>
                <th className="text-start py-3 px-4">{t("field.status")}</th>
                <th className="text-start py-3 px-4">{t("field.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                      <span>{t("app.saving")}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      لا توجد نتائج مطابقة
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                      يرجى تعديل معايير البحث أو التصفية.
                    </p>
                  </td>
                </tr>
              ) : (
                pageItems.map((emp) => {
                  const isRestrictedSalary =
                    emp.baseSalary.includes("Restricted") ||
                    emp.baseSalary.includes("محجوب") ||
                    emp.baseSalary.startsWith("••••");

                  // Extract job duties count
                  const dutiesList = emp.jobDuties
                    ? emp.jobDuties
                        .split(/[,،]/)
                        .map((d) => d.trim())
                        .filter(Boolean)
                    : [];

                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* ID */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 tracking-tight">
                          {emp.id}
                        </span>
                      </td>

                      {/* Name & Contact */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {/* <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                            {emp.avatarUrl ? (
                              <img
                                src={emp.avatarUrl}
                                alt={emp.fullName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <span className="text-xs font-bold text-cyan-700 dark:text-cyan-400">
                                {emp.fullName
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)}
                              </span>
                            )}
                          </div> */}
                          <div>
                            <div className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                              {emp.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[190px]">
                              {emp.orgEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role & Duties Preview */}
                      <td className="py-3 px-4">
                        <div className="text-slate-900 dark:text-slate-100 font-semibold">
                          {emp.jobTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {emp.section}
                        </div>
                        {dutiesList.length > 0 && (
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-cyan-700 dark:text-cyan-400 font-medium">
                            <Briefcase className="w-3 h-3" />
                            <span>
                              {dutiesList.length}{" "}
                              {isRtl ? "مهام معتمدة" : "duties"}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">
                          {emp.workingPlace}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          {emp.officeLocation}
                        </div>
                      </td>

                      {/* Employment Type */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold ${
                            emp.employmentType === "Permanent"
                              ? "text-cyan-700 dark:text-cyan-400"
                              : emp.employmentType === "Volunteer"
                                ? "text-amber-700 dark:text-amber-400"
                                : "text-indigo-700 dark:text-indigo-400"
                          }`}
                        >
                          {t(
                            `status.${emp.employmentType}`,
                            emp.employmentType,
                          )}
                        </span>
                      </td>

                      {/* Base Salary (Masked / Encrypted) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isRestrictedSalary ? (
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 font-mono"
                            title="محجوب - يتطلب صلاحيات مسؤول الرواتب"
                          >
                            <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
                            <span>•••••••</span>
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {emp.baseSalary}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            emp.status === "Active"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : emp.status === "On Leave"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {emp.status === "Active" && (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {emp.status === "On Leave" && (
                            <Clock className="w-3 h-3" />
                          )}
                          {emp.status === "Suspended" && (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          <span>{t(`status.${emp.status}`, emp.status)}</span>
                        </span>
                      </td>

                      {/* Actions & Custody Assets Action Button */}
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-start gap-1.5">
                          {/* Custody Assets Action Button */}
                          <button
                            onClick={() => onManageAssets(emp)}
                            className="p-1.5 text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 rounded-lg border border-cyan-200 dark:border-cyan-800/60 transition-colors flex items-center gap-1 text-[11px] font-semibold"
                            title={t(
                              "action.view_assets",
                              "Manage & Assign Custody Assets",
                            )}
                          >
                            <Package className="w-3.5 h-3.5" />
                          </button>

                          {/* View details */}
                          <button
                            onClick={() => onViewEmployee(emp)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title={t("action.view")}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Print ID Card with QR */}
                          <button
                            onClick={() => onPrintCard(emp)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title={t("card.title")}
                          >
                            <CreditCard className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          </button>

                          {/* Edit */}
                          {canEditEmployees && (
                            <button
                              onClick={() => onEditEmployee(emp)}
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title={t("action.edit")}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {canEditEmployees && emp.status !== "Terminated" && (
                            <button
                              onClick={() => {
                                setDepartureError("");
                                setDepartureTarget(emp);
                              }}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg"
                              title={t("employee.mark_departed")}
                            >
                              <UserRoundCheck className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Delete */}
                          {can("employees:delete") && (
                            <button
                              onClick={() => onDeleteEmployee(emp)}
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title={t("action.delete")}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="py-3 px-4 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              عرض{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                {filteredEmployees.length}
              </strong>{" "}
              من إجمالي{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                {employees.length}
              </strong>{" "}
              موظف
            </span>
          </div>
        </div>
        <Pagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredEmployees.length}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
};
