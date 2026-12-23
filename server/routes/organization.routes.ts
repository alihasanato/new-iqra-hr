import { Router } from "express";
import { randomUUID } from "crypto";
import {
  db,
  type OrganizationCity,
  type OrganizationCountry,
  type OrganizationOffice,
  type OrganizationProject,
  type OrganizationSubProject,
} from "../db/database.js";
import {
  authenticate,
  requirePermission,
  type AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();
const clean = (value: unknown) =>
  typeof value === "string" ? value.trim().slice(0, 120) : "";

router.get("/", authenticate, (req, res) => {
  const employeeIds = new Set(db.getEmployees().map((employee) => employee.id));
  const employeeIdByUserId = new Map<string, string>();
  for (const user of db.getUsers()) {
    if (user.employeeId && employeeIds.has(user.employeeId)) {
      employeeIdByUserId.set(user.id, user.employeeId);
    }
  }
  const managerIdForEmployee = (managerId: string) =>
    employeeIdByUserId.get(managerId) ??
    (employeeIds.has(managerId) ? managerId : "");
  const mapSubProjectManagers = (
    subProjects: OrganizationSubProject[] = [],
  ): OrganizationSubProject[] =>
    subProjects.map((subProject) => ({
      ...subProject,
      managerId: managerIdForEmployee(subProject.managerId),
      children: mapSubProjectManagers(subProject.children),
    }));
  const projects = db.getProjects().map((project) => ({
    ...project,
    mainManagerId: managerIdForEmployee(project.mainManagerId),
    cityAssignments: project.cityAssignments.map((assignment) => ({
      ...assignment,
      managerId: managerIdForEmployee(assignment.managerId),
    })),
    subProjects: mapSubProjectManagers(project.subProjects),
  }));
  const managers = db.getEmployees().map((employee) => ({
    id: employee.id,
    fullName: employee.fullName,
    jobTitle: employee.jobTitle,
    department: employee.section,
  }));
  res.json({ countries: db.getOrganization(), projects, managers });
});

router.put(
  "/structure",
  authenticate,
  requirePermission("users:manage"),
  (req, res) => {
    const countries = req.body?.countries;
    if (!Array.isArray(countries) || countries.length > 300) {
      res.status(400).json({ error: "Provide a valid country list." });
      return;
    }
    const normalized: OrganizationCountry[] = [];
    for (const rawCountry of countries) {
      const name = clean(rawCountry?.name);
      if (!name || !Array.isArray(rawCountry?.cities)) {
        res
          .status(400)
          .json({ error: "Each country needs a name and city list." });
        return;
      }
      const cities: OrganizationCity[] = [];
      for (const rawCity of rawCountry.cities) {
        const cityName = clean(rawCity?.name);
        if (
          !cityName ||
          !Array.isArray(rawCity?.offices) ||
          rawCity.offices.length === 0
        ) {
          res
            .status(400)
            .json({ error: "Each city needs a name and at least one office." });
          return;
        }
        const offices: OrganizationOffice[] = [];
        for (const rawOffice of rawCity.offices) {
          const officeName = clean(rawOffice?.name);
          if (!officeName) {
            res.status(400).json({ error: "Office names are required." });
            return;
          }
          offices.push({
            id: clean(rawOffice?.id) || randomUUID(),
            name: officeName,
          });
        }
        cities.push({
          id: clean(rawCity?.id) || randomUUID(),
          name: cityName,
          offices,
        });
      }
      normalized.push({
        id: clean(rawCountry?.id) || randomUUID(),
        name,
        cities,
      });
    }
    db.saveOrganization(normalized);
    db.logAudit({
      actorId: (req as AuthenticatedRequest).user!.id,
      actorName: (req as AuthenticatedRequest).user!.fullName,
      actorRole: (req as AuthenticatedRequest).user!.role,
      action: "UPDATE",
      entityType: "System",
      entityId: "organization-structure",
      details: "Updated countries, cities and offices",
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ countries: normalized });
  },
);

router.put(
  "/projects",
  authenticate,
  requirePermission("users:manage"),
  (req, res) => {
    const projects = req.body?.projects;
    if (!Array.isArray(projects) || projects.length > 500) {
      res.status(400).json({ error: "Provide a valid project list." });
      return;
    }
    const countries = db.getOrganization();
    const cityIds = new Set(
      countries.flatMap((country) => country.cities.map((city) => city.id)),
    );
    const employeeIds = new Set(
      db.getEmployees().map((employee) => employee.id),
    );
    const previousCityIds = new Set(
      db
        .getProjects()
        .flatMap((project) =>
          project.cityAssignments.map((assignment) => assignment.cityId),
        ),
    );
    const normalized: OrganizationProject[] = [];
    for (const raw of projects) {
      const name = clean(raw?.name);
      const mainManagerId = clean(raw?.mainManagerId);
      if (
        !name ||
        (mainManagerId && !employeeIds.has(mainManagerId)) ||
        !Array.isArray(raw?.cityAssignments)
      ) {
        res
          .status(400)
          .json({
            error:
              "Each project needs a name and a valid city assignment list; its main manager is optional.",
          });
        return;
      }
      const seenCities = new Set<string>();
      const cityAssignments = [];
      for (const assignment of raw.cityAssignments) {
        const cityId = clean(assignment?.cityId);
        const managerId = clean(assignment?.managerId);
        if (
          !cityIds.has(cityId) ||
          (managerId && !employeeIds.has(managerId)) ||
          seenCities.has(cityId) ||
          (!previousCityIds.has(cityId) &&
            normalized.some((project) =>
              project.cityAssignments.some(
                (assignment) => assignment.cityId === cityId,
              ),
            ))
        ) {
          res
            .status(400)
            .json({
              error:
                "Project city assignments must reference a valid city, once per city; manager is optional.",
            });
          return;
        }
        seenCities.add(cityId);
        cityAssignments.push({ cityId, managerId });
      }
      if (raw?.subProjects !== undefined && !Array.isArray(raw.subProjects)) {
        res.status(400).json({ error: "Project sub-projects must be a list." });
        return;
      }
      const seenSubProjectIds = new Set<string>();
      const normalizeSubProject = (
        rawSubProject: unknown,
        level: number,
      ): OrganizationSubProject | null => {
        const raw = rawSubProject as {
          id?: unknown;
          name?: unknown;
          managerId?: unknown;
          children?: unknown;
        };
        const subProjectId = clean(raw?.id) || randomUUID();
        const subProjectName = clean(raw?.name);
        const managerId = clean(raw?.managerId);
        if (level > 3) {
          res
            .status(400)
            .json({
              error: "Offices and projects can have at most three levels.",
            });
          return null;
        }
        if (
          !subProjectName ||
          (managerId && !employeeIds.has(managerId)) ||
          seenSubProjectIds.has(subProjectId)
        ) {
          res
            .status(400)
            .json({
              error:
                "Each project level needs a unique ID and name; its manager is optional.",
            });
          return null;
        }
        seenSubProjectIds.add(subProjectId);
        if (raw?.children !== undefined && !Array.isArray(raw.children)) {
          res
            .status(400)
            .json({ error: "Project child levels must be a list." });
          return null;
        }
        const children = (raw?.children ?? [])
          .map((child) => normalizeSubProject(child, level + 1))
          .filter((child): child is OrganizationSubProject => child !== null);
        return {
          id: subProjectId,
          name: subProjectName,
          managerId,
          ...(children.length ? { children } : {}),
        };
      };
      const subProjects: OrganizationSubProject[] = [];
      for (const rawSubProject of raw.subProjects ?? []) {
        const subProject = normalizeSubProject(rawSubProject, 2);
        if (!subProject) return;
        subProjects.push(subProject);
      }
      const id = clean(raw?.id) || randomUUID();
      const existing = db.getProjects().find((project) => project.id === id);
      const now = new Date().toISOString();
      normalized.push({
        id,
        name,
        mainManagerId,
        cityAssignments,
        subProjects,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      });
    }
    const retainedSubProjectIds = new Set(
      normalized.flatMap((project) => {
        const collectIds = (items: OrganizationSubProject[] = []): string[] =>
          items.flatMap((item) => [item.id, ...collectIds(item.children)]);
        return collectIds(project.subProjects);
      }),
    );
    const removedAssignedSubProject = db.getProjects().some((project) =>
      (() => {
        const collect = (
          items: OrganizationSubProject[] = [],
        ): OrganizationSubProject[] =>
          items.flatMap((item) => [item, ...collect(item.children)]);
        return collect(project.subProjects).some(
          (subProject) =>
            !retainedSubProjectIds.has(subProject.id) &&
            db
              .getEmployees()
              .some((employee) => employee.subProjectId === subProject.id),
        );
      })(),
    );
    if (removedAssignedSubProject) {
      res
        .status(400)
        .json({
          error: "Reassign employees before removing their sub-project.",
        });
      return;
    }
    db.saveProjects(normalized);
    db.logAudit({
      actorId: (req as AuthenticatedRequest).user!.id,
      actorName: (req as AuthenticatedRequest).user!.fullName,
      actorRole: (req as AuthenticatedRequest).user!.role,
      action: "UPDATE",
      entityType: "System",
      entityId: "projects",
      details: "Updated project manager assignments",
      ipAddress: req.ip || "127.0.0.1",
    });
    res.json({ projects: normalized });
  },
);

export default router;
