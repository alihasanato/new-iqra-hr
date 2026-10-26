import { Router } from "express";
import crypto from "crypto";
import { db } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
} from "../middleware/auth.js";
import { decryptField } from "../services/crypto.js";

const router = Router();

const CSV_HEADERS = [
  "Full name",
  "Personal Email Address",
  "Organization Email Address",
  "Phone number",
  "Gender",
  "Birth place",
  "Birth date",
  "Current residence",
  "Marital Status",
  "Weekly Working Days",
  "Weekly Working Hours",
  "Working Hours",
  "ID Number",
  "Working Start Date",
  "Section",
  "Office/Project",
  "Working Place (City-District)",
  "Office Location",
  "Job Title",
  "Permanent or volunteer",
  "Academic Degree",
  "Certificate Issuer",
  "Certificate (file)",
  "College/Institute - Department",
  "Skills (comma separated)",
  "Job duties",
  "English level (scale 1-5)",
  "Base Salary",
  "Resume (file)",
];

function encodeCsvCell(value: unknown): string {
  const text = value === undefined || value === null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function parseCsv(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, "");
  let delimiter = ";";
  let insideQuotes = false;
  let semicolons = 0;
  let commas = 0;
  for (const char of text) {
    if (char === '"') insideQuotes = !insideQuotes;
    else if (!insideQuotes && (char === "\r" || char === "\n")) break;
    else if (!insideQuotes && char === ";") semicolons += 1;
    else if (!insideQuotes && char === ",") commas += 1;
  }
  if (commas > semicolons) delimiter = ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  insideQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (insideQuotes && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === delimiter && !insideQuotes) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !insideQuotes) {
      row.push(field);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
      if (char === "\r" && text[i + 1] === "\n") i += 1;
    } else {
      field += char;
    }
  }
  if (insideQuotes) throw new Error("CSV contains an unclosed quoted field.");
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}

