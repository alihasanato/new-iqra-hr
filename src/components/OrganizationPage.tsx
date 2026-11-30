import React, { useCallback, useEffect, useMemo, useState } from "react";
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
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import type {
  Employee,
  OrganizationCity,
  OrganizationCountry,
  OrganizationManager,
  OrganizationOffice,
  OrganizationProject,
  OrganizationSubProject,
} from "../types/index.js";

const box =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950";
const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

interface OrganizationPageProps {
  employees: Employee[];
}

export const OrganizationPage: React.FC<OrganizationPageProps> = ({
  employees,
}) => {
  const { authFetch, user } = useAuth();
  const { t } = useLanguage();
  const canManage =
    user?.permissions.includes("users:manage") || user?.role === "super_admin";
  const [countries, setCountries] = useState<OrganizationCountry[]>([]);
  const [projects, setProjects] = useState<OrganizationProject[]>([]);
  const [managers, setManagers] = useState<OrganizationManager[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"structure" | "projects">("structure");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const response = await authFetch("/api/organization");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("org.load_error"));
      setCountries(data.countries ?? []);
      setProjects(data.projects ?? []);
      setManagers(data.managers ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("org.load_error"));
    } finally {
      setBusy(false);
    }
  }, [authFetch, t]);
  useEffect(() => {
    void load();
  }, [load]);

  const updateCountry = (
    countryId: string,
    update: Partial<OrganizationCountry>,
  ) =>
    setCountries((prev) =>
      prev.map((country) =>
        country.id === countryId ? { ...country, ...update } : country,
      ),
    );
  const updateCity = (
    countryId: string,
    cityId: string,
    update: Partial<OrganizationCity>,
  ) =>
    setCountries((prev) =>
      prev.map((country) =>
        country.id !== countryId
          ? country
          : {
              ...country,
              cities: country.cities.map((city) =>
                city.id === cityId ? { ...city, ...update } : city,
              ),
            },
      ),
    );
  const updateOffice = (
    countryId: string,
    cityId: string,
    officeId: string,
    update: Partial<OrganizationOffice>,
  ) =>
    setCountries((prev) =>
      prev.map((country) =>
        country.id !== countryId
          ? country
          : {
              ...country,
              cities: country.cities.map((city) =>
                city.id !== cityId
                  ? city
                  : {
                      ...city,
                      offices: city.offices.map((office) =>
                        office.id === officeId
                          ? { ...office, ...update }
                          : office,
                      ),
                    },
              ),
            },
      ),
    );

  const addCountry = () =>
    setCountries((prev) => [...prev, { id: makeId(), name: "", cities: [] }]);
  const addCity = (countryId: string) => {
    const country = countries.find((item) => item.id === countryId);
    if (country) {
      updateCountry(countryId, {
        cities: [...country.cities, { id: makeId(), name: "", offices: [] }],
      });
    }
  };
  const addOffice = (countryId: string, cityId: string) => {
    const city = countries
      .find((country) => country.id === countryId)
      ?.cities.find((item) => item.id === cityId);
    if (city) {
      updateCity(countryId, cityId, {
        offices: [...city.offices, { id: makeId(), name: "" }],
      });
    }
  };
  const cityOptions = useMemo(
    () =>
      countries.flatMap((country) =>
        country.cities.map((city) => ({
          ...city,
          countryName: country.name,
        })),
      ),
    [countries],
  );

  const saveStructure = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (
        countries.some(
          (country) =>
            !country.name.trim() ||
            country.cities.some(
              (city) =>
                !city.name.trim() ||
                !city.offices.length ||
                city.offices.some((office) => !office.name.trim()),
            ),
        )
      ) {
        throw new Error(t("org.structure_validation"));
      }
      const response = await authFetch("/api/organization/structure", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countries }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("org.save_error"));
      setCountries(data.countries);
      const projectResponse = await authFetch("/api/organization/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projects }),
      });
      const projectData = await projectResponse.json();
      if (!projectResponse.ok) {
        throw new Error(projectData.error || t("org.save_error"));
      }
      setProjects(projectData.projects ?? []);
      setNotice(t("org.saved"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("org.save_error"));
    } finally {
      setSaving(false);
    }
  };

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
            onClick={() => void saveStructure()}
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
          onClick={() => setTab("structure")}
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
          onClick={() => setTab("projects")}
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
                    onChange={(event) =>
                      updateCountry(country.id, { name: event.target.value })
                    }
                  />
                </label>
                {canManage && (
                  <button
                    title={t("org.remove_country")}
                    onClick={() =>
                      setCountries((prev) =>
                        prev.filter((item) => item.id !== country.id),
                      )
                    }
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
                          onChange={(event) =>
                            updateCity(country.id, city.id, {
                              name: event.target.value,
                            })
                          }
                        />
                      </label>
                      {canManage && (
                        <button
                          onClick={() => {
                            updateCountry(country.id, {
                              cities: country.cities.filter(
                                (item) => item.id !== city.id,
                              ),
                            });
                            setProjects((prev) =>
                              prev.map((project) => ({
                                ...project,
                                cityAssignments:
                                  project.cityAssignments.filter(
                                    (assignment) =>
                                      assignment.cityId !== city.id,
                                  ),
                              })),
                            );
                          }}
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
                            onChange={(event) =>
                              updateOffice(country.id, city.id, office.id, {
                                name: event.target.value,
                              })
                            }
                          />
                          {canManage && (
                            <button
                              onClick={() =>
                                updateCity(country.id, city.id, {
                                  offices: city.offices.filter(
                                    (item) => item.id !== office.id,
                                  ),
                                })
                              }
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
                          onClick={() => addOffice(country.id, city.id)}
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
                    onClick={() => addCity(country.id)}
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

type DeleteTarget =
  | { kind: "project"; project: OrganizationProject }
  | {
      kind: "subproject";
      project: OrganizationProject;
      subProjectId: string;
      subProjectName: string;
    };

const ProjectsManager: React.FC<ProjectsManagerProps> = ({
  projects,
  setProjects,
  managers,
  cityOptions,
  employees,
  canManage,
}) => {
  const { authFetch } = useAuth();
  const { t } = useLanguage();
  const [editor, setEditor] = useState<OrganizationProject | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const managerName = (managerId: string) =>
    managers.find((manager) => manager.id === managerId)?.fullName ||
    t("org.select_manager");
  const employeeProjectCount = (project: OrganizationProject) =>
    employees.filter(
      (employee) =>
        employee.projectId === project.id ||
        (!employee.projectId && employee.officeProject === project.name),
    ).length;
  const employeeSubProjectCount = (subProjectId: string) =>
    employees.filter((employee) => employee.subProjectId === subProjectId)
      .length;

  const startCreate = () => {
    const now = new Date().toISOString();
    setEditor({
      id: makeId(),
      name: "",
      mainManagerId: "",
      cityAssignments: [],
      subProjects: [],
      createdAt: now,
      updatedAt: now,
    });
    setIsCreating(true);
    setError("");
  };
  const startEdit = (project: OrganizationProject) => {
    setEditor({
      ...project,
      cityAssignments: project.cityAssignments.map((assignment) => ({
        ...assignment,
      })),
      subProjects: (project.subProjects ?? []).map((subProject) => ({
        ...subProject,
      })),
    });
    setIsCreating(false);
    setError("");
  };
  const updateEditor = (update: Partial<OrganizationProject>) =>
    setEditor((current) => (current ? { ...current, ...update } : current));
  const updateSubProject = (
    subProjectId: string,
    update: { name?: string; managerId?: string },
  ) => {
    const updateRecursive = (items: OrganizationSubProject[]): OrganizationSubProject[] =>
      items.map((item) =>
        item.id === subProjectId
          ? { ...item, ...update }
          : { ...item, children: updateRecursive(item.children ?? []) },
      );
    updateEditor({ subProjects: updateRecursive(editor?.subProjects ?? []) });
  };

  const saveProjectList = async (nextProjects: OrganizationProject[]) => {
    const response = await authFetch("/api/organization/projects", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projects: nextProjects }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || t("org.save_error"));
    }
    setProjects(data.projects ?? []);
  };

  const saveEditor = async () => {
    if (!editor) return;
    const validateLevels = (items: OrganizationSubProject[], level: number): boolean =>
      level <= 3 &&
      items.every(
        (item) =>
          Boolean(item.name.trim()) &&
          Boolean(item.managerId) &&
          validateLevels(item.children ?? [], level + 1),
      );
    if (
      !editor.name.trim() ||
      !editor.mainManagerId ||
      editor.cityAssignments.some((assignment) => !assignment.managerId) ||
      !validateLevels(editor.subProjects ?? [], 2)
    ) {
      setError(t("org.project_validation"));
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const nextProjects = isCreating
        ? [...projects, editor]
        : projects.map((project) =>
            project.id === editor.id ? editor : project,
          );
      await saveProjectList(nextProjects);
      setEditor(null);
      setIsCreating(false);
      setNotice(t("org.saved"));
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : t("org.save_error"),
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteUsageMessage = (target: DeleteTarget) => {
    if (target.kind === "subproject") {
      const count = employeeSubProjectCount(target.subProjectId);
      return count
        ? t("org.subproject_in_use", "{count} employees are assigned to this sub-project. Reassign them before deleting it.").replace("{count}", String(count))
        : "";
    }
    const employeeCount = employeeProjectCount(target.project);
    const subProjectCount = target.project.subProjects?.length ?? 0;
    const cityAssignmentCount = target.project.cityAssignments.length;
    const messages = [
      employeeCount
        ? t("org.project_employees_in_use", "{count} employees are assigned to this project.").replace("{count}", String(employeeCount))
        : "",
      subProjectCount
        ? t("org.project_subprojects_in_use", "{count} sub-projects belong to this project. Remove them first.").replace("{count}", String(subProjectCount))
        : "",
      cityAssignmentCount
        ? t("org.project_cities_in_use", "{count} city manager assignments belong to this project. Remove them first.").replace("{count}", String(cityAssignmentCount))
        : "",
    ].filter(Boolean);
    return messages.join(" ");
  };
  const usageMessage = deleteTarget ? deleteUsageMessage(deleteTarget) : "";

  const confirmDelete = async () => {
    if (!deleteTarget || usageMessage) {
      setDeleteTarget(null);
      return;
    }
    if (deleteTarget.kind === "subproject") {
      const removeRecursive = (items: OrganizationSubProject[]): OrganizationSubProject[] =>
        items
          .filter((item) => item.id !== deleteTarget.subProjectId)
          .map((item) => ({ ...item, children: removeRecursive(item.children ?? []) }));
      setEditor((current) =>
        current ? { ...current, subProjects: removeRecursive(current.subProjects ?? []) } : current,
      );
      setDeleteTarget(null);
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await saveProjectList(
        projects.filter((project) => project.id !== deleteTarget.project.id),
      );
      setNotice(t("org.saved"));
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : t("org.save_error"),
      );
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  const addCityAssignment = () => {
    if (!editor) return;
    const cityId = cityOptions.find(
      (city) =>
        !editor.cityAssignments.some(
          (assignment) => assignment.cityId === city.id,
        ),
    )?.id;
    if (!cityId) return;
    updateEditor({
      cityAssignments: [
        ...editor.cityAssignments,
        { cityId, managerId: "" },
      ],
    });
  };

  const addChildLevel = (parentId: string) => {
    const addRecursive = (items: OrganizationSubProject[]): OrganizationSubProject[] =>
      items.map((item) =>
        item.id === parentId
          ? { ...item, children: [...(item.children ?? []), { id: makeId(), name: "", managerId: "" }] }
          : { ...item, children: addRecursive(item.children ?? []) },
      );
    updateEditor({ subProjects: addRecursive(editor?.subProjects ?? []) });
  };

  const renderProjectLevels = (items: OrganizationSubProject[], level: number): React.ReactNode =>
    items.map((item) => (
      <div
        key={item.id}
        className="space-y-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-950"
        style={{ marginInlineStart: level > 2 ? "1rem" : undefined }}
      >
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="space-y-1 text-xs font-semibold">
            {level === 2 ? t("org.subproject") : t("org.subproject")}
            <input
              className={input}
              disabled={!canManage}
              value={item.name}
              placeholder={t("org.subproject_placeholder")}
              onChange={(event) => updateSubProject(item.id, { name: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            {t("org.manager")}
            <select
              className={input}
              disabled={!canManage}
              value={item.managerId}
              onChange={(event) => updateSubProject(item.id, { managerId: event.target.value })}
            >
              <option value="">{t("org.select_manager")}</option>
              {managers.map((manager) => (
                <option key={manager.id} value={manager.id}>{manager.fullName}</option>
              ))}
            </select>
          </label>
          {canManage && (
            <button
              onClick={() => setDeleteTarget({ kind: "subproject", project: editor!, subProjectId: item.id, subProjectName: item.name })}
              aria-label={`${t("org.remove_subproject")}: ${item.name}`}
              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
        {level < 3 && canManage && (
          <button
            onClick={() => addChildLevel(item.id)}
            className="text-xs font-semibold text-cyan-700 dark:text-cyan-300"
          >
            <Plus className="me-1 inline h-4 w-4" />
            {t("org.add_subproject")}
          </button>
        )}
        {(item.children ?? []).length > 0 && (
          <div className="space-y-2">{renderProjectLevels(item.children ?? [], level + 1)}</div>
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
              <p className="text-sm text-slate-500">{t("org.projects_list_hint")}</p>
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
                        {t("org.main_manager")}: {managerName(project.mainManagerId)}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => startEdit(project)}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
                        >
                          {t("action.edit")}
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ kind: "project", project })}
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
                              <span className="font-semibold">{subProject.name}</span>
                              <span className="ms-2 text-slate-500">
                                · {managerName(subProject.managerId)}
                              </span>
                              {(subProject.children ?? []).length > 0 && (
                                <ul className="mt-2 space-y-1 border-s border-slate-300 ps-3 dark:border-slate-700">
                                  {subProject.children?.map((child) => (
                                    <li key={child.id}>
                                      {child.name}
                                      <span className="ms-2 text-slate-500">· {managerName(child.managerId)}</span>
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
                                {cityOptions.find((city) => city.id === assignment.cityId)?.name ?? "?"}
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
                onClick={() => {
                  setEditor(null);
                  setIsCreating(false);
                  setError("");
                }}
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
              onClick={() => void saveEditor()}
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
                onChange={(event) =>
                  updateEditor({ name: event.target.value })
                }
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              {t("org.main_manager")}
              <select
                className={input}
                disabled={!canManage}
                value={editor.mainManagerId}
                onChange={(event) =>
                  updateEditor({ mainManagerId: event.target.value })
                }
              >
                <option value="">{t("org.select_manager")}</option>
                {managers.map((manager) => (
                  <option key={manager.id} value={manager.id}>
                    {manager.fullName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <section className="space-y-3 rounded-xl border border-cyan-200 p-4 dark:border-cyan-900">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">{t("org.subprojects")}</h3>
              {canManage && (
                <button
                  onClick={() =>
                    updateEditor({
                      subProjects: [
                        ...(editor.subProjects ?? []),
                        { id: makeId(), name: "", managerId: "" },
                      ],
                    })
                  }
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
              <p className="text-xs text-slate-500">{t("org.no_subprojects")}</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">{t("org.city_manager")}</h3>
              {canManage && cityOptions.length > editor.cityAssignments.length && (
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
                    onChange={(event) =>
                      updateEditor({
                        cityAssignments: editor.cityAssignments.map((item) =>
                          item.cityId === assignment.cityId
                            ? { ...item, cityId: event.target.value }
                            : item,
                        ),
                      })
                    }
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
                  <select
                    className={input}
                    disabled={!canManage}
                    value={assignment.managerId}
                    onChange={(event) =>
                      updateEditor({
                        cityAssignments: editor.cityAssignments.map((item) =>
                          item.cityId === assignment.cityId
                            ? { ...item, managerId: event.target.value }
                            : item,
                        ),
                      })
                    }
                  >
                    <option value="">{t("org.select_manager")}</option>
                    {managers.map((manager) => (
                      <option key={manager.id} value={manager.id}>
                        {manager.fullName}
                      </option>
                    ))}
                  </select>
                </label>
                {canManage && (
                  <button
                    onClick={() =>
                      updateEditor({
                        cityAssignments: editor.cityAssignments.filter(
                          (item) => item.cityId !== assignment.cityId,
                        ),
                      })
                    }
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
          usageMessage
            ? t("action.close", "Close")
            : t("action.confirm_delete")
        }
        cancelLabel={usageMessage ? t("action.close", "Close") : undefined}
        showConfirm={!usageMessage}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
