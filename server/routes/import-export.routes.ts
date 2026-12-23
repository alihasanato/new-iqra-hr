import { Router } from "express";
import crypto from "crypto";
import { db } from "../db/database.js";
import {
  authenticate,
  requirePermission,
  AuthenticatedRequest,
} from "../middleware/auth.js";
import { calculateWeeklyWorkingHours } from "../../src/utils/workingHours.js";
import { createXlsxWorkbookBlob } from "../../src/utils/xlsx.js";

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
  "College/Institute - Department",
  "Skills (comma separated)",
  "Job duties",
  "English level (scale 1-5)",
  "Base Salary",
];

const IMPORT_INSTRUCTIONS: string[][] = [
  ["Employee import template instructions"],
  [
    "How to import",
    "Complete the Employee Data sheet, then save/export that sheet as CSV UTF-8 before uploading it in the app. Keep the header row unchanged.",
  ],
  [
    "Important",
    "Do not upload this workbook directly; the importer currently accepts CSV files.",
  ],
  [],
  ["Column", "Required", "What to enter", "Example / allowed values"],
  ["Full name", "Yes", "Employee's full name.", "Jordan Example"],
  [
    "Personal Email Address",
    "No",
    "Personal email address.",
    "jordan@example.com",
  ],
  [
    "Organization Email Address",
    "No",
    "Work email address.",
    "jordan@company.org",
  ],
  [
    "Phone number",
    "No",
    "Phone number; preserve country prefix and leading zeroes.",
    "+1 555 0100",
  ],
  ["Gender", "No", "Gender value.", "Male, or Female"],
  ["Birth place", "No", "City/country of birth.", "Amman"],
  [
    "Birth date",
    "No",
    "Date in YYYY-MM-DD format; common day-first and Excel date values are also accepted.",
    "1992-04-15",
  ],
  ["Current residence", "No", "Current city and district.", "Amman, Abdoun"],
  [
    "Marital Status",
    "No",
    "Marital status.",
    "Single, Married, Divorced, or Widowed",
  ],
  [
    "Weekly Working Days",
    "No",
    "Number of working days per week (1-7). Defaults to 5.",
    "5",
  ],
  [
    "Weekly Working Hours",
    "Leave blank",
    "Calculated automatically from Weekly Working Days and Working Hours.",
    "5 days × 8 hours = 40",
  ],
  [
    "Working Hours",
    "No",
    "Daily shift range or daily duration.",
    "08:00 - 16:00 or 8 hours",
  ],
  [
    "ID Number",
    "No",
    "Employee identification number; use text format to preserve leading zeroes.",
    "00123456",
  ],
  [
    "Working Start Date",
    "No",
    "Employment start date in YYYY-MM-DD format; common day-first and Excel date values are also accepted.",
    "2024-02-01",
  ],
  ["Section", "No", "Department or section name.", "Human Resources"],
  ["Office/Project", "No", "Office or project name.", "Main Office"],
  [
    "Working Place (City-District)",
    "No",
    "Work location as text; this does not set the separate organization City field.",
    "Amman - Abdoun",
  ],
  ["Office Location", "No", "Office/building location.", "Building A"],
  ["Job Title", "No", "Employee's job title.", "HR Officer"],
  [
    "Permanent or volunteer",
    "No",
    "Employment type.",
    "Permanent, Volunteer, or Contract",
  ],
  ["Academic Degree", "No", "Degree or qualification.", "Bachelor's degree"],
  ["Certificate Issuer", "No", "Issuing organization.", "Example University"],
  [
    "College/Institute - Department",
    "No",
    "College/institute and department.",
    "Business Administration",
  ],
  [
    "Skills (comma separated)",
    "No",
    "Separate multiple skills with commas; quote the CSV cell.",
    "Recruitment, Employee relations",
  ],
  [
    "Job duties",
    "No",
    "Brief description of duties.",
    "Manage recruitment and employee records",
  ],
  [
    "English level (scale 1-5)",
    "No",
    "Whole-number proficiency rating from 1 to 5.",
    "4",
  ],
  [
    "Base Salary",
    "No",
    "Amount with currency; quote values containing commas in CSV.",
    "3000",
  ],
  [],
  [
    "CSV formatting",
    "Put quotes around text cells containing commas, quotes, or line breaks. Use YYYY-MM-DD for dates where possible.",
  ],
];

function encodeCsvCell(value: unknown): string {
  const text = value === undefined || value === null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function logImportAttempt(
  req: AuthenticatedRequest,
  importedCount: number,
  attemptedCount: number,
  rejectedCount: number,
): void {
  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: "CREATE",
    entityType: "Employee",
    entityId: "BULK_IMPORT",
    details: `Bulk employee CSV import processed: ${importedCount} imported, ${rejectedCount} rejected.`,
    changes: {
      after: { attemptedCount, importedCount, rejectedCount },
    },
    ipAddress: req.ip || "127.0.0.1",
  });
}

