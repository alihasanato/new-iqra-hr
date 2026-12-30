import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Building2,
  ChevronDown,
  Edit3,
  FileSpreadsheet,
  MapPin,
  Plus,
  Save,
  Trash2,
  UserMinus,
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
import { createXlsxImageBlob } from "../../utils/xlsx.js";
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
const chartCardWidth = 200;
const chartCardHeight = 96;
const chartHorizontalGap = 36;
const chartVerticalGap = 64;
const chartPadding = 24;

interface OrganizationChartSourceNode {
  id: string;
  name: string;
  level?: string;
  manager?: string;
  children: OrganizationChartSourceNode[];
}

interface OrganizationChartNode
  extends Omit<OrganizationChartSourceNode, "children"> {
  children: OrganizationChartNode[];
  x: number;
  y: number;
  centerX: number;
  subtreeWidth: number;
}

function fitChartText(value: string, maxLength: number): string {
  const characters = Array.from(value);
  return characters.length > maxLength
    ? `${characters.slice(0, maxLength - 1).join("")}…`
    : value;
}

function wrapChartText(value: string, maxLength: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (Array.from(next).length <= maxLength) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = fitChartText(word, maxLength);
    }
    if (lines.length === 2) break;
  }
  if (line && lines.length < 2) lines.push(line);
  if (lines.length === 2 && value.length > lines.join(" ").length) {
    lines[1] = `${fitChartText(lines[1], maxLength - 1)}…`;
  }
  return lines;
}

function layoutOrganizationChart(
  root: OrganizationChartSourceNode,
) {
  const measure = (node: OrganizationChartSourceNode): number => {
    const childrenWidth =
      node.children.reduce((total, child) => total + measure(child), 0) +
      Math.max(0, node.children.length - 1) * chartHorizontalGap;
    return Math.max(chartCardWidth, childrenWidth);
  };
  const maxDepth = (node: OrganizationChartSourceNode): number =>
    node.children.length
      ? 1 + Math.max(...node.children.map(maxDepth))
      : 0;
  const subtreeWidth = measure(root);
  const width = subtreeWidth + chartPadding * 2;
  const height =
    chartPadding * 2 +
    (maxDepth(root) + 1) * chartCardHeight +
    maxDepth(root) * chartVerticalGap;

  const place = (
    node: OrganizationChartSourceNode,
    left: number,
    depth: number,
  ): OrganizationChartNode => {
    const nodeWidth = measure(node);
    const childrenWidth =
      node.children.reduce((total, child) => total + measure(child), 0) +
      Math.max(0, node.children.length - 1) * chartHorizontalGap;
    let childLeft = left + (nodeWidth - childrenWidth) / 2;
    const centerX = left + nodeWidth / 2;
    const children = node.children.map((child) => {
      const positioned = place(child, childLeft, depth + 1);
      childLeft += measure(child) + chartHorizontalGap;
      return positioned;
    });

    return {
      ...node,
      x: centerX - chartCardWidth / 2,
      y: chartPadding + depth * (chartCardHeight + chartVerticalGap),
      centerX,
      subtreeWidth: nodeWidth,
      children,
    };
  };

  return {
    width,
    height,
    root: place(root, chartPadding, 0),
  };
}

interface OrganizationPageProps {
  employees: Employee[];
}