// GET /api/import-export/export-csv
router.get("/export-csv", authenticate, (req: AuthenticatedRequest, res) => {
  const allowSensitive =
    req.user?.role === "super_admin" ||
    req.user?.role === "payroll_officer" ||
    req.user?.permissions.includes("salary:read_sensitive");

  const employees = db.getEmployees({ decryptSensitive: allowSensitive });

  const rows = [CSV_HEADERS.map(encodeCsvCell).join(";")];

  for (const emp of employees) {
    const row = [
      emp.fullName || "",
      emp.personalEmail || "",
      emp.orgEmail || "",
      emp.phone || "",
      emp.gender || "",
      emp.birthPlace || "",
      emp.birthDate || "",
      emp.currentResidence || "",
      emp.maritalStatus || "",
      emp.weeklyWorkingDays ?? 5,
      emp.weeklyWorkingHours ?? 40,
      emp.workingHours || "",
      emp.idNumber || "",
      emp.workingStartDate || "",
      emp.section || "",
      emp.officeProject || "",
      emp.workingPlace || "",
      emp.officeLocation || "",
      emp.jobTitle || "",
      emp.employmentType || "",
      emp.academicDegree || "",
      emp.certificateIssuer || "",
      emp.certificateFile || "",
      emp.collegeDepartment || "",
      emp.skills || "",
      emp.jobDuties || "",
      emp.englishLevel ?? 3,
      emp.baseSalary || "",
      emp.resumeFile || "",
    ];
    rows.push(row.map(encodeCsvCell).join(";"));
  }

  const csvContent = `\uFEFF${rows.join("\r\n")}`;

  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: "EXPORT",
    entityType: "Employee",
    entityId: "BULK_EXPORT",
    details: `Exported ${employees.length} employee records to CSV (sensitive fields ${allowSensitive ? "included" : "masked"})`,
    ipAddress: req.ip || "127.0.0.1",
  });

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="iqra_hr_employees_${Date.now()}.csv"`,
  );
  res.send(csvContent);
});

// GET /api/import-export/template-csv
router.get(
  "/template-csv",
  authenticate,
  requirePermission("employees:write"),
  (_req, res) => {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="iqra_hr_employee_template.csv"',
    );
    res.send(`\uFEFF${CSV_HEADERS.map(encodeCsvCell).join(";")}\r\n`);
  },
);

// POST /api/import-export/import-csv
router.post(
  "/import-csv",
  authenticate,
  requirePermission("employees:write"),
  (req: AuthenticatedRequest, res) => {
    const { csvText } = req.body;
    if (!csvText || typeof csvText !== "string") {
      res.status(400).json({ error: "csvText is required in request body" });
      return;
    }

    let rows: string[][];
    try {
      rows = parseCsv(csvText);
    } catch (err) {
      res
        .status(400)
        .json({
          error: err instanceof Error ? err.message : "Invalid CSV format.",
        });
      return;
    }
    if (rows.length < 2) {
      res
        .status(400)
        .json({
          error: "CSV must contain at least a header row and one data record.",
        });
      return;
    }

    const headers = rows[0].map((header) => header.trim());
    if (!headers.includes("Full name") && !headers.includes("fullName")) {
      res.status(400).json({ error: "CSV is missing the Full name column." });
      return;
    }

    const importedList = [];
    const errors = [];

    for (let i = 1; i < rows.length; i++) {
      const values = rows[i];
      const rowObj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        rowObj[h] = values[idx] || "";
      });

      const fullName = rowObj["Full name"] || rowObj["fullName"] || "";
      const orgEmail =
        rowObj["Organization Email Address"] || rowObj["orgEmail"] || "";
      const jobTitle = rowObj["Job Title"] || rowObj["jobTitle"] || "";

      if (!fullName || !orgEmail) {
        errors.push(
          `Row ${i}: Skipped due to missing Full name or Organization Email.`,
        );
        continue;
      }

      const qrToken = `IQRA-VERIFY-${crypto.randomBytes(6).toString("hex")}`;

      try {
        const emp = db.addEmployee({
          fullName,
          personalEmail: rowObj["Personal Email Address"] || "",
          orgEmail,
          phone: rowObj["Phone number"] || "",
          gender: (rowObj["Gender"] === "Female" ? "Female" : "Male") as
            | "Male"
            | "Female",
          birthPlace: rowObj["Birth place"] || "",
          birthDate: rowObj["Birth date"] || "",
          currentResidence: rowObj["Current residence"] || "",
          maritalStatus: (rowObj["Marital Status"] as any) || "Single",
          weeklyWorkingDays: Number(rowObj["Weekly Working Days"]) || 5,
          weeklyWorkingHours: Number(rowObj["Weekly Working Hours"]) || 40,
          workingHours: rowObj["Working Hours"] || "08:00 - 16:00",
          idNumber: rowObj["ID Number"] || "",
          workingStartDate:
            rowObj["Working Start Date"] ||
            new Date().toISOString().split("T")[0],
          section: rowObj["Section"] || "General Services",
          officeProject: rowObj["Office/Project"] || "Central Operations",
          workingPlace:
            rowObj["Working Place (City-District)"] || "Regional Office",
          officeLocation: rowObj["Office Location"] || "HQ",
          jobTitle: jobTitle || "Staff Member",
          employmentType: (rowObj["Permanent or volunteer"] === "Volunteer"
            ? "Volunteer"
            : "Permanent") as any,
          academicDegree: rowObj["Academic Degree"] || "University Degree",
          certificateIssuer: rowObj["Certificate Issuer"] || "",
          certificateFile: rowObj["Certificate (file)"] || "",
          collegeDepartment: rowObj["College/Institute - Department"] || "",
          skills: rowObj["Skills (comma separated)"] || "",
          jobDuties: rowObj["Job duties"] || rowObj["jobDuties"] || "",
          englishLevel: Number(rowObj["English level (scale 1-5)"]) || 3,
          baseSalary: rowObj["Base Salary"] || "$3,000",
          resumeFile: rowObj["Resume (file)"] || "",
          status: "Active",
          qrCodeToken: qrToken,
        });
        importedList.push(emp);
      } catch (err: any) {
        errors.push(
          `Row ${i + 1}: Error saving employee (${err instanceof Error ? err.message : "Unknown error"})`,
        );
      }
    }

    if (importedList.length > 0) {
      db.logAudit({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: "CREATE",
        entityType: "Employee",
        entityId: "BULK_IMPORT",
        details: `Bulk imported ${importedList.length} employee records from CSV file`,
        changes: {
          after: {
            importedCount: importedList.length,
            errorsEncountered: errors.length,
          },
        },
        ipAddress: req.ip || "127.0.0.1",
      });
    }

    res.json({
      success: true,
      importedCount: importedList.length,
      errors,
    });
  },
);

export default router;
