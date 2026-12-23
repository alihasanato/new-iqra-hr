import React from "react";
import {
  ArrowLeft,
  Building2,
  FolderKanban,
  MapPin,
  Plus,
  Save,
  Trash2,
  Users,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext.js";
import { ConfirmDialog } from "../../shared/components/ConfirmDialog.js";
import { SearchableSelect } from "../../shared/components/SearchableSelect.js";
import { useOrganizationPage } from "../hooks/useOrganizationPage.js";
import { useProjectsManager } from "../hooks/useProjectsManager.js";
import type {
  Employee,
  OrganizationCity,
  OrganizationCountry,
  OrganizationManager,
  OrganizationProject,
  OrganizationSubProject,
} from "../../types/index.js";

const box =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950";
interface OrganizationPageProps {
  employees: Employee[];
}

export const OrganizationPage: React.FC<OrganizationPageProps> = ({
  employees,
}) => {
  const { t } = useLanguage();
  const {
    canManage,
    countries,
    projects,
    setProjects,
    managers,
    busy,
    saving,
    error,
    notice,
    tab,
    addCountry,
    cityOptions,
    handleSaveStructureClick,
    handleStructureTabClick,
    handleProjectsTabClick,
    handleCountryNameChange,
    handleRemoveCountryClick,
    handleCityNameChange,
    handleRemoveCityClick,
    handleOfficeNameChange,
    handleRemoveOfficeClick,
    handleAddOfficeClick,
    handleAddCityClick,
  } = useOrganizationPage();

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400">
            <Building2 className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              IQRA HR
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold">{t("org.title")}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("org.subtitle")}
          </p>
        </div>
        {canManage && tab === "structure" && (
          <button
            onClick={handleSaveStructureClick}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? t("org.saving") : t("action.save")}
          </button>
        )}
      </header>

      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            error
              ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
          }`}
        >
          {error || notice}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={handleStructureTabClick}
          className={`px-4 py-3 text-sm font-semibold ${
            tab === "structure"
              ? "border-b-2 border-cyan-500 text-cyan-700 dark:text-cyan-300"
              : "text-slate-500"
          }`}
        >
          <MapPin className="mr-2 inline h-4 w-4" />
          {t("org.structure")}
        </button>
        <button
          onClick={handleProjectsTabClick}
          className={`px-4 py-3 text-sm font-semibold ${
            tab === "projects"
              ? "border-b-2 border-cyan-500 text-cyan-700 dark:text-cyan-300"
              : "text-slate-500"
          }`}
        >
          <FolderKanban className="mr-2 inline h-4 w-4" />
          {t("org.projects")}
        </button>
      </div>

      {busy ? (
        <div className={box}>{t("org.loading")}</div>
      ) : tab === "structure" ? (
        <div className="space-y-4">
          {countries.map((country, countryIndex) => (
            <article key={country.id} className={box}>
              <div className="flex gap-3">
                <label className="flex-1 space-y-1 text-xs font-semibold">
                  {t("org.country")} {countryIndex + 1}
                  <input
                    className={input}
                    disabled={!canManage}
                    value={country.name}
                    placeholder={t("org.country_placeholder")}
                    data-country-id={country.id}
                    onChange={handleCountryNameChange}
                  />
                </label>
                {canManage && (
                  <button
                    title={t("org.remove_country")}
                    data-country-id={country.id}
                    onClick={handleRemoveCountryClick}
                    className="self-end rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="mt-4 space-y-3 border-s-2 border-cyan-200 ps-4 dark:border-cyan-900">
                {country.cities.map((city, cityIndex) => (
                  <div
                    key={city.id}
                    className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950"
                  >
                    <div className="flex gap-2">
                      <label className="flex-1 space-y-1 text-xs font-semibold">
                        {t("org.city")} {cityIndex + 1}
                        <input
                          className={input}
                          disabled={!canManage}
                          value={city.name}
                          placeholder={t("org.city_placeholder")}
                          data-country-id={country.id}
                          data-city-id={city.id}
                          onChange={handleCityNameChange}
                        />
                      </label>
                      {canManage && (
                        <button
                          data-country-id={country.id}
                          data-city-id={city.id}
                          onClick={handleRemoveCityClick}
                          title={t("org.remove_city")}
                          className="self-end rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="mt-3 space-y-2">
                      {city.offices.map((office, officeIndex) => (
                        <div
                          key={office.id}
                          className="flex items-center gap-2"
                        >
                          <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                          <input
                            className={input}
                            aria-label={`${t("org.office")} ${officeIndex + 1}`}
                            disabled={!canManage}
                            value={office.name}
                            placeholder={t("org.office_placeholder")}
                            data-country-id={country.id}
                            data-city-id={city.id}
                            data-office-id={office.id}
                            onChange={handleOfficeNameChange}
                          />
                          {canManage && (
                            <button
                              data-country-id={country.id}
                              data-city-id={city.id}
                              data-office-id={office.id}
                              onClick={handleRemoveOfficeClick}
                              title={t("org.remove_office")}
                              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                      {canManage && (
                        <button
                          data-country-id={country.id}
                          data-city-id={city.id}
                          onClick={handleAddOfficeClick}
                          className="text-xs font-semibold text-cyan-700 dark:text-cyan-300"
                        >
                          <Plus className="me-1 inline h-4 w-4" />
                          {t("org.add_office")}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {canManage && (
                  <button
                    data-country-id={country.id}
                    onClick={handleAddCityClick}
                    className="text-sm font-semibold text-cyan-700 dark:text-cyan-300"
                  >
                    <Plus className="me-1 inline h-4 w-4" />
                    {t("org.add_city")}
                  </button>
                )}
              </div>
            </article>
          ))}
          {canManage && (
            <button
              onClick={addCountry}
              className={`${box} w-full border-dashed text-start text-sm font-semibold text-cyan-700 dark:text-cyan-300`}
            >
              <Plus className="me-2 inline h-4 w-4" />
              {t("org.add_country")}
            </button>
          )}
        </div>
      ) : (
        <ProjectsManager
          projects={projects}
          setProjects={setProjects}
          managers={managers}
          cityOptions={cityOptions}
          employees={employees}
          canManage={Boolean(canManage)}
        />
      )}
      {!canManage && (
        <p className="text-xs text-slate-500">{t("org.read_only")}</p>
      )}
    </section>
  );
};

interface ProjectsManagerProps {
  projects: OrganizationProject[];
  setProjects: React.Dispatch<React.SetStateAction<OrganizationProject[]>>;
  managers: OrganizationManager[];
  cityOptions: Array<OrganizationCity & { countryName: string }>;
  employees: Employee[];
  canManage: boolean;
}

const ProjectsManager: React.FC<ProjectsManagerProps> = ({
  projects,
  setProjects,
  managers,
  cityOptions,
  employees,
  canManage,
}) => {
  const { t } = useLanguage();
  const {
    employeeOptions,
    searchEmployeeOptions,
    editor,
    isCreating,
    deleteTarget,
    saving,
    error,
    notice,
    managerName,
    startCreate,
    usageMessage,
    addCityAssignment,
    addTopLevelSubProject,
    handleSubProjectNameChange,
    getSubProjectManagerChangeHandler,
    handleRemoveSubProjectClick,
    handleAddChildClick,
    getStartEditHandler,
    handleDeleteProjectClick,
    handleCancelEditorClick,
    handleProjectNameChange,
    handleMainManagerChange,
    handleCityAssignmentCityChange,
    getCityAssignmentManagerChangeHandler,
    handleRemoveCityAssignmentClick,
    handleConfirmDeleteClick,
    handleSaveEditorClick,
    handleCancelDeleteClick,
  } = useProjectsManager({
    projects,
    setProjects,
    managers,
    cityOptions,
    employees,
  });

  const renderProjectLevels = (
    items: OrganizationSubProject[],
    level: number,
  ): React.ReactNode =>
    items.map((item) => (
      <div
        key={item.id}
        className="space-y-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-950"
        style={{ marginInlineStart: level > 2 ? "1rem" : undefined }}
      >
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="space-y-1 text-xs font-semibold">
            {t("org.subproject")}
            <input
              className={input}
              disabled={!canManage}
              value={item.name}
              placeholder={t("org.subproject_placeholder")}
              data-sub-project-id={item.id}
              onChange={handleSubProjectNameChange}
            />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            {t("org.manager")}
            <SearchableSelect
              disabled={!canManage}
              value={item.managerId}
              onChange={getSubProjectManagerChangeHandler(item.id)}
              options={employeeOptions}
              searchOptions={searchEmployeeOptions}
              placeholder={t("org.select_manager")}
              searchPlaceholder={t("org.search_manager")}
              clearable
            />
          </label>
          {canManage && (
            <button
              data-sub-project-id={item.id}
              onClick={handleRemoveSubProjectClick}
              aria-label={`${t("org.remove_subproject")}: ${item.name}`}
              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
        {level < 3 && canManage && (
          <button
            data-parent-id={item.id}
            onClick={handleAddChildClick}
            className="text-xs font-semibold text-cyan-700 dark:text-cyan-300"
          >
            <Plus className="me-1 inline h-4 w-4" />
            {t("org.add_subproject")}
          </button>
        )}
        {(item.children ?? []).length > 0 && (
          <div className="space-y-2">
            {renderProjectLevels(item.children ?? [], level + 1)}
          </div>
        )}
      </div>
    ));

  return (
    <div className="space-y-4">
      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            error
              ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
          }`}
        >
          {error || notice}
        </div>
      )}

      {!editor ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">{t("org.projects")}</h2>
              <p className="text-sm text-slate-500">
                {t("org.projects_list_hint")}
              </p>
            </div>
            {canManage && (
              <button
                onClick={startCreate}
                className="flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950"
              >
                <Plus className="h-4 w-4" />
                {t("org.add_project")}
              </button>
            )}
          </div>
          {projects.length === 0 ? (
            <div className={box}>{t("org.no_projects")}</div>
          ) : (
            <div className="space-y-3">
              {projects.map((project) => (
                <article key={project.id} className={box}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold">{project.name}</h3>
                      <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                        <Users className="h-4 w-4" />
                        {t("org.main_manager")}:{" "}
                        {managerName(project.mainManagerId)}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex gap-2">
                        <button
                          onClick={getStartEditHandler(project.id)}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
                        >
                          {t("action.edit")}
                        </button>
                        <button
                          data-project-id={project.id}
                          onClick={handleDeleteProjectClick}
                          aria-label={`${t("org.remove_project")}: ${project.name}`}
                          className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-bold uppercase text-slate-500">
                        {t("org.subprojects")}
                      </h4>
                      {(project.subProjects ?? []).length ? (
                        <ul className="mt-2 space-y-2">
                          {project.subProjects?.map((subProject) => (
                            <li
                              key={subProject.id}
                              className="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-950"
                            >
                              <span className="font-semibold">
                                {subProject.name}
                              </span>
                              <span className="ms-2 text-slate-500">
                                · {managerName(subProject.managerId)}
                              </span>
                              {(subProject.children ?? []).length > 0 && (
                                <ul className="mt-2 space-y-1 border-s border-slate-300 ps-3 dark:border-slate-700">
                                  {subProject.children?.map((child) => (
                                    <li key={child.id}>
                                      {child.name}
                                      <span className="ms-2 text-slate-500">
                                        · {managerName(child.managerId)}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">
                          {t("org.no_subprojects")}
                        </p>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold uppercase text-slate-500">
                        {t("org.city_manager")}
                      </h4>
                      {project.cityAssignments.length ? (
                        <ul className="mt-2 space-y-2">
                          {project.cityAssignments.map((assignment) => (
                            <li
                              key={assignment.cityId}
                              className="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-950"
                            >
                              <span className="font-semibold">
                                {cityOptions.find(
                                  (city) => city.id === assignment.cityId,
                                )?.name ?? "?"}
                              </span>
                              <span className="ms-2 text-slate-500">
                                · {managerName(assignment.managerId)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">
                          {t("org.no_city_assignments")}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className={`${box} space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <button
                onClick={handleCancelEditorClick}
                className="mb-2 flex items-center gap-2 text-sm text-cyan-700 dark:text-cyan-300"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("org.back_to_projects")}
              </button>
              <h2 className="text-xl font-bold">
                {isCreating ? t("org.add_project") : t("org.edit_project")}
              </h2>
            </div>
            <button
              onClick={handleSaveEditorClick}
              disabled={saving || !canManage}
              className="flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? t("org.saving") : t("action.save")}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">
              {t("org.project")}
              <input
                className={input}
                disabled={!canManage}
                value={editor.name}
                placeholder={t("org.project_placeholder")}
                onChange={handleProjectNameChange}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              {t("org.main_manager")}
              <SearchableSelect
                disabled={!canManage}
                value={editor.mainManagerId}
                onChange={handleMainManagerChange}
                options={employeeOptions}
                searchOptions={searchEmployeeOptions}
                placeholder={t("org.select_manager")}
                searchPlaceholder={t("org.search_manager")}
                clearable
              />
            </label>
          </div>

          <section className="space-y-3 rounded-xl border border-cyan-200 p-4 dark:border-cyan-900">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">{t("org.subprojects")}</h3>
              {canManage && (
                <button
                  onClick={addTopLevelSubProject}
                  className="text-xs font-semibold text-cyan-700 dark:text-cyan-300"
                >
                  <Plus className="me-1 inline h-4 w-4" />
                  {t("org.add_subproject")}
                </button>
              )}
            </div>
            <div className="space-y-3">
              {renderProjectLevels(editor.subProjects ?? [], 2)}
            </div>
            {(editor.subProjects ?? []).length === 0 && (
              <p className="text-xs text-slate-500">
                {t("org.no_subprojects")}
              </p>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">{t("org.city_manager")}</h3>
              {canManage &&
                cityOptions.length > editor.cityAssignments.length && (
                  <button
                    onClick={addCityAssignment}
                    className="text-xs font-semibold text-cyan-700 dark:text-cyan-300"
                  >
                    <Plus className="me-1 inline h-4 w-4" />
                    {t("org.add_city_manager")}
                  </button>
                )}
            </div>
            {editor.cityAssignments.map((assignment) => (
              <div
                key={assignment.cityId}
                className="grid items-end gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-950 sm:grid-cols-[1fr_1fr_auto]"
              >
                <label className="space-y-1 text-xs font-semibold">
                  {t("org.city")}
                  <select
                    className={input}
                    disabled={!canManage}
                    value={assignment.cityId}
                    data-assignment-city-id={assignment.cityId}
                    onChange={handleCityAssignmentCityChange}
                  >
                    {cityOptions.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.name} · {city.countryName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold">
                  {t("org.manager")}
                  <SearchableSelect
                    disabled={!canManage}
                    value={assignment.managerId}
                    onChange={getCityAssignmentManagerChangeHandler(
                      assignment.cityId,
                    )}
                    options={employeeOptions}
                    searchOptions={searchEmployeeOptions}
                    placeholder={t("org.select_manager")}
                    searchPlaceholder={t("org.search_manager")}
                    clearable
                  />
                </label>
                {canManage && (
                  <button
                    data-assignment-city-id={assignment.cityId}
                    onClick={handleRemoveCityAssignmentClick}
                    title={t("org.remove_city_assignment")}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            {editor.cityAssignments.length === 0 && (
              <p className="text-xs text-slate-500">
                {t("org.no_city_assignments")}
              </p>
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={
          usageMessage
            ? t("org.item_in_use")
            : deleteTarget?.kind === "project"
              ? t("org.remove_project")
              : t("org.remove_subproject")
        }
        message={
          usageMessage ||
          t("org.delete_confirm", "Are you sure you want to delete this item?")
        }
        variant={usageMessage ? "warning" : "danger"}
        confirmLabel={
          usageMessage ? t("action.close", "Close") : t("action.confirm_delete")
        }
        cancelLabel={usageMessage ? t("action.close", "Close") : undefined}
        showConfirm={!usageMessage}
        onConfirm={handleConfirmDeleteClick}
        onCancel={handleCancelDeleteClick}
      />
    </div>
  );
};
