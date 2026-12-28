import type { OrganizationNode } from "../types/index.js";

export interface OrganizationNodeOption {
  id: string;
  label: string;
  node: OrganizationNode;
  path: OrganizationNode[];
}

export function flattenOrganizationNodes(
  nodes: OrganizationNode[],
): OrganizationNodeOption[] {
  const result: OrganizationNodeOption[] = [];
  const visit = (items: OrganizationNode[], parents: OrganizationNode[]) => {
    for (const node of items) {
      const path = [...parents, node];
      result.push({
        id: node.id,
        label: path.map((item) => item.name).join(" / "),
        node,
        path,
      });
      visit(node.children ?? [], path);
    }
  };
  visit(nodes, []);
  return result;
}

export function getOrganizationNodePath(
  nodes: OrganizationNode[],
  nodeId: string,
): OrganizationNode[] {
  return (
    flattenOrganizationNodes(nodes).find((option) => option.id === nodeId)
      ?.path ?? []
  );
}

export function getOrganizationEmployeeFields(
  nodes: OrganizationNode[],
  nodeId?: string,
) {
  const path = nodeId ? getOrganizationNodePath(nodes, nodeId) : [];
  const leaf = path[path.length - 1];
  return {
    section: path[0]?.name ?? "",
    officeProject: path.map((node) => node.name).join(" / "),
    workingPlace: leaf?.level === "area" ? leaf.name : "",
    officeLocation: "",
  };
}

export function getManagedOrganizationNodeIds(
  nodes: OrganizationNode[],
  employeeId: string,
): string[] {
  return flattenOrganizationNodes(nodes)
    .filter((option) => option.node.managerId === employeeId)
    .map((option) => option.id);
}

export function getDescendantOrganizationNodeIds(
  nodes: OrganizationNode[],
  rootIds: Iterable<string>,
): Set<string> {
  const selectedRoots = new Set(rootIds);
  const result = new Set<string>();
  const visit = (items: OrganizationNode[], inherited: boolean) => {
    for (const node of items) {
      const selected = inherited || selectedRoots.has(node.id);
      if (selected) result.add(node.id);
      visit(node.children ?? [], selected);
    }
  };
  visit(nodes, false);
  return result;
}
