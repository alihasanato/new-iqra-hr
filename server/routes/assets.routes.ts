import { Router } from "express";
import { db } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
  filterByAccessibleEmployees,
  canAccessEmployee,
} from "../middleware/auth.js";

const router = Router();

// GET /api/assets - List custody assets with search and filters
router.get("/", authenticate, (req: AuthenticatedRequest, res) => {
  const { employeeId, search, category, brand, status } = req.query;

  const assets = filterByAccessibleEmployees(req, db.getAssets({
    employeeId: typeof employeeId === "string" ? employeeId : undefined,
    search: typeof search === "string" ? search : undefined,
    category: typeof category === "string" ? category : undefined,
    brand: typeof brand === "string" ? brand : undefined,
    status: typeof status === "string" ? status : undefined,
  }));

  res.json({
    assets,
    total: assets.length,
    categories: db.getCategories(),
    brands: db.getBrands(),
  });
});

// GET /api/assets/meta/categories
router.get("/meta/categories", authenticate, (req, res) => {
  res.json({ categories: db.getCategories() });
});

// POST /api/assets/meta/categories
router.post("/meta/categories", authenticate, (req, res) => {
  const { category } = req.body;
  if (!category || typeof category !== "string") {
    res.status(400).json({ error: "Category name is required" });
    return;
  }
  const updated = db.addCategory(category);
  res.json({ categories: updated });
});

// GET /api/assets/meta/brands
router.get("/meta/brands", authenticate, (req, res) => {
  res.json({ brands: db.getBrands() });
});

// POST /api/assets/meta/brands
router.post("/meta/brands", authenticate, (req, res) => {
  const { brand } = req.body;
  if (!brand || typeof brand !== "string") {
    res.status(400).json({ error: "Brand name is required" });
    return;
  }
  const updated = db.addBrand(brand);
  res.json({ brands: updated });
});

// GET /api/assets/:id - Single asset
router.get("/:id", authenticate, (req: AuthenticatedRequest, res) => {
  const asset = db.getAssetById(req.params.id);
  if (!asset) {
    res.status(404).json({ error: "Custody asset not found" });
    return;
  }
  if (!canAccessEmployee(req, asset.employeeId)) {
    res.status(403).json({ error: "This asset is outside your employee scope." });
    return;
  }
  res.json({ asset });
});

// POST /api/assets - Register asset to employee custody
router.post(
  "/",
  authenticate,
  requirePermission("assets:manage"),
  (req: AuthenticatedRequest, res) => {
    const {
      employeeId,
      name,
      category,
      brand,
      serialNumber,
      specs,
      purchaseDate,
      purchasePrice,
      currency,
      warrantyStatus,
      warrantyExpiryDate,
      notes,
      assignedDate,
      status,
    } = req.body;

    if (!employeeId || !name || !serialNumber) {
      res
        .status(400)
        .json({
          error: "Employee, Asset Name, and Serial Number are required.",
        });
      return;
    }

    // Validate employee exists
    const employee = db.getRawEmployeeById(employeeId);
    if (!employee) {
      res.status(404).json({ error: "Specified employee does not exist." });
      return;
    }
    if (!canAccessEmployee(req, employeeId)) {
      res.status(403).json({ error: "This employee is outside your scope." });
      return;
    }

    // Validate serial number uniqueness
    if (!db.isSerialNumberUnique(serialNumber)) {
      res
        .status(400)
        .json({
          error: `Serial number '${serialNumber}' is already registered in the system.`,
        });
      return;
    }

    const newAsset = db.addAsset({
      employeeId,
      employeeName: employee.fullName,
      name,
      category: category || "أجهزة حاسوب محمولة / Laptops",
      brand: brand || "Apple",
      serialNumber: serialNumber.trim(),
      specs: specs || "",
      purchaseDate: purchaseDate || new Date().toISOString().split("T")[0],
      purchasePrice: Number(purchasePrice) || 0,
      currency: currency || "USD",
      warrantyStatus: warrantyStatus || "Valid",
      warrantyExpiryDate:
        warrantyStatus === "Valid" ? warrantyExpiryDate : undefined,
      notes: notes || "",
      assignedDate: assignedDate || new Date().toISOString().split("T")[0],
      status: status || "Assigned",
    });

    // Audit log
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "CREATE",
      entityType: "Asset",
      entityId: newAsset.id,
      details: `Assigned custody asset '${newAsset.name}' (S/N: ${newAsset.serialNumber}) to employee ${employee.fullName} (${employee.id})`,
      changes: {
        after: {
          assetId: newAsset.id,
          name: newAsset.name,
          serialNumber: newAsset.serialNumber,
          employeeId: employee.id,
          employeeName: employee.fullName,
          category: newAsset.category,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.status(201).json({ asset: newAsset });
  },
);

// PUT /api/assets/:id - Update custody asset
router.put(
  "/:id",
  authenticate,
  requirePermission("assets:manage"),
  (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const existing = db.getAssetById(id);
    if (!existing) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }
    if (!canAccessEmployee(req, existing.employeeId)) {
      res.status(403).json({ error: "This asset is outside your employee scope." });
      return;
    }

    const updates = req.body;

    // If serial number is modified, check uniqueness
    if (
      updates.serialNumber &&
      updates.serialNumber !== existing.serialNumber
    ) {
      if (!db.isSerialNumberUnique(updates.serialNumber, id)) {
        res
          .status(400)
          .json({
            error: `Serial number '${updates.serialNumber}' is already assigned to another asset.`,
          });
        return;
      }
    }

    // If assigned employee is updated, update employeeName
    if (updates.employeeId && updates.employeeId !== existing.employeeId) {
      const newEmp = db.getRawEmployeeById(updates.employeeId);
      if (newEmp) {
        if (!canAccessEmployee(req, updates.employeeId)) {
          res.status(403).json({ error: "The target employee is outside your scope." });
          return;
        }
        updates.employeeName = newEmp.fullName;
      }
    }

    const updated = db.updateAsset(id, updates);
    if (!updated) {
      res.status(500).json({ error: "Failed to update asset" });
      return;
    }

    // Audit log
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "UPDATE",
      entityType: "Asset",
      entityId: id,
      details: `Updated custody asset '${updated.name}' (S/N: ${updated.serialNumber}, Status: ${updated.status})`,
      changes: {
        before: {
          name: existing.name,
          status: existing.status,
          employeeId: existing.employeeId,
        },
        after: {
          name: updated.name,
          status: updated.status,
          employeeId: updated.employeeId,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.json({ asset: updated });
  },
);

// DELETE /api/assets/:id - Delete custody asset
router.delete(
  "/:id",
  authenticate,
  requirePermission("assets:manage"),
  (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const existing = db.getAssetById(id);
    if (!existing) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }
    if (!canAccessEmployee(req, existing.employeeId)) {
      res.status(403).json({ error: "This asset is outside your employee scope." });
      return;
    }

    const ok = db.deleteAsset(id);
    if (!ok) {
      res.status(500).json({ error: "Failed to delete asset" });
      return;
    }

    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: "DELETE",
      entityType: "Asset",
      entityId: id,
      details: `Deleted custody asset '${existing.name}' (S/N: ${existing.serialNumber}) previously held by ${existing.employeeName}`,
      changes: {
        before: {
          id,
          name: existing.name,
          serialNumber: existing.serialNumber,
          employeeId: existing.employeeId,
        },
      },
      ipAddress: req.ip || "127.0.0.1",
    });

    res.json({ success: true, message: `Asset ${id} deleted successfully.` });
  },
);

export default router;
