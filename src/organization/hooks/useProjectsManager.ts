import { useState } from "react";
import type React from "react";
import type {
  Employee,
  OrganizationCity,
  OrganizationManager,
  OrganizationProject,
  OrganizationSubProject,
} from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";

type DeleteTarget =
  | { kind: "project"; project: OrganizationProject }
  | {
      kind: "subproject";
      project: OrganizationProject;
      subProjectId: string;
      subProjectName: string;
    };

const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

interface UseProjectsManagerProps {
  projects: OrganizationProject[];
  setProjects: React.Dispatch<React.SetStateAction<OrganizationProject[]>>;
  managers: OrganizationManager[];
  cityOptions: Array<OrganizationCity & { countryName: string }>;
  employees: Employee[];
}

export function useProjectsManager({
  projects,
  setProjects,
  managers,
  cityOptions,
  employees,
}: UseProjectsManagerProps) {
  const { authFetch } = useAuth();
  const { t } = useLanguage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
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
    const updateRecursive = (
      items: OrganizationSubProject[],
    ): OrganizationSubProject[] =>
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
    const validateLevels = (
      items: OrganizationSubProject[],
      level: number,
    ): boolean =>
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
        ? t(
            "org.subproject_in_use",
            "{count} employees are assigned to this sub-project. Reassign them before deleting it.",
          ).replace("{count}", String(count))
        : "";
    }
    const employeeCount = employeeProjectCount(target.project);
    const subProjectCount = target.project.subProjects?.length ?? 0;
    const cityAssignmentCount = target.project.cityAssignments.length;
    const messages = [
      employeeCount
        ? t(
            "org.project_employees_in_use",
            "{count} employees are assigned to this project.",
          ).replace("{count}", String(employeeCount))
        : "",
      subProjectCount
        ? t(
            "org.project_subprojects_in_use",
            "{count} sub-projects belong to this project. Remove them first.",
          ).replace("{count}", String(subProjectCount))
        : "",
      cityAssignmentCount
        ? t(
            "org.project_cities_in_use",
            "{count} city manager assignments belong to this project. Remove them first.",
          ).replace("{count}", String(cityAssignmentCount))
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
      const removeRecursive = (
        items: OrganizationSubProject[],
      ): OrganizationSubProject[] =>
        items
          .filter((item) => item.id !== deleteTarget.subProjectId)
          .map((item) => ({
            ...item,
            children: removeRecursive(item.children ?? []),
          }));
      setEditor((current) =>
        current
          ? {
              ...current,
              subProjects: removeRecursive(current.subProjects ?? []),
            }
          : current,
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
      cityAssignments: [...editor.cityAssignments, { cityId, managerId: "" }],
    });
  };

  const addChildLevel = (parentId: string) => {
    const addRecursive = (
      items: OrganizationSubProject[],
    ): OrganizationSubProject[] =>
      items.map((item) =>
        item.id === parentId
          ? {
              ...item,
              children: [
                ...(item.children ?? []),
                { id: makeId(), name: "", managerId: "" },
              ],
            }
          : { ...item, children: addRecursive(item.children ?? []) },
      );
    updateEditor({ subProjects: addRecursive(editor?.subProjects ?? []) });
  };

  const addTopLevelSubProject = () => {
    if (!editor) return;
    updateEditor({
      subProjects: [
        ...(editor.subProjects ?? []),
        { id: makeId(), name: "", managerId: "" },
      ],
    });
  };

  const handleSubProjectNameChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const subProjectId = event.currentTarget.dataset.subProjectId;
    if (subProjectId) {
      updateSubProject(subProjectId, { name: event.currentTarget.value });
    }
  };

  const getSubProjectManagerChangeHandler =
    (subProjectId: string) => (managerId: string) => {
      updateSubProject(subProjectId, { managerId });
    };

  const handleRemoveSubProjectClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const subProjectId = event.currentTarget.dataset.subProjectId;
    if (!subProjectId || !editor) return;
    const findSubProject = (
      items: OrganizationSubProject[],
    ): OrganizationSubProject | undefined => {
      for (const item of items) {
        if (item.id === subProjectId) return item;
        const found = findSubProject(item.children ?? []);
        if (found) return found;
      }
      return undefined;
    };
    const item = findSubProject(editor.subProjects ?? []);
    if (item) {
      setDeleteTarget({
        kind: "subproject",
        project: editor,
        subProjectId,
        subProjectName: item.name,
      });
    }
  };

  const handleAddChildClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const parentId = event.currentTarget.dataset.parentId;
    if (parentId) addChildLevel(parentId);
  };

  const getStartEditHandler = (projectId: string) => () => {
    const project = projects.find((item) => item.id === projectId);
    if (project) startEdit(project);
  };

  const handleDeleteProjectClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const project = projects.find(
      (item) => item.id === event.currentTarget.dataset.projectId,
    );
    if (project) setDeleteTarget({ kind: "project", project });
  };

  const handleCancelEditorClick = () => {
    setEditor(null);
    setIsCreating(false);
    setError("");
  };

  const handleProjectNameChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    updateEditor({ name: event.currentTarget.value });
  };

  const handleMainManagerChange = (mainManagerId: string) => {
    updateEditor({ mainManagerId });
  };

  const handleCityAssignmentCityChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const assignmentCityId = event.currentTarget.dataset.assignmentCityId;
    if (!assignmentCityId) return;
    const cityId = event.currentTarget.value;
    updateEditor({
      cityAssignments: (editor?.cityAssignments ?? []).map((item) =>
        item.cityId === assignmentCityId ? { ...item, cityId } : item,
      ),
    });
  };

  const getCityAssignmentManagerChangeHandler =
    (assignmentCityId: string) => (managerId: string) => {
      updateEditor({
        cityAssignments: (editor?.cityAssignments ?? []).map((item) =>
          item.cityId === assignmentCityId ? { ...item, managerId } : item,
        ),
      });
    };

  const handleRemoveCityAssignmentClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const assignmentCityId = event.currentTarget.dataset.assignmentCityId;
    if (!assignmentCityId) return;
    updateEditor({
      cityAssignments: (editor?.cityAssignments ?? []).filter(
        (item) => item.cityId !== assignmentCityId,
      ),
    });
  };

  const handleConfirmDeleteClick = () => {
    void confirmDelete();
  };

  const handleSaveEditorClick = () => {
    void saveEditor();
  };

  const handleCancelDeleteClick = () => {
    setDeleteTarget(null);
  };

  return {
    employeeOptions,
    searchEmployeeOptions,
    editor,
    setEditor,
    isCreating,
    setIsCreating,
    deleteTarget,
    setDeleteTarget,
    saving,
    error,
    notice,
    setError,
    managerName,
    employeeProjectCount,
    employeeSubProjectCount,
    startCreate,
    startEdit,
    updateEditor,
    updateSubProject,
    saveEditor,
    usageMessage,
    confirmDelete,
    addCityAssignment,
    addChildLevel,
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
  };
}
