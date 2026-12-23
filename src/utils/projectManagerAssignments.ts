import type {
  OrganizationProject,
  OrganizationSubProject,
} from "../types/index.js";

export type ProjectManagerAssignment =
  | { type: "project"; projectId: string }
  | { type: "subproject"; projectId: string; subProjectId: string };

export const projectManagerAssignmentKey = (
  assignment: ProjectManagerAssignment,
): string => JSON.stringify(assignment);

export function parseProjectManagerAssignmentKey(
  key: string,
): ProjectManagerAssignment | null {
  let value: unknown;
  try {
    value = JSON.parse(key);
  } catch {
    return null;
  }
  if (!isRecord(value)) return null;
  if (value.type === "project" && isNonEmptyString(value.projectId)) {
    return { type: "project", projectId: value.projectId };
  }
  if (
    value.type === "subproject" &&
    isNonEmptyString(value.projectId) &&
    isNonEmptyString(value.subProjectId)
  ) {
    return {
      type: "subproject",
      projectId: value.projectId,
      subProjectId: value.subProjectId,
    };
  }
  return null;
}

export function getEmployeeProjectManagerAssignmentKeys(
  projects: OrganizationProject[],
  employeeId: string,
): string[] {
  const assignments: string[] = [];
  const collectSubProjects = (
    projectId: string,
    subProjects: OrganizationSubProject[] = [],
  ) => {
    for (const subProject of subProjects) {
      if (subProject.managerId === employeeId) {
        assignments.push(
          projectManagerAssignmentKey({
            type: "subproject",
            projectId,
            subProjectId: subProject.id,
          }),
        );
      }
      collectSubProjects(projectId, subProject.children);
    }
  };
  for (const project of projects) {
    if (project.mainManagerId === employeeId) {
      assignments.push(
        projectManagerAssignmentKey({
          type: "project",
          projectId: project.id,
        }),
      );
    }
    collectSubProjects(project.id, project.subProjects);
  }
  return assignments;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}