export const OrganizationPage: React.FC<OrganizationPageProps> = ({
  employees,
}) => {
  const { t, isRtl } = useLanguage();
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
    unassignEmployee,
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
  const [assignmentNode, setAssignmentNode] = useState<OrganizationNode | null>(
    null,
  );
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const chartSvgRef = useRef<SVGSVGElement>(null);
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(
    () => new Set(),
  );
  const flatNodes = useMemo(() => flattenOrganizationNodes(nodes), [nodes]);
  const collapsibleNodeIds = useMemo(
    () =>
      new Set(
        flatNodes
          .filter(({ node }) => (node.children ?? []).length > 0)
          .map(({ id }) => id),
      ),
    [flatNodes],
  );
  const managerNames = useMemo(
    () => new Map(employees.map((employee) => [employee.id, employee.fullName])),
    [employees],
  );
  const chartLayout = useMemo(
    () => {
      const toChartNode = (
        node: OrganizationNode,
      ): OrganizationChartSourceNode => ({
        id: node.id,
        name: node.name,
        level: t(levelKeys[node.level]),
        manager: node.managerId
          ? managerNames.get(node.managerId)
          : undefined,
        children: (node.children ?? []).map(toChartNode),
      });

      return layoutOrganizationChart({
        id: "organization-root",
        name: t("org.title"),
        children: nodes.map(toChartNode),
      });
    },
    [managerNames, nodes, t],
  );
  const areAllCollapsed =
    collapsibleNodeIds.size > 0 &&
    [...collapsibleNodeIds].every((id) => collapsedNodeIds.has(id));
  const areAllExpanded = [...collapsibleNodeIds].every(
    (id) => !collapsedNodeIds.has(id),
  );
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
  const exportXlsx = async () => {
    setExportError("");
    setExportingXlsx(true);
    let svgUrl = "";
    try {
      const svg = chartSvgRef.current;
      if (!svg) throw new Error(t("org.export_error"));
      svgUrl = URL.createObjectURL(
        new Blob([new XMLSerializer().serializeToString(svg)], {
          type: "image/svg+xml;charset=utf-8",
        }),
      );
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error(t("org.export_error")));
        element.src = svgUrl;
      });
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = chartLayout.width * scale;
      canvas.height = chartLayout.height * scale;
      const context = canvas.getContext("2d");
      if (!context) throw new Error(t("org.export_error"));
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.scale(scale, scale);
      context.drawImage(image, 0, 0, chartLayout.width, chartLayout.height);
      const png = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error(t("org.export_error")));
        }, "image/png");
      });
      const blob = await createXlsxImageBlob(
        t("org.export_sheet"),
        png,
        chartLayout.width,
        chartLayout.height,
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "organization-structure.xlsx";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : t("org.export_error"),
      );
    } finally {
      if (svgUrl) URL.revokeObjectURL(svgUrl);
      setExportingXlsx(false);
    }
  };
  const levelName = (node: OrganizationNode) => t(levelKeys[node.level]);
  const directEmployeeCount = (nodeId: string) =>
    employeeCounts.get(nodeId) ?? 0;
  const toggleNodeCollapsed = (nodeId: string) => {
    setCollapsedNodeIds((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };
  const renderCollapseButton = (node: OrganizationNode) => {
    if (!(node.children ?? []).length) return null;
    const isExpanded = !collapsedNodeIds.has(node.id);
    const label = t(isExpanded ? "org.collapse_section" : "org.expand_section");
    return (
      <button
        type="button"
        onClick={() => toggleNodeCollapsed(node.id)}
        aria-label={`${label}: ${node.name}`}
        aria-expanded={isExpanded}
        aria-controls={`organization-children-${node.id}`}
        title={label}
        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        <ChevronDown
          className={`h-4 w-4 transition-transform ${
            isExpanded ? "" : "-rotate-90"
          }`}
        />
      </button>
    );
  };

  const renderNode = (
    node: OrganizationNode,
    depth: number,
  ): React.ReactNode => {
    const hasChildren = (node.children ?? []).length > 0;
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
              {renderCollapseButton(node)}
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
                {t("org.add_level")} {t(levelKeys[nextLevel(node.level)])}
              </button>
            )}
          </>
        ) : (
          <div className="flex items-center gap-2">
            {renderCollapseButton(node)}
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
        {hasChildren && (
          <div
            id={`organization-children-${node.id}`}
            hidden={collapsedNodeIds.has(node.id)}
            className="space-y-3 border-s-2 border-cyan-200 ps-3 dark:border-cyan-900"
          >
            {node.children?.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </article>
    );
  };
  const renderChartNode = (node: OrganizationChartNode): React.ReactNode => {
    const connectors =
      node.children.length > 0
        ? (() => {
            const junctionY = node.y + chartCardHeight + chartVerticalGap / 2;
            const firstChild = node.children[0];
            const lastChild = node.children[node.children.length - 1];
            return (
              <path
                d={[
                  `M ${node.centerX} ${node.y + chartCardHeight} V ${junctionY}`,
                  `M ${firstChild.centerX} ${junctionY} H ${lastChild.centerX}`,
                  ...node.children.map(
                    (child) =>
                      `M ${child.centerX} ${junctionY} V ${child.y}`,
                  ),
                ].join(" ")}
                fill="none"
                stroke="#64748b"
                strokeWidth="1.5"
              />
            );
          })()
        : null;
    const nameLines = wrapChartText(node.name, 24);
    const managerLine = node.manager
      ? `${t("org.manager")}: ${fitChartText(node.manager, 26)}`
      : "";

    return (
      <g key={node.id}>
        {connectors}
        <rect
          x={node.x}
          y={node.y}
          width={chartCardWidth}
          height={chartCardHeight}
          rx="8"
          fill={node.level ? "#eff6ff" : "#ecfeff"}
          stroke={node.level ? "#0891b2" : "#0e7490"}
          strokeWidth="1.5"
        />
        <text
          x={node.centerX}
          y={node.y + 26}
          textAnchor="middle"
          direction={isRtl ? "rtl" : "ltr"}
          fill="#0f172a"
          fontFamily="Arial, sans-serif"
          fontSize={node.level ? "14" : "16"}
          fontWeight="700"
        >
          {nameLines.map((line, index) => (
            <tspan
              key={`${node.id}-name-${index}`}
              x={node.centerX}
              dy={index === 0 ? 0 : 17}
            >
              {line}
            </tspan>
          ))}
        </text>
        {node.level && (
          <text
            x={node.centerX}
            y={node.y + 66}
            textAnchor="middle"
            direction={isRtl ? "rtl" : "ltr"}
            fill="#334155"
            fontFamily="Arial, sans-serif"
            fontSize="11"
          >
            {node.level}
          </text>
        )}
        {managerLine && (
          <text
            x={node.centerX}
            y={node.y + 82}
            textAnchor="middle"
            direction={isRtl ? "rtl" : "ltr"}
            fill="#475569"
            fontFamily="Arial, sans-serif"
            fontSize="10"
          >
            {managerLine}
          </text>
        )}
        {node.children.map(renderChartNode)}
      </g>
    );
  };

  return (
    <section className="mx-auto max-w-6xl space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="no-print space-y-5">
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
        <div className="flex flex-wrap items-center gap-2">
          {nodes.length > 0 && !busy && (
            <>
              <button
                type="button"
                onClick={() => void exportXlsx()}
                disabled={exportingXlsx}
                className="flex items-center gap-2 rounded-xl border border-emerald-300 px-3 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {t("org.export_xlsx")}
              </button>
            </>
          )}
          {collapsibleNodeIds.size > 0 && (
            <>
              <button
                type="button"
                onClick={() => setCollapsedNodeIds(new Set(collapsibleNodeIds))}
                disabled={areAllCollapsed}
                className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronDown className="h-4 w-4 rotate-180" />
                {t("org.collapse_all")}
              </button>
              <button
                type="button"
                onClick={() => setCollapsedNodeIds(new Set())}
                disabled={areAllExpanded}
                className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronDown className="h-4 w-4" />
                {t("org.expand_all")}
              </button>
            </>
          )}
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
            <>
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
            </>
          )}
        </div>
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
      {exportError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {exportError}
        </div>
      )}

      {busy ? (
        <div className={box}>{t("org.loading")}</div>
      ) : (
        <div className="space-y-3">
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
          {nodes.length > 0 && nodes.map((node) => renderNode(node, 0))}
          {nodes.length === 0 && (
            <div
              className={`${box} text-sm text-slate-600 dark:text-slate-300`}
            >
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
          canUnassignEmployees={isEditing && canAssignEmployees}
          unassignEmployee={unassignEmployee}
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
      </div>
      <div className="organization-chart-source" aria-hidden="true">
        <svg
          ref={chartSvgRef}
          xmlns="http://www.w3.org/2000/svg"
          width={chartLayout.width}
          height={chartLayout.height}
          viewBox={`0 0 ${chartLayout.width} ${chartLayout.height}`}
          role="img"
          aria-label={t("org.title")}
        >
          {renderChartNode(chartLayout.root)}
        </svg>
      </div>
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
  canUnassignEmployees: boolean;
  unassignEmployee: (nodeId: string, employeeId: string) => Promise<void>;
  onClose: () => void;
}

const OrganizationEmployeesDialog: React.FC<
  OrganizationEmployeesDialogProps
> = ({
  node,
  nodes,
  employees,
  canUnassignEmployees,
  unassignEmployee,
  onClose,
}) => {
  const { t } = useLanguage();
  const [includeDescendants, setIncludeDescendants] = useState(false);
  const [unassignTarget, setUnassignTarget] = useState<Employee | null>(null);
  const [unassigningEmployeeId, setUnassigningEmployeeId] = useState<
    string | null
  >(null);
  const [unassignError, setUnassignError] = useState("");
  const nodeIds = useMemo(
    () => getDescendantOrganizationNodeIds(nodes, [node.id]),
    [nodes, node.id],
  );
  const employeeRows = useMemo(() => {
    const scope = includeDescendants ? nodeIds : new Set([node.id]);
    return employees
      .filter(
        (employee) =>
          employee.organizationNodeId && scope.has(employee.organizationNodeId),
      )
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [employees, includeDescendants, node.id, nodeIds]);
  const nodePaths = useMemo(
    () =>
      new Map(
        flattenOrganizationNodes(nodes).map((item) => [item.id, item.label]),
      ),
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
  const confirmUnassign = async () => {
    const nodeId = unassignTarget?.organizationNodeId;
    if (!unassignTarget || !nodeId || unassigningEmployeeId) return;
    const employee = unassignTarget;
    setUnassigningEmployeeId(employee.id);
    setUnassignError("");
    try {
      await unassignEmployee(nodeId, employee.id);
      setUnassignTarget(null);
    } catch (error) {
      setUnassignError(
        error instanceof Error ? error.message : t("org.employee_unassign_error"),
      );
      setUnassignTarget(null);
    } finally {
      setUnassigningEmployeeId(null);
    }
  };

  return (
    <>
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
        {unassignError && (
          <p
            role="alert"
            className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {unassignError}
          </p>
        )}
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
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      employee.status === "Active"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : employee.status === "On Leave"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {t(`status.${employee.status}`)}
                  </span>
                  {canUnassignEmployees && (
                    <button
                      type="button"
                      onClick={() => {
                        setUnassignError("");
                        setUnassignTarget(employee);
                      }}
                      disabled={unassigningEmployeeId === employee.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/50"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      {unassigningEmployeeId === employee.id
                        ? t("org.employee_unassigning")
                        : t("org.unassign_employee")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        </div>
      </DialogShell>
      <ConfirmDialog
        isOpen={Boolean(unassignTarget)}
        title={t("org.unassign_employee")}
        message={t("org.unassign_employee_confirm").replace(
          "{name}",
          unassignTarget?.fullName ?? "",
        )}
        confirmLabel={t("org.unassign_employee")}
        cancelLabel={t("action.cancel")}
        variant="warning"
        onConfirm={confirmUnassign}
        onCancel={() => setUnassignTarget(null)}
      />
    </>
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
  const assignedEmployeeIds = useMemo(
    () =>
      new Set(
        employees
          .filter((employee) => employee.organizationNodeId === node.id)
          .map((employee) => employee.id),
      ),
    [employees, node.id],
  );
  const selectedEmployeeIds = useMemo(
    () => new Set(selectedIds),
    [selectedIds],
  );

  const searchWithCache = useCallback(
    async (query: string) => {
      const results = await searchEmployeeOptions(query);
      setCachedOptions((current) => {
        const options = new Map(
          current.map((option) => [option.value, option]),
        );
        results.forEach((option) => options.set(option.value, option));
        return Array.from(options.values());
      });
      return results
        .filter((option) => !selectedEmployeeIds.has(option.value))
        .map((option) =>
          assignedEmployeeIds.has(option.value)
            ? {
                ...option,
                badge: t("org.employee_already_added"),
                disabled: true,
              }
            : option,
        );
    },
    [assignedEmployeeIds, searchEmployeeOptions, selectedEmployeeIds, t],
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
          employee.id === employeeId && employee.organizationNodeId === node.id,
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
          <p
            role="status"
            className="text-xs text-amber-700 dark:text-amber-300"
          >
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
