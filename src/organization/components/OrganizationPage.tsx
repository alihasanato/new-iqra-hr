import React, { useCallback, useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  Edit3,
  MapPin,
  Plus,
  Save,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext.js";
import { ConfirmDialog } from "../../shared/components/ConfirmDialog.js";
import {
  SearchableSelect,
  type SearchableOption,
} from "../../shared/components/SearchableSelect.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import { useOrganizationPage } from "../hooks/useOrganizationPage.js";
import {
  flattenOrganizationNodes,
  getDescendantOrganizationNodeIds,
  getOrganizationNodePath,
} from "../../utils/organizationTree.js";
import type {
  Employee,
  OrganizationNode,
  OrganizationNodeLevel,
} from "../../types/index.js";

const box =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950";
const levelKeys: Record<OrganizationNodeLevel, string> = {
  portfolio: "org.portfolio",
  program: "org.program",
  project: "org.project",
  area: "org.area",
};

interface OrganizationPageProps {
  employees: Employee[];
}

export const OrganizationPage: React.FC<OrganizationPageProps> = ({
  employees,
}) => {
  const { t } = useLanguage();
  const {
    canManage,
    canAssignEmployees,
    nodes,
    hasUnsavedChanges,
    busy,
    saving,
    error,
    notice,
    updateNode,
    addNode,
    removeNode,
    save,
    assignEmployees,
    cancelEditing,
  } = useOrganizationPage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OrganizationNode | null>(
    null,
  );
  const [selectedNode, setSelectedNode] = useState<OrganizationNode | null>(
    null,
  );
  const [assignmentNode, setAssignmentNode] =
    useState<OrganizationNode | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const employeeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    employees.forEach((employee) => {
      if (employee.organizationNodeId) {
        counts.set(
          employee.organizationNodeId,
          (counts.get(employee.organizationNodeId) ?? 0) + 1,
        );
      }
    });
    return counts;
  }, [employees]);

  const handleSave = async () => {
    if (await save()) setIsEditing(false);
  };
  const handleCancel = () => {
    cancelEditing();
    setIsEditing(false);
    setShowCancelConfirm(false);
  };
  const confirmDelete = () => {
    if (deleteTarget) removeNode(deleteTarget.id);
    setDeleteTarget(null);
  };
  const levelName = (node: OrganizationNode) =>
    t(levelKeys[node.level]);
  const directEmployeeCount = (nodeId: string) =>
    employeeCounts.get(nodeId) ?? 0;

  const renderNode = (
    node: OrganizationNode,
    depth: number,
  ): React.ReactNode => {
    const manager = employees.find(
      (employee) => employee.id === node.managerId,
    );
    const employeeCount = directEmployeeCount(node.id);
    return (
      <article
        key={node.id}
        className={`space-y-3 rounded-2xl border p-4 shadow-sm transition-colors ${
          depth === 0
            ? "border-cyan-200 bg-white dark:border-cyan-900 dark:bg-slate-900"
            : "border-slate-200 bg-slate-50/80 dark:border-slate-700 dark:bg-slate-950/60"
        }`}
        style={{
          marginInlineStart:
            depth > 0 ? `${Math.min(depth, 3) * 0.75}rem` : undefined,
        }}
      >
        {isEditing ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedNode(node)}
                className="flex min-w-0 flex-1 items-center gap-2 text-start"
                title={t("org.view_employees")}
              >
                <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-[10px] font-bold text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
                  {levelName(node)}
                </span>
                <span className="truncate font-bold text-slate-900 dark:text-slate-100">
                  {node.name || t("org.unnamed_level")}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
                  <Users className="h-3.5 w-3.5" />
                  {employeeCount}
                </span>
              </button>
              {canAssignEmployees && (
                <button
                  type="button"
                  onClick={() => setAssignmentNode(node)}
                  disabled={hasUnsavedChanges || saving}
                  aria-label={`${t("org.assign_employees")}: ${node.name}`}
                  title={
                    hasUnsavedChanges
                      ? t("org.save_before_assigning")
                      : t("org.assign_employees")
                  }
                  className="rounded-lg p-2 text-cyan-700 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-cyan-300 dark:hover:bg-cyan-950"
                >
                  <UserPlus className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDeleteTarget(node)}
                aria-label={`${t("org.remove_level")}: ${node.name}`}
                title={t("org.remove_level")}
                className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-100 dark:hover:bg-rose-950"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr]">
              <label className="space-y-1 text-xs font-semibold">
                {levelName(node)}
                <input
                  className={input}
                  value={node.name}
                  maxLength={120}
                  placeholder={t("org.enter_level_name")}
                  onChange={(event) =>
                    updateNode(node.id, { name: event.currentTarget.value })
                  }
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                {t("org.manager")}
                <SearchableSelect
                  value={node.managerId ?? ""}
                  onChange={(managerId) =>
                    updateNode(node.id, { managerId: managerId || undefined })
                  }
                  options={employeeOptions}
                  searchOptions={searchEmployeeOptions}
                  placeholder={t("org.select_manager")}
                  searchPlaceholder={t("org.search_manager")}
                  clearable
                />
              </label>
            </div>
            {node.level !== "area" && (
              <button
                type="button"
                onClick={() => addNode(node.id)}
                className="text-xs font-semibold text-cyan-700 dark:text-cyan-300"
              >
                <Plus className="me-1 inline h-4 w-4" />
                {t("org.add_level")}{" "}
                {t(levelKeys[nextLevel(node.level)])}
              </button>
            )}
          </>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedNode(node)}
              className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl text-start transition hover:bg-cyan-50/60 dark:hover:bg-cyan-950/20"
              aria-label={`${t("org.view_employees")}: ${node.name}`}
            >
              <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-[10px] font-bold text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
                {levelName(node)}
              </span>
              <span className="min-w-0 flex-1 truncate text-base font-bold text-slate-900 dark:text-slate-100">
                {node.name || t("org.unnamed_level")}
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Users className="h-3.5 w-3.5" />
                {t("org.employee_count").replace(
                  "{count}",
                  String(employeeCount),
                )}
              </span>
              {manager && (
                <span className="w-full truncate text-xs text-slate-500 dark:text-slate-400">
                  {t("org.manager")}: {manager.fullName}
                </span>
              )}
              <span className="sr-only">{t("org.view_employees")}</span>
            </button>
            {canAssignEmployees && !canManage && (
              <button
                type="button"
                onClick={() => setAssignmentNode(node)}
                aria-label={`${t("org.assign_employees")}: ${node.name}`}
                title={t("org.assign_employees")}
                className="shrink-0 rounded-lg p-2 text-cyan-700 transition hover:bg-cyan-100 dark:text-cyan-300 dark:hover:bg-cyan-950"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
        {(node.children ?? []).length > 0 && (
          <div className="space-y-3 border-s-2 border-cyan-200 ps-3 dark:border-cyan-900">
            {node.children?.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </article>
    );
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
            {t("org.hierarchy_hint")}
          </p>
        </div>
        {canManage && !isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
          >
            <Edit3 className="h-4 w-4" />
            {t("org.edit_structure")}
          </button>
        )}
        {canManage && isEditing && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (hasUnsavedChanges) setShowCancelConfirm(true);
                else handleCancel();
              }}
              disabled={saving}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t("org.cancel_edit")}
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || busy || !hasUnsavedChanges}
              className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? t("org.saving") : t("org.save_structure")}
            </button>
          </div>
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

      {busy ? (
        <div className={box}>{t("org.loading")}</div>
      ) : (
        <div className="space-y-3">
          {nodes.length > 0 && nodes.map((node) => renderNode(node, 0))}
          {canManage && isEditing && (
            <button
              type="button"
              onClick={() => addNode()}
              className={`${box} w-full border-dashed text-start text-sm font-semibold text-cyan-700 dark:text-cyan-300`}
            >
              <Plus className="me-2 inline h-4 w-4" />
              {t("org.add_portfolio")}
            </button>
          )}
          {nodes.length === 0 && (
            <div className={`${box} text-sm text-slate-600 dark:text-slate-300`}>
              {canManage && !isEditing
                ? t("org.empty_view_prompt")
                : t("org.no_portfolios")}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={t("org.remove_level")}
        message={t("org.remove_level_confirm")}
        confirmLabel={t("action.confirm_delete")}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <ConfirmDialog
        isOpen={showCancelConfirm}
        title={t("org.cancel_edit")}
        message={t("org.discard_changes_confirm")}
        confirmLabel={t("org.discard_changes")}
        onConfirm={handleCancel}
        onCancel={() => setShowCancelConfirm(false)}
      />
      {selectedNode && (
        <OrganizationEmployeesDialog
          node={selectedNode}
          nodes={nodes}
          employees={employees}
          onClose={() => setSelectedNode(null)}
        />
      )}
      {assignmentNode && (
        <AssignEmployeesDialog
          node={assignmentNode}
          employees={employees}
          searchEmployeeOptions={searchEmployeeOptions}
          assignEmployees={assignEmployees}
          onClose={() => setAssignmentNode(null)}
        />
      )}
    </section>
  );
};

interface DialogProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: React.ReactNode;
}

const DialogShell: React.FC<DialogProps> = ({
  title,
  closeLabel,
  onClose,
  children,
}) => (
  <div
    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2 className="min-w-0 truncate text-lg font-bold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </header>
      {children}
    </section>
  </div>
);

interface OrganizationEmployeesDialogProps {
  node: OrganizationNode;
  nodes: OrganizationNode[];
  employees: Employee[];
  onClose: () => void;
}

const OrganizationEmployeesDialog: React.FC<
  OrganizationEmployeesDialogProps
> = ({ node, nodes, employees, onClose }) => {
  const { t } = useLanguage();
  const [includeDescendants, setIncludeDescendants] = useState(false);
  const nodeIds = useMemo(
    () => getDescendantOrganizationNodeIds(nodes, [node.id]),
    [nodes, node.id],
  );
  const employeeRows = useMemo(() => {
    const scope = includeDescendants ? nodeIds : new Set([node.id]);
    return employees
      .filter(
        (employee) =>
          employee.organizationNodeId &&
          scope.has(employee.organizationNodeId),
      )
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [employees, includeDescendants, node.id, nodeIds]);
  const nodePaths = useMemo(
    () => new Map(flattenOrganizationNodes(nodes).map((item) => [item.id, item.label])),
    [nodes],
  );
  const isLastLevel = node.level === "area";
  const activeCount = employeeRows.filter(
    (employee) => employee.status === "Active",
  ).length;
  const onLeaveCount = employeeRows.filter(
    (employee) => employee.status === "On Leave",
  ).length;
  const path = getOrganizationNodePath(nodes, node.id)
    .map((item) => item.name)
    .join(" / ");

  return (
    <DialogShell
      title={node.name || t("org.unnamed_level")}
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <div className="space-y-4 overflow-y-auto p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="rounded-full bg-cyan-100 px-2.5 py-1 font-bold text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
            {t(levelKeys[node.level])}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {path}
          </span>
        </div>
        {!isLastLevel && (
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950">
            <input
              type="checkbox"
              checked={includeDescendants}
              onChange={(event) =>
                setIncludeDescendants(event.currentTarget.checked)
              }
              className="h-4 w-4 accent-cyan-600"
            />
            <span>{t("org.include_descendants")}</span>
            <ChevronDown
              className={`ms-auto h-4 w-4 text-slate-400 transition ${
                includeDescendants ? "rotate-180" : ""
              }`}
            />
          </label>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label={t("org.stats_total")} value={employeeRows.length} />
          <StatCard label={t("org.stats_active")} value={activeCount} />
          <StatCard label={t("org.stats_on_leave")} value={onLeaveCount} />
        </div>
        {employeeRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            {t("org.no_assigned_employees")}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
            {employeeRows.map((employee) => (
              <li
                key={employee.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {employee.fullName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    {[employee.jobTitle, employee.id]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {includeDescendants && (
                    <p className="mt-1 truncate text-[11px] text-cyan-700 dark:text-cyan-300">
                      {nodePaths.get(employee.organizationNodeId ?? "")}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    employee.status === "Active"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : employee.status === "On Leave"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {t(`status.${employee.status}`)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DialogShell>
  );
};

const StatCard: React.FC<{ label: string; value: number }> = ({
  label,
  value,
}) => (
  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950">
    <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
      {value}
    </p>
  </div>
);

interface AssignEmployeesDialogProps {
  node: OrganizationNode;
  employees: Employee[];
  searchEmployeeOptions: (query: string) => Promise<SearchableOption[]>;
  assignEmployees: (nodeId: string, employeeIds: string[]) => Promise<void>;
  onClose: () => void;
}

const AssignEmployeesDialog: React.FC<AssignEmployeesDialogProps> = ({
  node,
  employees,
  searchEmployeeOptions,
  assignEmployees,
  onClose,
}) => {
  const { t } = useLanguage();
  const [searchValue, setSearchValue] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [cachedOptions, setCachedOptions] = useState<SearchableOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectionNotice, setSelectionNotice] = useState("");

  const searchWithCache = useCallback(
    async (query: string) => {
      const results = await searchEmployeeOptions(query);
      setCachedOptions((current) => {
        const options = new Map(current.map((option) => [option.value, option]));
        results.forEach((option) => options.set(option.value, option));
        return Array.from(options.values());
      });
      return results;
    },
    [searchEmployeeOptions],
  );

  const selectedOptions = useMemo(() => {
    const optionMap = new Map(
      cachedOptions.map((option) => [option.value, option]),
    );
    employees.forEach((employee) => {
      if (!optionMap.has(employee.id)) {
        optionMap.set(employee.id, {
          value: employee.id,
          label: employee.fullName,
          sublabel: [employee.id, employee.jobTitle, employee.section]
            .filter(Boolean)
            .join(" · "),
        });
      }
    });
    return selectedIds.map(
      (id) =>
        optionMap.get(id) ?? {
          value: id,
          label: id,
        },
    );
  }, [cachedOptions, employees, selectedIds]);

  const addSelection = (employeeId: string) => {
    if (!employeeId) return;
    if (selectedIds.includes(employeeId)) {
      setSelectionNotice(t("org.employee_already_selected"));
    } else if (
      employees.some(
        (employee) =>
          employee.id === employeeId &&
          employee.organizationNodeId === node.id,
      )
    ) {
      setSelectionNotice(t("org.employee_already_assigned"));
    } else {
      setSelectedIds((current) => [...current, employeeId]);
      setSelectionNotice("");
    }
    setSearchValue("");
  };

  const handleAssign = async () => {
    setSaving(true);
    setError("");
    try {
      await assignEmployees(node.id, selectedIds);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("org.employee_assign_error"),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogShell
      title={`${t("org.assign_employees")} — ${node.name || t("org.unnamed_level")}`}
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <div className="space-y-4 overflow-y-auto p-5">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t("org.assign_employees_hint")}
        </p>
        <div className="space-y-2">
          <label className="text-xs font-semibold">
            {t("org.search_employee")}
          </label>
          <SearchableSelect
            value={searchValue}
            onChange={addSelection}
            options={[]}
            searchOptions={searchWithCache}
            placeholder={t("org.select_employee")}
            searchPlaceholder={t("org.search_employee")}
          />
        </div>
        <section>
          <h3 className="mb-2 text-sm font-bold">
            {t("org.selected_employees")} ({selectedIds.length})
          </h3>
          {selectedOptions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {t("org.no_selected_employees")}
            </p>
          ) : (
            <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
              {selectedOptions.map((option) => (
                <li
                  key={option.value}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {option.label}
                    </p>
                    {option.sublabel && (
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {option.sublabel}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds((current) =>
                        current.filter((id) => id !== option.value),
                      )
                    }
                    aria-label={`${t("org.remove_selected_employee")}: ${option.label}`}
                    className="shrink-0 rounded-lg p-2 text-rose-600 transition hover:bg-rose-100 dark:hover:bg-rose-950"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t("org.reassignment_note")}
        </p>
        {selectionNotice && (
          <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
            {selectionNotice}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {error}
          </p>
        )}
        <footer className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            {t("action.cancel")}
          </button>
          <button
            type="button"
            onClick={() => void handleAssign()}
            disabled={saving || selectedIds.length === 0}
            className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? t("org.saving") : t("org.save_assignments")}
          </button>
        </footer>
      </div>
    </DialogShell>
  );
};

function nextLevel(level: OrganizationNodeLevel): OrganizationNodeLevel {
  switch (level) {
    case "portfolio":
      return "program";
    case "program":
      return "project";
    case "project":
      return "area";
    case "area":
      return "area";
  }
}
