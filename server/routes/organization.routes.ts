import { Router } from "express";
import { randomUUID } from "crypto";
import { db } from "../db/database.js";
import {
  authenticate,
  getAccessibleEmployeeIds,
  hasRestrictedEmployeeScope,
  requirePermission,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import type {
  OrganizationNode,
  OrganizationNodeLevel,
} from "../../src/types/index.js";
import {
  flattenOrganizationNodes,
  getOrganizationEmployeeFields,
  getDescendantOrganizationNodeIds,
} from "../../src/utils/organizationTree.js";

const router = Router();
const levels: OrganizationNodeLevel[] = [
  "portfolio",
  "program",
  "project",
  "area",
];
const clean = (value: unknown) =>
  typeof value === "string" ? value.trim().slice(0, 120) : "";

function getVisibleOrganizationNodeIds(
  req: AuthenticatedRequest,
  nodes: OrganizationNode[],
  accessibleEmployeeIds: Set<string> | null,
): Set<string> | null {
  if (accessibleEmployeeIds === null) return null;

  const employeeIdByUserId = new Map(
    db
      .getUsers()
      .filter((user) => user.employeeId)
      .map((user) => [user.id, user.employeeId!]),
  );
  const visibleNodeIds = new Set(
    flattenOrganizationNodes(nodes)
      .filter(
        ({ node }) =>
          node.managerId === req.user?.employeeId ||
          employeeIdByUserId.get(node.managerId ?? "") ===
            req.user?.employeeId,
      )
      .map((option) => option.id),
  );
  if (req.user?.department) visibleNodeIds.add(req.user.department);
  const descendantIds = getDescendantOrganizationNodeIds(
    nodes,
    visibleNodeIds,
  );
  const nodeById = new Map(
    flattenOrganizationNodes(nodes).map((option) => [option.id, option]),
  );
  for (const employee of db.getEmployees()) {
    if (!accessibleEmployeeIds.has(employee.id) || !employee.organizationNodeId) {
      continue;
    }
    for (const ancestor of nodeById.get(employee.organizationNodeId)?.path ?? []) {
      descendantIds.add(ancestor.id);
    }
  }
  return descendantIds;
}

router.get("/", authenticate, (req, res) => {
  const employees = db.getEmployees();
  const authenticatedRequest = req as AuthenticatedRequest;
  const accessibleEmployeeIds = getAccessibleEmployeeIds(authenticatedRequest);
  const visibleEmployees =
    accessibleEmployeeIds === null
      ? employees
      : employees.filter((employee) => accessibleEmployeeIds.has(employee.id));
  const visibleEmployeeIds = new Set(
    visibleEmployees.map((employee) => employee.id),
  );
  const allNodes = db.getOrganizationNodes();
  const visibleNodeIds = getVisibleOrganizationNodeIds(
    authenticatedRequest,
    allNodes,
    accessibleEmployeeIds,
  );
  let visibleNodes = allNodes;
  if (visibleNodeIds) {
    const filterNodes = (items: OrganizationNode[]): OrganizationNode[] =>
      items
        .filter((node) => visibleNodeIds.has(node.id))
        .map((node) => ({
          ...node,
          children: filterNodes(node.children ?? []),
        }));
    visibleNodes = filterNodes(allNodes);
  }
  const employeeIds = new Set(employees.map((employee) => employee.id));
  const employeeIdByUserId = new Map(
    db
      .getUsers()
      .filter((user) => user.employeeId && employeeIds.has(user.employeeId))
      .map((user) => [user.id, user.employeeId!]),
  );
  const normalizeManagerId = (managerId?: string) => {
    const employeeId =
      employeeIdByUserId.get(managerId ?? "") ??
      (employeeIds.has(managerId ?? "") ? managerId : undefined);
    return employeeId && visibleEmployeeIds.has(employeeId)
      ? employeeId
      : undefined;
  };
  const normalizeManager = (items: OrganizationNode[]): OrganizationNode[] =>
    items.map((item) => ({
      ...item,
      managerId: normalizeManagerId(item.managerId),
      children: normalizeManager(item.children ?? []),
    }));
  const nodes = visibleNodes.map((node) => {
    return {
      ...node,
      managerId: normalizeManagerId(node.managerId),
      children: normalizeManager(node.children ?? []),
    };
  });
  const managers = visibleEmployees.map((employee) => ({
    id: employee.id,
    fullName: employee.fullName,
    jobTitle: employee.jobTitle,
    department: employee.section,
  }));
  res.json({ nodes, managers });
});

router.put(
  "/tree",
  authenticate,
  requirePermission("users:manage"),
  (req: AuthenticatedRequest, res) => {
    if (hasRestrictedEmployeeScope(req)) {
      res.status(403).json({
        error: "You cannot edit the organization structure outside your scope.",
      });
      return;
    }
    const rawNodes = req.body?.nodes;
    if (!Array.isArray(rawNodes) || rawNodes.length > 500) {
      res.status(400).json({ error: "Provide a valid portfolio list." });
      return;
    }

    const employeeIds = new Set(db.getEmployees().map((employee) => employee.id));
    const seenIds = new Set<string>();
    let nodeCount = 0;
    const normalizeNode = (
      value: unknown,
      depth: number,
    ): OrganizationNode | null => {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        res.status(400).json({ error: "Each organization level must be valid." });
        return null;
      }
      const raw = value as Record<string, unknown>;
      const invalidId =
        raw.id !== undefined &&
        raw.id !== null &&
        raw.id !== "" &&
        typeof raw.id !== "string";
      const invalidManager =
        raw.managerId !== undefined &&
        raw.managerId !== null &&
        typeof raw.managerId !== "string";
      const id = clean(raw.id) || randomUUID();
      const name = clean(raw.name);
      const managerId = clean(raw.managerId);
      const level = levels[depth - 1];
      if (
        !level ||
        depth > 4 ||
        invalidId ||
        invalidManager ||
        raw.level !== level ||
        !name ||
        seenIds.has(id) ||
        (managerId && !employeeIds.has(managerId)) ||
        (raw.children !== undefined && !Array.isArray(raw.children))
      ) {
        res.status(400).json({
          error:
            "Organization levels must have a name, unique ID, valid manager, and no more than four levels.",
        });
        return null;
      }
      nodeCount += 1;
      if (nodeCount > 3000) {
        res.status(400).json({ error: "The organization tree is too large." });
        return null;
      }
      seenIds.add(id);
      const children: OrganizationNode[] = [];
      for (const child of (raw.children ?? []) as unknown[]) {
        const normalized = normalizeNode(child, depth + 1);
        if (!normalized) return null;
        children.push(normalized);
      }
      return {
        id,
        name,
        level,
        ...(managerId ? { managerId } : {}),
        ...(children.length ? { children } : {}),
      };
    };

    const normalized: OrganizationNode[] = [];
    for (const rawNode of rawNodes) {
      const node = normalizeNode(rawNode, 1);
      if (!node) return;
      normalized.push(node);
    }

    const previousNodes = flattenOrganizationNodes(db.getOrganizationNodes());
    const removedIds = new Set(
      previousNodes
        .filter((item) => !seenIds.has(item.id))
        .map((item) => item.id),
    );
    const removedAssignedNode =
      db.getEmployees().some(
        (employee) =>
          employee.organizationNodeId &&
          removedIds.has(employee.organizationNodeId),
      ) ||
      db.getUsers().some(
        (user) => user.department && removedIds.has(user.department),
      );
    if (removedAssignedNode) {
      res.status(400).json({
        error:
          "Reassign employees and managers before removing their organization level.",
        nodes: db.getOrganizationNodes(),
      });
      return;
    }

    db.saveOrganizationNodes(normalized);
    const flattenedNodes = flattenOrganizationNodes(normalized);
    const managersByEmployee = new Set(
      flattenedNodes
        .map((option) => option.node.managerId)
        .filter((id): id is string => Boolean(id)),
    );
    const pathByNodeId = new Map(
      flattenedNodes.map((option) => [option.id, option.path]),
    );
    const employeeById = new Map(
      db.getEmployees().map((employee) => [employee.id, employee]),
    );
    for (const employee of employeeById.values()) {
      const path = employee.organizationNodeId
        ? pathByNodeId.get(employee.organizationNodeId)
        : undefined;
      const next = {
        isManager: managersByEmployee.has(employee.id),
        ...getOrganizationEmployeeFields(
          normalized,
          path ? employee.organizationNodeId : undefined,
        ),
      };
      if (
        employee.isManager !== next.isManager ||
        employee.section !== next.section ||
        employee.officeProject !== next.officeProject ||
        employee.workingPlace !== next.workingPlace ||
        employee.officeLocation !== next.officeLocation
      ) {
        db.updateEmployee(employee.id, next);
      }
    }
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "System",
      entityId: "organization-tree",
      details: "Updated portfolios, programs, projects and areas",
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ nodes: normalized });
  },
);

