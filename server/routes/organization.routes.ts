import { Router } from "express";
import { randomUUID } from "crypto";
import { db, type OrganizationCity, type OrganizationCountry, type OrganizationOffice, type OrganizationProject } from "../db/database.js";
import { authenticate, requirePermission, type AuthenticatedRequest } from "../middleware/auth.js";

const router = Router();
const clean = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 120) : "";

router.get("/", authenticate, (req, res) => {
  res.json({ countries: db.getOrganization(), projects: db.getProjects(), managers: db.getUsers().filter((user) => user.isActive).map(({ id, fullName, department }) => ({ id, fullName, department })) });
});

router.put("/structure", authenticate, requirePermission("users:manage"), (req, res) => {
  const countries = req.body?.countries;
  if (!Array.isArray(countries) || countries.length > 300) { res.status(400).json({ error: "Provide a valid country list." }); return; }
  const normalized: OrganizationCountry[] = [];
  for (const rawCountry of countries) {
    const name = clean(rawCountry?.name);
    if (!name || !Array.isArray(rawCountry?.cities)) { res.status(400).json({ error: "Each country needs a name and city list." }); return; }
    const cities: OrganizationCity[] = [];
    for (const rawCity of rawCountry.cities) {
      const cityName = clean(rawCity?.name);
      if (!cityName || !Array.isArray(rawCity?.offices) || rawCity.offices.length === 0) { res.status(400).json({ error: "Each city needs a name and at least one office." }); return; }
      const offices: OrganizationOffice[] = [];
      for (const rawOffice of rawCity.offices) {
        const officeName = clean(rawOffice?.name);
        if (!officeName) { res.status(400).json({ error: "Office names are required." }); return; }
        offices.push({ id: clean(rawOffice?.id) || randomUUID(), name: officeName });
      }
      cities.push({ id: clean(rawCity?.id) || randomUUID(), name: cityName, offices });
    }
    normalized.push({ id: clean(rawCountry?.id) || randomUUID(), name, cities });
  }
  db.saveOrganization(normalized);
  db.logAudit({ actorId: (req as AuthenticatedRequest).user!.id, actorName: (req as AuthenticatedRequest).user!.fullName, actorRole: (req as AuthenticatedRequest).user!.role, action: "UPDATE", entityType: "System", entityId: "organization-structure", details: "Updated countries, cities and offices", ipAddress: req.ip || "127.0.0.1" });
  res.json({ countries: normalized });
});

router.put("/projects", authenticate, requirePermission("users:manage"), (req, res) => {
  const projects = req.body?.projects;
  if (!Array.isArray(projects) || projects.length > 500) { res.status(400).json({ error: "Provide a valid project list." }); return; }
  const countries = db.getOrganization();
  const cityIds = new Set(countries.flatMap((country) => country.cities.map((city) => city.id)));
  const userIds = new Set(db.getUsers().filter((user) => user.isActive).map((user) => user.id));
  const previousCityIds = new Set(db.getProjects().flatMap((project) => project.cityAssignments.map((assignment) => assignment.cityId)));
  const normalized: OrganizationProject[] = [];
  for (const raw of projects) {
    const name = clean(raw?.name);
    const mainManagerId = clean(raw?.mainManagerId);
    if (!name || !userIds.has(mainManagerId) || !Array.isArray(raw?.cityAssignments)) { res.status(400).json({ error: "Each project needs a name, an active main manager and city assignments." }); return; }
    const seenCities = new Set<string>();
    const cityAssignments = [];
    for (const assignment of raw.cityAssignments) {
      const cityId = clean(assignment?.cityId);
      const managerId = clean(assignment?.managerId);
      if (!cityIds.has(cityId) || !userIds.has(managerId) || seenCities.has(cityId) || (!previousCityIds.has(cityId) && normalized.some((project) => project.cityAssignments.some((assignment) => assignment.cityId === cityId)))) { res.status(400).json({ error: "Project city managers must reference a valid city and active user, once per city." }); return; }
      seenCities.add(cityId);
      cityAssignments.push({ cityId, managerId });
    }
    if (raw?.subProjects !== undefined && !Array.isArray(raw.subProjects)) { res.status(400).json({ error: "Project sub-projects must be a list." }); return; }
    const seenSubProjectIds = new Set<string>();
    const subProjects = [];
    for (const rawSubProject of raw.subProjects ?? []) {
      const subProjectId = clean(rawSubProject?.id) || randomUUID();
      const subProjectName = clean(rawSubProject?.name);
      const managerId = clean(rawSubProject?.managerId);
      if (!subProjectName || !userIds.has(managerId) || seenSubProjectIds.has(subProjectId)) {
        res.status(400).json({ error: "Each sub-project needs a unique ID, a name and an active manager." }); return;
      }
      seenSubProjectIds.add(subProjectId);
      subProjects.push({ id: subProjectId, name: subProjectName, managerId });
    }
    const id = clean(raw?.id) || randomUUID();
    const existing = db.getProjects().find((project) => project.id === id);
    const now = new Date().toISOString();
    normalized.push({ id, name, mainManagerId, cityAssignments, subProjects, createdAt: existing?.createdAt || now, updatedAt: now });
  }
  const retainedSubProjectIds = new Set(
    normalized.flatMap((project) => (project.subProjects ?? []).map((subProject) => subProject.id)),
  );
  const removedAssignedSubProject = db.getProjects().some((project) =>
    (project.subProjects ?? []).some(
      (subProject) =>
        !retainedSubProjectIds.has(subProject.id) &&
        db.getEmployees().some((employee) => employee.subProjectId === subProject.id),
    ),
  );
  if (removedAssignedSubProject) {
    res.status(400).json({ error: "Reassign employees before removing their sub-project." });
    return;
  }
  db.saveProjects(normalized);
  db.logAudit({ actorId: (req as AuthenticatedRequest).user!.id, actorName: (req as AuthenticatedRequest).user!.fullName, actorRole: (req as AuthenticatedRequest).user!.role, action: "UPDATE", entityType: "System", entityId: "projects", details: "Updated project manager assignments", ipAddress: req.ip || "127.0.0.1" });
  res.json({ projects: normalized });
});

export default router;