function getCsvValue(
  row: Record<string, string>,
  ...aliases: string[]
): string {
  for (const alias of aliases) {
    const value = row[normalizeHeader(alias)]?.trim();
    if (value) return value;
  }
  return "";
}

function normalizeCsvDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (/^\d{1,5}(?:\.0+)?$/.test(trimmed)) {
    const serial = Number(trimmed);
    if (serial < 1 || serial > 2_958_465) return null;
    const date = new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000);
    return date.toISOString().slice(0, 10);
  }

  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/.exec(trimmed);
  const separated = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(trimmed);
  const first = separated ? Number(separated[1]) : 0;
  const second = separated ? Number(separated[2]) : 0;
  const parts = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : separated
      ? first > 12
        ? [Number(separated[3]), second, first]
        : second > 12
          ? [Number(separated[3]), first, second]
          : [Number(separated[3]), second, first]
      : null;
  if (!parts) return null;

  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? date.toISOString().slice(0, 10)
    : null;
}

function normalizeGender(value: string): "Male" | "Female" | "Other" | null {
  const normalized = normalizeHeader(value);
  if (["male", "man", "ذكر"].includes(normalized)) return "Male";
  if (["female", "woman", "انثى"].includes(normalized)) return "Female";
  if (["other", "others", "اخرى"].includes(normalized)) return "Other";
  return value.trim() ? null : "Male";
}

function normalizeMaritalStatus(
  value: string,
): "Single" | "Married" | "Divorced" | "Widowed" | null {
  const normalized = normalizeHeader(value);
  const statuses: Record<
    string,
    "Single" | "Married" | "Divorced" | "Widowed"
  > = {
    single: "Single",
    اعزب: "Single",
    عزباء: "Single",
    married: "Married",
    متزوج: "Married",
    متزوجه: "Married",
    divorced: "Divorced",
    مطلق: "Divorced",
    مطلقه: "Divorced",
    widowed: "Widowed",
    ارمل: "Widowed",
    ارمله: "Widowed",
  };
  return statuses[normalized] || (value.trim() ? null : "Single");
}

function normalizeWorkingHours(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "08:00 - 16:00";
  const match =
    /^\s*(\d{1,2}:\d{2}\s*(?:AM|PM)?)\s*(?:-|–|—|to)\s*(\d{1,2}:\d{2}\s*(?:AM|PM)?)\s*$/i.exec(
      trimmed,
    );
  if (match) return `${match[1].trim()} - ${match[2].trim()}`;
  return /^\d+(?:[.,]\d+)?\s*(?:hours?|hrs?|h|ساعة|ساعات)?$/i.test(trimmed)
    ? trimmed
    : null;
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

  const rows = [CSV_HEADERS.map(encodeCsvCell).join(",")];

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
      emp.collegeDepartment || "",
      emp.skills || "",
      emp.jobDuties || "",
      emp.englishLevel ?? 3,
      emp.baseSalary || "",
    ];
    rows.push(row.map(encodeCsvCell).join(","));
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
    res.send(`\uFEFF${CSV_HEADERS.map(encodeCsvCell).join(",")}\r\n`);
  },
);