router.put(
  "/:nodeId/employees",
  authenticate,
  requirePermission("users:manage"),
  (req: AuthenticatedRequest, res) => {
    const nodeId = req.params.nodeId;
    const nodes = db.getOrganizationNodes();
    const node = flattenOrganizationNodes(nodes).find(
      (option) => option.id === nodeId,
    )?.node;
    if (!node) {
      res.status(404).json({ error: "Organization level not found." });
      return;
    }

    const employeeIds: unknown = req.body?.employeeIds;
    if (
      !Array.isArray(employeeIds) ||
      !employeeIds.every((id): id is string => typeof id === "string") ||
      new Set(employeeIds).size !== employeeIds.length
    ) {
      res.status(400).json({ error: "Provide a valid employee list." });
      return;
    }

    const existingEmployeeIds = new Set(
      db.getEmployees().map((employee) => employee.id),
    );
    if (employeeIds.some((id) => !existingEmployeeIds.has(id))) {
      res.status(400).json({ error: "One or more employees were not found." });
      return;
    }
    const accessibleEmployeeIds = getAccessibleEmployeeIds(req);
    const accessibleNodeIds = getVisibleOrganizationNodeIds(
      req,
      nodes,
      accessibleEmployeeIds,
    );
    if (
      accessibleEmployeeIds &&
      employeeIds.some((id) => !accessibleEmployeeIds.has(id))
    ) {
      res.status(403).json({
        error: "One or more employees are outside your scope.",
      });
      return;
    }
    if (accessibleNodeIds && !accessibleNodeIds.has(nodeId)) {
      res.status(403).json({
        error: "This organization level is outside your scope.",
      });
      return;
    }

    const organizationFields = getOrganizationEmployeeFields(
      nodes,
      nodeId,
    );
    for (const employeeId of employeeIds) {
      db.updateEmployee(employeeId, {
        organizationNodeId: nodeId,
        ...organizationFields,
      });
    }
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "System",
      entityId: nodeId,
      details: `Assigned ${employeeIds.length} employees to organization level '${node.name}'`,
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ updated: employeeIds.length });
  },
);

