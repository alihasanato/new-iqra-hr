import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import {
  dispatchAppDataRefresh,
  useAppDataRefresh,
} from "../../shared/hooks/useAppDataRefresh.js";
import type {
  OrganizationNode,
  OrganizationNodeLevel,
} from "../../types/index.js";

const childLevel: Record<OrganizationNodeLevel, OrganizationNodeLevel | null> = {
  portfolio: "program",
  program: "project",
  project: "area",
  area: null,
};

const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function useOrganizationPage() {
  const { authFetch, user } = useAuth();
  const { t } = useLanguage();
  const canAssignEmployees =
    user?.permissions.includes("users:manage") || user?.role === "super_admin";
  const canManage =
    canAssignEmployees && user?.role !== "department_manager";
  const [nodes, setNodes] = useState<OrganizationNode[]>([]);
  const [savedNodes, setSavedNodes] = useState<OrganizationNode[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const response = await authFetch("/api/organization");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("org.load_error"));
      setNodes(data.nodes ?? []);
      setSavedNodes(data.nodes ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("org.load_error"));
    } finally {
      setBusy(false);
    }
  }, [authFetch, t]);

  useEffect(() => {
    void load();
  }, [load]);
  useAppDataRefresh(load);

  const updateNode = (nodeId: string, update: Partial<OrganizationNode>) => {
    const updateRecursive = (items: OrganizationNode[]): OrganizationNode[] =>
      items.map((node) =>
        node.id === nodeId
          ? { ...node, ...update }
          : { ...node, children: updateRecursive(node.children ?? []) },
      );
    setNodes((current) => updateRecursive(current));
  };

  const addNode = (parentId?: string) => {
    const findParent = (
      items: OrganizationNode[],
    ): OrganizationNode | undefined => {
      for (const node of items) {
        if (node.id === parentId) return node;
        const found = findParent(node.children ?? []);
        if (found) return found;
      }
      return undefined;
    };
    const parent = parentId ? findParent(nodes) : undefined;
    const level = parent ? childLevel[parent.level] : "portfolio";
    if (!level) return;
    const created: OrganizationNode = {
      id: makeId(),
      name: "",
      level,
      children: [],
    };
    if (!parentId) {
      setNodes((current) => [created, ...current]);
      return;
    }
    const insertFirst = (items: OrganizationNode[]): OrganizationNode[] =>
      items.map((node) =>
        node.id === parentId
          ? { ...node, children: [created, ...(node.children ?? [])] }
          : { ...node, children: insertFirst(node.children ?? []) },
      );
    setNodes((current) => insertFirst(current));
  };

  const removeNode = (nodeId: string) => {
    const removeRecursive = (items: OrganizationNode[]): OrganizationNode[] =>
      items
        .filter((node) => node.id !== nodeId)
        .map((node) => ({
          ...node,
          children: removeRecursive(node.children ?? []),
        }));
    setNodes((current) => removeRecursive(current));
  };

  const save = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await authFetch("/api/organization/tree", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (Array.isArray(data.nodes)) {
          setNodes(data.nodes);
          setSavedNodes(data.nodes);
        }
        throw new Error(data.error || t("org.save_error"));
      }
      setNodes(data.nodes ?? []);
      setSavedNodes(data.nodes ?? []);
      setNotice(t("org.saved"));
      dispatchAppDataRefresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t("org.save_error"));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const assignEmployees = async (
    nodeId: string,
    employeeIds: string[],
  ): Promise<void> => {
    const response = await authFetch(`/api/organization/${nodeId}/employees`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeIds }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || t("org.employee_assign_error"));
    }
    dispatchAppDataRefresh();
  };

  const unassignEmployee = async (
    nodeId: string,
    employeeId: string,
  ): Promise<void> => {
    const response = await authFetch(
      `/api/organization/${encodeURIComponent(nodeId)}/employees/${encodeURIComponent(employeeId)}`,
      { method: "DELETE" },
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || t("org.employee_unassign_error"));
    }
    dispatchAppDataRefresh();
  };

  const cancelEditing = () => {
    setNodes(savedNodes);
    setError("");
    setNotice("");
  };
  const hasUnsavedChanges = JSON.stringify(nodes) !== JSON.stringify(savedNodes);

  return {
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
  };
}