router.get(
  "/template-xlsx",
  authenticate,
  requirePermission("employees:write"),
  async (_req, res, next) => {
    try {
      const workbook = createXlsxWorkbookBlob([
        {
          name: "Employee Data",
          rows: [CSV_HEADERS],
        },
        {
          name: "Instructions",
          rows: IMPORT_INSTRUCTIONS,
        },
      ]);
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="iqra_hr_employee_template.xlsx"',
      );
      res.send(Buffer.from(await workbook.arrayBuffer()));
    } catch (error) {
      next(error);
    }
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
      logImportAttempt(req, 0, 0, 0);
      res.status(400).json({ error: "csvText is required in request body" });
      return;
    }

    let rows: string[][];
    try {
      rows = parseCsv(csvText);
    } catch (err) {
      logImportAttempt(req, 0, 0, 0);
      res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid CSV format.",
      });
      return;
    }
    if (rows.length < 2) {
      logImportAttempt(req, 0, 0, 0);
      res.status(400).json({
        error: "CSV must contain at least a header row and one data record.",
      });
      return;
    }

    const headers = rows[0].map((header) => header.trim());
    if (
      !headers.some((header) =>
        ["fullname"].includes(normalizeHeader(header)),
      )
    ) {
      logImportAttempt(req, 0, rows.length - 1, rows.length - 1);
      res.status(400).json({ error: "CSV is missing the Full name column." });
      return;
    }

    const importedList = [];
    const errors = [];

    for (let i = 1; i < rows.length; i++) {
      const values = rows[i];
      const rowObj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        rowObj[normalizeHeader(h)] = values[idx] || "";
      });

      const fullName = getCsvValue(rowObj, "Full name", "fullName");
      const orgEmail = getCsvValue(
        rowObj,
        "Organization Email Address",
        "orgEmail",
      );
      const jobTitle = getCsvValue(rowObj, "Job Title", "jobTitle");

      if (!fullName) {
        errors.push(`Row ${i}: Skipped due to missing Full name.`);
        continue;
      }

      const birthDateValue = getCsvValue(
        rowObj,
        "Birth date",
        "Date of birth",
        "BirthDate",
      );
      const workingStartDateValue = getCsvValue(
        rowObj,
        "Working Start Date",
        "Work Start Date",
        "Start Date",
        "workingStartDate",
      );
      const birthDate = normalizeCsvDate(birthDateValue);
      const workingStartDate = normalizeCsvDate(workingStartDateValue);
      const genderValue = getCsvValue(rowObj, "Gender");
      const gender = normalizeGender(genderValue);
      const maritalStatusValue = getCsvValue(
        rowObj,
        "Marital Status",
        "Martial Status",
        "maritalStatus",
      );
      const maritalStatus = normalizeMaritalStatus(maritalStatusValue);
      const workingHoursValue = getCsvValue(
        rowObj,
        "Working Hours",
        "Work Hours",
        "Daily Working Hours",
        "Daily Work Hours",
        "workingHours",
      );
      const workingHours = normalizeWorkingHours(workingHoursValue);
      if (birthDate === null) {
        errors.push(`Row ${i + 1}: Invalid date of birth '${birthDateValue}'.`);
        continue;
      }
      if (workingStartDate === null) {
        errors.push(
          `Row ${i + 1}: Invalid work start date '${workingStartDateValue}'.`,
        );
        continue;
      }
      if (!gender) {
        errors.push(`Row ${i + 1}: Invalid gender '${genderValue}'.`);
        continue;
      }
      if (!maritalStatus) {
        errors.push(
          `Row ${i + 1}: Invalid marital status '${maritalStatusValue}'.`,
        );
        continue;
      }
      if (!workingHours) {
        errors.push(
          `Row ${i + 1}: Invalid work hours '${workingHoursValue}'. Use a time range such as 08:00 - 16:00.`,
        );
        continue;
      }

      const weeklyWorkingDaysValue = getCsvValue(
        rowObj,
        "Weekly Working Days",
        "Weekly Work Days",
        "workingDays",
      );
      const parsedWorkingDays = Number(weeklyWorkingDaysValue);
      const weeklyWorkingDays =
        Number.isFinite(parsedWorkingDays) &&
        parsedWorkingDays >= 1 &&
        parsedWorkingDays <= 7
          ? parsedWorkingDays
          : 5;

      const qrToken = `IQRA-VERIFY-${crypto.randomBytes(6).toString("hex")}`;

      try {
        const emp = db.addEmployee({
          fullName,
          personalEmail: getCsvValue(rowObj, "Personal Email Address"),
          orgEmail,
          phone: getCsvValue(rowObj, "Phone number", "Phone"),
          gender,
          birthPlace: getCsvValue(rowObj, "Birth place", "Place of birth"),
          birthDate,
          currentResidence: getCsvValue(rowObj, "Current residence"),
          maritalStatus,
          weeklyWorkingDays,
          weeklyWorkingHours: calculateWeeklyWorkingHours(
            weeklyWorkingDays,
            workingHours,
          ),
          workingHours,
          idNumber: getCsvValue(rowObj, "ID Number"),
          workingStartDate:
            workingStartDate || new Date().toISOString().split("T")[0],
          section: getCsvValue(rowObj, "Section") || "General Services",
          officeProject:
            getCsvValue(rowObj, "Office/Project") || "Central Operations",
          workingPlace:
            getCsvValue(
              rowObj,
              "Working Place (City-District)",
              "Working Place",
            ) || "Regional Office",
          officeLocation: getCsvValue(rowObj, "Office Location") || "HQ",
          jobTitle: jobTitle || "Staff Member",
          employmentType:
            getCsvValue(rowObj, "Permanent or volunteer") === "Volunteer"
              ? "Volunteer"
              : getCsvValue(rowObj, "Permanent or volunteer") === "Contract"
                ? "Contract"
                : "Permanent",
          academicDegree:
            getCsvValue(rowObj, "Academic Degree") || "University Degree",
          certificateIssuer: getCsvValue(rowObj, "Certificate Issuer"),
          certificateFile: getCsvValue(rowObj, "Certificate (file)"),
          collegeDepartment: getCsvValue(
            rowObj,
            "College/Institute - Department",
          ),
          skills: getCsvValue(rowObj, "Skills (comma separated)", "Skills"),
          jobDuties: getCsvValue(rowObj, "Job duties", "jobDuties"),
          englishLevel:
            Number(getCsvValue(rowObj, "English level (scale 1-5)")) || 3,
          baseSalary: getCsvValue(rowObj, "Base Salary") || "$3,000",
          resumeFile: getCsvValue(rowObj, "Resume (file)"),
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

    logImportAttempt(
      req,
      importedList.length,
      rows.length - 1,
      rows.length - importedList.length - 1,
    );

    res.json({
      success: importedList.length > 0,
      attemptedCount: rows.length - 1,
      importedCount: importedList.length,
      errors,
    });
  },
);

export default router;