router.delete(
  "/:nodeId/employees/:employeeId",
  authenticate,
  requirePermission("users:manage"),
  (req: AuthenticatedRequest, res) => {
    const nodeId = req.params.nodeId;
    const employeeId = req.params.employeeId;
    const nodes = db.getOrganizationNodes();
    const node = flattenOrganizationNodes(nodes).find(
      (option) => option.id === nodeId,
    )?.node;
    if (!node) {
      res.status(404).json({ error: "Organization level not found." });
      return;
    }

    const employee = db.getRawEmployeeById(employeeId);
    if (!employee) {
      res.status(404).json({ error: "Employee not found." });
      return;
    }
    if (employee.organizationNodeId !== nodeId) {
      res.status(409).json({
        error: "Employee is not assigned to this organization level.",
      });
      return;
    }

    const accessibleEmployeeIds = getAccessibleEmployeeIds(req);
    if (accessibleEmployeeIds && !accessibleEmployeeIds.has(employeeId)) {
      res.status(403).json({
        error: "This employee is outside your scope.",
      });
      return;
    }
    const accessibleNodeIds = getVisibleOrganizationNodeIds(
      req,
      nodes,
      accessibleEmployeeIds,
    );
    if (accessibleNodeIds && !accessibleNodeIds.has(nodeId)) {
      res.status(403).json({
        error: "This organization level is outside your scope.",
      });
      return;
    }

    const updated = db.updateEmployee(employeeId, {
      organizationNodeId: undefined,
      ...getOrganizationEmployeeFields(nodes),
    });
    if (!updated) {
      res.status(500).json({ error: "Failed to unassign employee." });
      return;
    }
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "Employee",
      entityId: employeeId,
      details: `Unassigned employee '${employee.fullName}' from organization level '${node.name}'`,
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ success: true });
  },
);

export default router;
