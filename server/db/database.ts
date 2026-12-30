import type { NextFunction, Request, Response } from "express";
import { MongoClient, type Db, type Document } from "mongodb";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import {
  encryptField,
  decryptField,
  generateAuditHash,
} from "../services/crypto.js";
import { api } from "@/src/types/api.js";
import type {
  ClearanceApproval,
  ClearanceApprovalRole,
  ClearanceForm,
  OrganizationNode,
} from "@/src/types/index.js";

//#region Interfaces
export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role:
    | "super_admin"
    | "hr_manager"
    | "department_manager"
    | "payroll_officer"
    | "auditor";
  permissions: string[];
  employeeId?: string;
  department?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Employee {
  id: string; // e.g. IQRA-EMP-1001
  organizationNodeId?: string;
  fullName: string;
  personalEmail: string; // Encrypted at rest
  orgEmail: string;
  phone: string;
  gender: "Male" | "Female" | "Other";
  birthPlace: string;
  birthDate: string;
  currentResidence: string;
  maritalStatus: "Single" | "Married" | "Divorced" | "Widowed";
  weeklyWorkingDays: number;
  weeklyWorkingHours: number;
  workingHours: string; // e.g. "08:00 - 16:00"
  idNumber: string; // Encrypted at rest
  workingStartDate: string;
  section: string; // Department
  countryId?: string;
  country?: string;
  cityId?: string;
  city?: string;
  officeId?: string;
  projectId?: string;
  subProjectId?: string;
  isManager?: boolean;
  officeProject: string;
  workingPlace: string; // City-District
  officeLocation: string;
  jobTitle: string;
  employmentType: "Permanent" | "Volunteer" | "Contract";
  academicDegree: string;
  certificateIssuer: string;
  certificateFile: string;
  collegeDepartment: string;
  skills: string; // Comma-separated
  englishLevel: number; // 1 to 5
  baseSalary: string; // Encrypted at rest (e.g. "$4,200 / month")
  annualVacationLimitDays?: number;
  resumeFile: string;
  jobDuties: string; // Comma-separated job duties list
  avatarUrl?: string;
  status: "Active" | "On Leave" | "Suspended" | "Terminated";
  departureDate?: string;
  qrCodeToken: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustodyAsset {
  id: string; // e.g. AST-1001
  employeeId: string;
  employeeName: string;
  name: string; // Asset name
  category: string; // Dynamic list
  brand: string; // Dynamic list
  serialNumber: string; // Unique
  specs: string; // Specifications
  purchaseDate: string; // YYYY-MM-DD
  purchasePrice: number;
  currency: string;
  warrantyStatus: "Valid" | "Expired" | "No Warranty";
  warrantyExpiryDate?: string;
  notes?: string;
  assignedDate: string;
  status: "Assigned" | "Returned" | "Damaged" | "Lost";
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // HH:mm
  checkOut: string; // HH:mm
  status: "Present" | "Late" | "Absent" | "On Leave" | "Remote";
  hoursWorked: number;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export interface SalaryRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  payPeriod: string; // e.g. "October 2026"
  baseSalary: number;
  financialBonus: number; // Financial Bonus / مكافأة مالية
  responsibilityAllowance: number; // Responsibility Allowance / بدل مسؤولية
  absenceDeduction: number; // Absence Deduction / خصم غياب
  advanceDeduction: number; // Advance Deduction / خصم سلفة
  otherDeduction?: number;
  total: number; // Total / الإجمالي
  allowances: number;
  deductions: number;
  netSalary: number;
  currency: string;
  paymentStatus: "Paid" | "Pending" | "Processing";
  paymentDate?: string;
  notes?: string;
  approvedBy: string;
  createdAt: string;
}

export interface AdvanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  payPeriod: string;
  amount: number;
  notes: string;
  recordedBy: string;
  createdAt: string;
}

export interface PayrollSettings {
  advanceLimitPercentage: number;
}

export interface DepartmentPayrollRow {
  employeeId: string;
  employeeName: string;
  jobTitle: string;
  officeProject: string;
  baseSalary: number;
  financialBonus: number;
  responsibilityAllowance: number;
  absenceDeduction: number;
  advanceDeduction: number;
  otherDeduction: number;
  netSalary: number;
  notes: string;
}

export interface DepartmentPayrollSubmission {
  id: string;
  payPeriod: string;
  department: string;
  rows: DepartmentPayrollRow[];
  status: "Draft" | "Submitted" | "Approved" | "Rejected";
  createdBy: string;
  submittedBy?: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VacationRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  startDate: string;
  endDate: string;
  days: number;
  year: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  requestedBy: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action:
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "LOGIN"
    | "EXPORT"
    | "ACCESS_SENSITIVE";
  entityType:
    | "Employee"
    | "Salary"
    | "Attendance"
    | "User"
    | "System"
    | "Asset"
    | "Clearance";
  entityId: string;
  details: string;
  changes?: {
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  };
  ipAddress: string;
  integrityHash: string;
}

interface DatabaseSchema {
  users: User[];
  employees: Employee[];
  departedEmployees: Employee[];
  assets: CustodyAsset[];
  categories: string[];
  brands: string[];
  attendance: AttendanceRecord[];
  salaries: SalaryRecord[];
  advanceRecords: AdvanceRecord[];
  payrollSettings: PayrollSettings;
  departmentPayrollSubmissions: DepartmentPayrollSubmission[];
  vacationRequests: VacationRequest[];
  organizationNodes: OrganizationNode[];
  clearanceForms: ClearanceForm[];
  auditLogs: AuditLog[];
}

interface MongoRecord extends Document {
  _id: string;
  [key: string]: unknown;
}

interface MongoStringRecord extends MongoRecord {
  value: string;
}
//#endregion

const INITIAL_CATEGORIES = [
  "أجهزة حاسوب محمولة / Laptops",
  "أجهزة حاسوب مكتبية / Desktop PCs",
  "شاشات عرض / Monitors & Displays",
  "هواتف وأجهزة لوحية / Mobile & Tablets",
  "معدات شبكات وخوادم / Networking & Servers",
  "أجهزة طباعة وماسحات / Printers & Scanners",
  "أثاث ومكاتب / Office Furniture",
  "مركبات وسيارات / Company Vehicles",
  "بطاقات وصول ومفاتيح أمان / Access Keys",
];
const APPLICATION_DATA_VERSION_ID = "application-data-version";

const INITIAL_BRANDS = [
  "Apple",
  "Dell",
  "Lenovo",
  "HP",
  "Samsung",
  "LG",
  "Sony",
  "Cisco",
  "Canon",
  "Toyota",
  "Herman Miller",
  "Microsoft",
  "ASUS",
];

class DatabaseEngine {
  private data: DatabaseSchema = {
    users: [],
    employees: [],
    departedEmployees: [],
    assets: [],
    categories: [],
    brands: [],
    attendance: [],
    salaries: [],
    advanceRecords: [],
    payrollSettings: { advanceLimitPercentage: 30 },
    departmentPayrollSubmissions: [],
    vacationRequests: [],
    organizationNodes: [],
    clearanceForms: [],
    auditLogs: [],
  };
  private mongoClient?: MongoClient;
  private mongoDatabase?: Db;
  private dirty = false;
  private dataVersion: string | null = null;
  private requestQueue: Promise<void> = Promise.resolve();

  public async connect(): Promise<void> {
    const uri = api.MONGODB_URI?.trim();
    if (!uri) {
      throw new Error("MONGODB_URI must be configured to start the server.");
    }

    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    try {
      await client.connect();
      this.mongoClient = client;
      this.mongoDatabase = client.db(api.MONGODB_DB_NAME?.trim() || undefined);
      await this.migrateLegacyOrganization();
      await this.refreshFromMongo();

      const isEmpty = Object.entries(this.data).every(
        ([key, value]) =>
          key === "payrollSettings" ||
          (Array.isArray(value) && value.length === 0),
      );
      if (isEmpty) {
        this.seedInitialRecords();
        await this.persist();
      }
    } catch (error) {
      try {
        await client.close();
      } catch (closeError) {
        console.error(
          "Failed to close MongoDB after startup error:",
          closeError,
        );
      }
      throw error;
    }
  }

  private async loadRecords<T extends { id: string }>(
    name: string,
  ): Promise<T[]> {
    const records = await this.mongoDatabase!.collection<MongoRecord>(name)
      .find({})
      .toArray();
    return records.map((record) => {
      const { _id: _mongoId, ...value } = record;
      return value as T;
    });
  }

  private async readDataVersion(): Promise<string | null> {
    if (!this.mongoDatabase) throw new Error("MongoDB is not connected.");
    const record = await this.mongoDatabase
      .collection<MongoRecord>("settings")
      .findOne(
        { _id: APPLICATION_DATA_VERSION_ID },
        { projection: { version: 1 } },
      );
    return typeof record?.version === "string" ? record.version : null;
  }

  private async refreshIfChanged(): Promise<void> {
    if ((await this.readDataVersion()) !== this.dataVersion) {
      await this.refreshFromMongo();
    }
  }

  private async refreshFromMongo(): Promise<void> {
    if (!this.mongoDatabase) throw new Error("MongoDB is not connected.");

    const [
      users,
      employees,
      assets,
      categories,
      brands,
      attendance,
      salaries,
      advanceRecords,
      payrollSettings,
      departmentPayrollSubmissions,
      vacationRequests,
      departedEmployees,
      organizationNodes,
      clearanceForms,
      auditLogs,
      applicationDataVersion,
    ] = await Promise.all([
      this.loadRecords<User>("users"),
      this.loadRecords<Employee>("employees"),
      this.loadRecords<CustodyAsset>("assets"),
      this.mongoDatabase
        .collection<MongoStringRecord>("categories")
        .find({})
        .toArray(),
      this.mongoDatabase
        .collection<MongoStringRecord>("brands")
        .find({})
        .toArray(),
      this.loadRecords<AttendanceRecord>("attendance"),
      this.loadRecords<SalaryRecord>("salaries"),
      this.loadRecords<AdvanceRecord>("advanceRecords"),
      this.mongoDatabase
        .collection<MongoRecord & PayrollSettings>("settings")
        .findOne({ _id: "payroll" }),
      this.loadRecords<DepartmentPayrollSubmission>(
        "departmentPayrollSubmissions",
      ),
      this.loadRecords<VacationRequest>("vacationRequests"),
      this.loadRecords<Employee>("departedEmployees"),
      this.loadRecords<OrganizationNode>("organizationNodes"),
      this.loadRecords<ClearanceForm>("clearanceForms"),
      this.loadRecords<AuditLog>("auditLogs"),
      this.mongoDatabase
        .collection<MongoRecord>("settings")
        .findOne(
          { _id: APPLICATION_DATA_VERSION_ID },
          { projection: { version: 1 } },
        ),
    ]);

    this.data = {
      users,
      employees,
      departedEmployees,
      assets,
      categories: categories.map((record) => record.value),
      brands: brands.map((record) => record.value),
      attendance,
      salaries,
      advanceRecords,
      payrollSettings: {
        advanceLimitPercentage: payrollSettings?.advanceLimitPercentage ?? 30,
      },
      departmentPayrollSubmissions,
      vacationRequests,
      organizationNodes,
      clearanceForms,
      auditLogs,
    };
    this.dataVersion =
      typeof applicationDataVersion?.version === "string"
        ? applicationDataVersion.version
        : null;
    this.dirty = false;
  }

  private async migrateLegacyOrganization(): Promise<void> {
    if (!this.mongoDatabase) throw new Error("MongoDB is not connected.");
    const release = await this.acquireMongoLock();
    try {
      const settings = this.mongoDatabase.collection<MongoRecord>("settings");
      const migration = await settings.findOne({
        _id: "organization-hierarchy-v2",
      });
      if (migration) return;

      const unsetFields = {
        countryId: "",
        country: "",
        cityId: "",
        city: "",
        officeId: "",
        projectId: "",
        subProjectId: "",
        organizationNodeId: "",
      } as const;
      const clearLegacyLabels = {
        section: "",
        officeProject: "",
        workingPlace: "",
        officeLocation: "",
        isManager: false,
      };
      await settings.updateOne(
        { _id: APPLICATION_DATA_VERSION_ID },
        { $set: { version: randomUUID() } },
        { upsert: true },
      );
      await Promise.all([
        this.mongoDatabase
          .collection<MongoRecord>("employees")
          .updateMany({}, { $unset: unsetFields, $set: clearLegacyLabels }),
        this.mongoDatabase
          .collection<MongoRecord>("departedEmployees")
          .updateMany({}, { $unset: unsetFields, $set: clearLegacyLabels }),
        this.mongoDatabase.collection("projects").deleteMany({}),
        settings.deleteOne({ _id: "organization" }),
        this.mongoDatabase
          .collection<MongoRecord>("users")
          .updateMany({}, { $unset: { department: "" } }),
      ]);
      await settings.updateOne(
        { _id: "organization-hierarchy-v2" },
        { $set: { migratedAt: new Date().toISOString() } },
        { upsert: true },
      );

    } finally {
      await release();
    }
  }

  private async persistRecords<T extends { id: string }>(
    name: string,
    records: T[],
  ): Promise<void> {
    const collection = this.mongoDatabase!.collection<MongoRecord>(name);
    if (records.length > 0) {
      await collection.bulkWrite(
        records.map((record) => ({
          updateOne: {
            filter: { _id: record.id },
            update: {
              $set: record,
              $setOnInsert: { _id: record.id },
            },
            upsert: true,
          },
        })),
      );
    }
    await collection.deleteMany(
      records.length > 0
        ? { _id: { $nin: records.map((record) => record.id) } }
        : {},
    );
  }

  private async persistStringRecords(
    name: string,
    values: string[],
  ): Promise<void> {
    const collection = this.mongoDatabase!.collection<MongoStringRecord>(name);
    if (values.length > 0) {
      await collection.bulkWrite(
        values.map((value) => ({
          updateOne: {
            filter: { _id: value },
            update: {
              $set: { value },
              $setOnInsert: { _id: value },
            },
            upsert: true,
          },
        })),
      );
    }
    await collection.deleteMany(
      values.length > 0 ? { _id: { $nin: values } } : {},
    );
  }

  private async persist(): Promise<void> {
    if (!this.dirty) return;
    if (!this.mongoDatabase) throw new Error("MongoDB is not connected.");

    const version = randomUUID();
    await this.mongoDatabase
      .collection<MongoRecord>("settings")
      .updateOne(
        { _id: APPLICATION_DATA_VERSION_ID },
        { $set: { version } },
        { upsert: true },
      );
    this.dataVersion = version;
    await Promise.all([
      this.persistRecords("users", this.data.users),
      this.persistRecords("employees", this.data.employees),
      this.persistRecords("departedEmployees", this.data.departedEmployees),
      this.persistRecords("assets", this.data.assets),
      this.persistRecords("attendance", this.data.attendance),
      this.persistRecords("salaries", this.data.salaries),
      this.persistRecords("advanceRecords", this.data.advanceRecords),
      this.persistRecords(
        "departmentPayrollSubmissions",
        this.data.departmentPayrollSubmissions,
      ),
      this.persistRecords("vacationRequests", this.data.vacationRequests),
      this.persistRecords("organizationNodes", this.data.organizationNodes),
      this.persistRecords("clearanceForms", this.data.clearanceForms),
      this.persistRecords("auditLogs", this.data.auditLogs),
      this.persistStringRecords("categories", this.data.categories),
      this.persistStringRecords("brands", this.data.brands),
      this.mongoDatabase
        .collection<MongoRecord & PayrollSettings>("settings")
        .updateOne(
          { _id: "payroll" },
          {
            $set: {
              advanceLimitPercentage:
                this.data.payrollSettings.advanceLimitPercentage,
            },
            $setOnInsert: { _id: "payroll" },
          },
          { upsert: true },
        ),
    ]);
    this.dirty = false;
  }

  private async acquireMongoLock(): Promise<() => Promise<void>> {
    if (!this.mongoDatabase) throw new Error("MongoDB is not connected.");

    const locks = this.mongoDatabase.collection<MongoRecord>("locks");
    const owner = randomUUID();
    const leaseDurationMs = 60000;
    const acquisitionTimeoutMs = 30000;
    const acquisitionDeadline = Date.now() + acquisitionTimeoutMs;
    let acquired = false;

    while (Date.now() < acquisitionDeadline) {
      try {
        const result = await locks.updateOne(
          {
            _id: "application-data",
            $or: [
              { expiresAt: { $lte: new Date() } },
              { expiresAt: { $exists: false } },
              { expiresAt: null },
            ],
          },
          {
            $set: {
              owner,
              expiresAt: new Date(Date.now() + leaseDurationMs),
            },
          },
          { upsert: true },
        );
        if (result.modifiedCount === 1 || result.upsertedCount === 1) {
          acquired = true;
          break;
        }
      } catch (error) {
        if (
          typeof error !== "object" ||
          error === null ||
          !("code" in error) ||
          error.code !== 11000
        ) {
          throw error;
        }
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    if (!acquired) {
      throw new Error(
        "Timed out waiting for the shared MongoDB application lock.",
      );
    }

    const heartbeat = setInterval(() => {
      void locks
        .updateOne(
          { _id: "application-data", owner },
          { $set: { expiresAt: new Date(Date.now() + leaseDurationMs) } },
        )
        .catch((error: unknown) =>
          console.error("Failed to renew the MongoDB request lock:", error),
        );
    }, leaseDurationMs / 3);

    return async () => {
      clearInterval(heartbeat);
      await locks.deleteOne({ _id: "application-data", owner });
    };
  }

  public middleware() {
    return async (_req: Request, res: Response, next: NextFunction) => {
      let releaseRequest!: () => void;
      const previousRequest = this.requestQueue;
      this.requestQueue = new Promise<void>((resolve) => {
        releaseRequest = resolve;
      });
      await previousRequest;

      let releaseMongoLock: (() => Promise<void>) | undefined;
      try {
        releaseMongoLock = await this.acquireMongoLock();
        await this.refreshIfChanged();
      } catch (error) {
        if (releaseMongoLock) {
          try {
            await releaseMongoLock();
          } catch (releaseError) {
            console.error(
              "Failed to release the MongoDB request lock:",
              releaseError,
            );
          }
        }
        releaseRequest();
        next(error);
        return;
      }

      const releaseAll = async () => {
        try {
          await releaseMongoLock!();
        } finally {
          releaseRequest();
        }
      };
      const originalSend = res.send.bind(res);
      let responseStarted = false;
      res.send = ((...args: Parameters<Response["send"]>) => {
        if (responseStarted) return res;
        responseStarted = true;
        void this.persist()
          .then(() => {
            void releaseAll()
              .catch((error: unknown) =>
                console.error(
                  "Failed to release the MongoDB request lock:",
                  error,
                ),
              )
              .finally(() => originalSend(...args));
          })
          .catch((error: unknown) => {
            console.error("Failed to persist request to MongoDB:", error);
            void releaseAll().catch((releaseError: unknown) =>
              console.error(
                "Failed to release the MongoDB request lock:",
                releaseError,
              ),
            );
            if (res.headersSent) {
              res.destroy(
                error instanceof Error
                  ? error
                  : new Error("MongoDB persistence failed."),
              );
              return;
            }
            res.statusCode = 503;
            res.removeHeader("Content-Length");
            res.removeHeader("Content-Disposition");
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            originalSend(
              JSON.stringify({
                error: "The database operation could not be saved.",
              }),
            );
          });
        return res;
      }) as Response["send"];

      res.once("close", () => {
        if (responseStarted) return;
        responseStarted = true;
        void this.persist()
          .catch((error: unknown) =>
            console.error("Failed to persist request to MongoDB:", error),
          )
          .finally(() => {
            void releaseAll().catch((error: unknown) =>
              console.error(
                "Failed to release the MongoDB request lock:",
                error,
              ),
            );
          });
      });
      next();
    };
  }

  private seedInitialRecords(): void {
    const initialAdminPassword = api.INITIAL_ADMIN_PASSWORD;
    if (!initialAdminPassword || initialAdminPassword.length < 12) {
      throw new Error(
        "Set INITIAL_ADMIN_PASSWORD to a value with at least 12 characters before initializing MongoDB.",
      );
    }

    const now = new Date().toISOString();
    this.data.users = [
      {
        id: "USR-001",
        username: "admin",
        email: "hr.iqra@iqracharity.org",
        fullName: "عبد الرحمن أبو بكر",
        passwordHash: bcrypt.hashSync(initialAdminPassword, 12),
        role: "super_admin",
        permissions: [
          "employees:read",
          "employees:write",
          "employees:delete",
          "salary:read_sensitive",
          "salary:write",
          "attendance:manage",
          "audit:read",
          "users:manage",
          "cards:print",
          "assets:manage",
        ],
        isActive: true,
        createdAt: now,
      },
    ];
    this.data.categories = [...INITIAL_CATEGORIES];
    this.data.brands = [...INITIAL_BRANDS];
    this.save();
  }

  public save(): void {
    this.dirty = true;
  }
  // --- Users ---
  public getUsers(): User[] {
    return this.data.users;
  }

  public getOrganizationNodes(): OrganizationNode[] {
    return this.data.organizationNodes;
  }

  public saveOrganizationNodes(nodes: OrganizationNode[]): void {
    this.data.organizationNodes = nodes;
    this.save();
  }

  public getUserByUsername(username: string): User | undefined {
    return this.data.users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase(),
    );
  }

  public getUserById(id: string): User | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public addUser(user: Omit<User, "id" | "createdAt">): User {
    const nextNumber =
      this.data.users.reduce((highest, current) => {
        const number = Number(current.id.replace(/^USR-/, ""));
        return Number.isFinite(number) ? Math.max(highest, number) : highest;
      }, 0) + 1;
    const newUser: User = {
      ...user,
      id: `USR-${String(nextNumber).padStart(3, "0")}`,
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  public updateUser(
    id: string,
    updates: Partial<Omit<User, "id" | "createdAt">>,
  ): User | null {
    const user = this.getUserById(id);
    if (!user) return null;
    Object.assign(user, updates);
    user.updatedAt = new Date().toISOString();
    this.save();
    return user;
  }

  // --- Employees ---
  public getEmployees(options?: { decryptSensitive?: boolean }): Employee[] {
    const decrypt = options?.decryptSensitive ?? false;
    return this.data.employees.map((emp) => {
      if (decrypt) {
        return {
          ...emp,
          personalEmail: decryptField(emp.personalEmail),
          idNumber: decryptField(emp.idNumber),
          baseSalary: decryptField(emp.baseSalary),
        };
      } else {
        return {
          ...emp,
          personalEmail: emp.personalEmail.startsWith("enc:")
            ? "••••••@••••••.com"
            : emp.personalEmail,
          idNumber: emp.idNumber.startsWith("enc:")
            ? "••••••••••"
            : emp.idNumber,
          baseSalary: emp.baseSalary.startsWith("enc:")
            ? "•••••• (محجوب / Restricted)"
            : emp.baseSalary,
        };
      }
    });
  }

  public getRawEmployeeById(id: string): Employee | undefined {
    return this.data.employees.find((e) => e.id === id);
  }

  public getDepartedEmployees(options?: {
    decryptSensitive?: boolean;
  }): Employee[] {
    const decrypt = options?.decryptSensitive ?? false;
    return this.data.departedEmployees.map((emp) =>
      decrypt
        ? {
            ...emp,
            personalEmail: decryptField(emp.personalEmail),
            idNumber: decryptField(emp.idNumber),
            baseSalary: decryptField(emp.baseSalary),
          }
        : {
            ...emp,
            personalEmail: emp.personalEmail.startsWith("enc:")
              ? "••••••@••••••.com"
              : emp.personalEmail,
            idNumber: emp.idNumber.startsWith("enc:")
              ? "••••••••••"
              : emp.idNumber,
            baseSalary: emp.baseSalary.startsWith("enc:")
              ? "•••••• (محجوب / Restricted)"
              : emp.baseSalary,
          },
    );
  }

  public archiveDepartedEmployee(
    employee: Employee,
    departureDate: string,
  ): void {
    const existing = this.data.departedEmployees.find(
      (record) => record.id === employee.id,
    );
    if (existing) {
      existing.departureDate = departureDate;
      existing.status = "Terminated";
      existing.updatedAt = new Date().toISOString();
    } else {
      this.data.departedEmployees.push({
        ...employee,
        departureDate,
        status: "Terminated",
        updatedAt: new Date().toISOString(),
      });
    }
    this.save();
  }

  public setEmployeeVacationLimit(id: string, days: number): Employee | null {
    const employee = this.data.employees.find((record) => record.id === id);
    if (!employee) return null;
    employee.annualVacationLimitDays = days;
    employee.updatedAt = new Date().toISOString();
    this.save();
    return employee;
  }

  public getEmployeeById(
    id: string,
    options?: { decryptSensitive?: boolean },
  ): Employee | undefined {
    const emp = this.data.employees.find((e) => e.id === id);
    if (!emp) return undefined;

    const decrypt = options?.decryptSensitive ?? false;
    if (decrypt) {
      return {
        ...emp,
        personalEmail: decryptField(emp.personalEmail),
        idNumber: decryptField(emp.idNumber),
        baseSalary: decryptField(emp.baseSalary),
      };
    }

    return {
      ...emp,
      personalEmail: emp.personalEmail.startsWith("enc:")
        ? "••••••@••••••.com"
        : emp.personalEmail,
      idNumber: emp.idNumber.startsWith("enc:") ? "••••••••••" : emp.idNumber,
      baseSalary: emp.baseSalary.startsWith("enc:")
        ? "•••••• (محجوب / Restricted)"
        : emp.baseSalary,
    };
  }

  public addEmployee(
    employeeData: Omit<Employee, "id" | "createdAt" | "updatedAt">,
  ): Employee {
    const existingEmployees = [
      ...this.data.employees,
      ...this.data.departedEmployees,
    ];
    const existingIds = new Set(
      existingEmployees.map((employee) => employee.id),
    );
    const highestNumber = existingEmployees.reduce((highest, employee) => {
      const match = /^IQRA-EMP-(\d+)$/.exec(employee.id);
      const number = match ? Number(match[1]) : NaN;
      return Number.isSafeInteger(number) ? Math.max(highest, number) : highest;
    }, 1000);
    let nextNumber = highestNumber + 1;
    let id = `IQRA-EMP-${nextNumber}`;
    while (existingIds.has(id)) {
      nextNumber += 1;
      id = `IQRA-EMP-${nextNumber}`;
    }
    const now = new Date().toISOString();

    const newEmp: Employee = {
      ...employeeData,
      id,
      jobDuties: employeeData.jobDuties || "",
      personalEmail: encryptField(employeeData.personalEmail),
      idNumber: encryptField(employeeData.idNumber),
      baseSalary: encryptField(employeeData.baseSalary),
      annualVacationLimitDays: employeeData.annualVacationLimitDays ?? 21,
      createdAt: now,
      updatedAt: now,
    };

    this.data.employees.push(newEmp);
    this.save();
    return newEmp;
  }

  public updateEmployee(
    id: string,
    updates: Partial<Employee>,
  ): Employee | null {
    const index = this.data.employees.findIndex((e) => e.id === id);
    if (index === -1) return null;

    const current = this.data.employees[index];
    const updated: Employee = {
      ...current,
      ...updates,
      id: current.id,
      jobDuties:
        updates.jobDuties !== undefined ? updates.jobDuties : current.jobDuties,
      personalEmail:
        updates.personalEmail !== undefined
          ? encryptField(updates.personalEmail)
          : current.personalEmail,
      idNumber:
        updates.idNumber !== undefined
          ? encryptField(updates.idNumber)
          : current.idNumber,
      baseSalary:
        updates.baseSalary !== undefined
          ? encryptField(updates.baseSalary)
          : current.baseSalary,
      updatedAt: new Date().toISOString(),
    };

    this.data.employees[index] = updated;
    this.save();
    return updated;
  }

  public deleteEmployee(id: string): boolean {
    const index = this.data.employees.findIndex((e) => e.id === id);
    if (index === -1) return false;

    const [employee] = this.data.employees.splice(index, 1);
    this.archiveDepartedEmployee(
      employee,
      new Date().toISOString().slice(0, 10),
    );
    this.save();
    return true;
  }

  // --- Custody Assets ---
  public getAssets(options?: {
    employeeId?: string;
    search?: string;
    category?: string;
    brand?: string;
    status?: string;
  }): CustodyAsset[] {
    let list = [...(this.data.assets || [])];

    if (options?.employeeId) {
      list = list.filter((a) => a.employeeId === options.employeeId);
    }
    if (options?.category && options.category !== "ALL") {
      list = list.filter((a) => a.category === options.category);
    }
    if (options?.brand && options.brand !== "ALL") {
      list = list.filter((a) => a.brand === options.brand);
    }
    if (options?.status && options.status !== "ALL") {
      list = list.filter((a) => a.status === options.status);
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.serialNumber.toLowerCase().includes(q) ||
          a.employeeName.toLowerCase().includes(q) ||
          a.id.toLowerCase().includes(q) ||
          a.specs.toLowerCase().includes(q),
      );
    }

    return list.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  public getAssetById(id: string): CustodyAsset | undefined {
    return (this.data.assets || []).find((a) => a.id === id);
  }

  public isSerialNumberUnique(serial: string, excludeId?: string): boolean {
    const normalized = serial.trim().toLowerCase();
    return !(this.data.assets || []).some(
      (a) =>
        a.serialNumber.trim().toLowerCase() === normalized &&
        a.id !== excludeId,
    );
  }

  public addAsset(
    assetData: Omit<CustodyAsset, "id" | "createdAt" | "updatedAt">,
  ): CustodyAsset {
    const nextNumber = (this.data.assets || []).length + 1001;
    const id = `AST-${nextNumber}`;
    const now = new Date().toISOString();

    const newAsset: CustodyAsset = {
      ...assetData,
      id,
      createdAt: now,
      updatedAt: now,
    };

    if (!this.data.assets) this.data.assets = [];
    this.data.assets.push(newAsset);
    if (
      assetData.category &&
      !this.data.categories.includes(assetData.category)
    ) {
      this.data.categories.push(assetData.category);
    }
    if (assetData.brand && !this.data.brands.includes(assetData.brand)) {
      this.data.brands.push(assetData.brand);
    }
    this.save();
    return newAsset;
  }

  public updateAsset(
    id: string,
    updates: Partial<CustodyAsset>,
  ): CustodyAsset | null {
    if (!this.data.assets) return null;
    const index = this.data.assets.findIndex((a) => a.id === id);
    if (index === -1) return null;

    const current = this.data.assets[index];
    const updated: CustodyAsset = {
      ...current,
      ...updates,
      id: current.id,
      updatedAt: new Date().toISOString(),
    };

    this.data.assets[index] = updated;

    if (updates.category && !this.data.categories.includes(updates.category)) {
      this.data.categories.push(updates.category);
    }
    if (updates.brand && !this.data.brands.includes(updates.brand)) {
      this.data.brands.push(updates.brand);
    }
    this.save();
    return updated;
  }

  public deleteAsset(id: string): boolean {
    if (!this.data.assets) return false;
    const index = this.data.assets.findIndex((a) => a.id === id);
    if (index === -1) return false;

    this.data.assets.splice(index, 1);
    this.save();
    return true;
  }

  public getCategories(): string[] {
    return this.data.categories;
  }

  public addCategory(cat: string): string[] {
    const trimmed = cat.trim();
    if (trimmed && !this.data.categories.includes(trimmed)) {
      this.data.categories.push(trimmed);
      this.save();
    }
    return this.data.categories;
  }

  public getBrands(): string[] {
    return this.data.brands;
  }

  public addBrand(brand: string): string[] {
    const trimmed = brand.trim();
    if (trimmed && !this.data.brands.includes(trimmed)) {
      this.data.brands.push(trimmed);
      this.save();
    }
    return this.data.brands;
  }

  // --- Attendance ---
  public getAttendance(): AttendanceRecord[] {
    return this.data.attendance;
  }

  public addAttendance(
    record: Omit<AttendanceRecord, "id" | "createdAt">,
  ): AttendanceRecord {
    const id = `ATT-${Date.now()}`;
    const now = new Date().toISOString();
    const newRecord: AttendanceRecord = {
      ...record,
      id,
      createdAt: now,
    };
    this.data.attendance.unshift(newRecord);
    this.save();
    return newRecord;
  }

  // --- Salary ---
  public getSalaries(): SalaryRecord[] {
    return this.data.salaries.map((s) => {
      const baseSalary = Number(s.baseSalary) || 0;
      const financialBonus = Number(s.financialBonus) || 0;
      const responsibilityAllowance =
        s.responsibilityAllowance !== undefined
          ? Number(s.responsibilityAllowance)
          : (Number(s.allowances) || 0) - financialBonus;
      const absenceDeduction = Number(s.absenceDeduction) || 0;
      const advanceDeduction =
        s.advanceDeduction !== undefined
          ? Number(s.advanceDeduction)
          : (Number(s.deductions) || 0) - absenceDeduction;
      const total =
        s.total !== undefined
          ? Number(s.total)
          : s.netSalary !== undefined
            ? Number(s.netSalary)
            : baseSalary +
              financialBonus +
              responsibilityAllowance -
              absenceDeduction -
              advanceDeduction;

      return {
        ...s,
        baseSalary,
        financialBonus,
        responsibilityAllowance: Math.max(0, responsibilityAllowance),
        absenceDeduction,
        advanceDeduction: Math.max(0, advanceDeduction),
        total,
        allowances:
          s.allowances ?? financialBonus + Math.max(0, responsibilityAllowance),
        deductions:
          s.deductions ?? absenceDeduction + Math.max(0, advanceDeduction),
        netSalary: s.netSalary ?? total,
      };
    });
  }

  public addSalaryRecord(
    record: Omit<SalaryRecord, "id" | "createdAt">,
  ): SalaryRecord {
    const id = `SAL-${Date.now()}`;
    const now = new Date().toISOString();
    const newRecord: SalaryRecord = {
      ...record,
      id,
      createdAt: now,
    };
    this.data.salaries.unshift(newRecord);
    this.save();
    return newRecord;
  }

  public getAdvanceRecords(): AdvanceRecord[] {
    return this.data.advanceRecords;
  }

  public addAdvanceRecord(
    record: Omit<AdvanceRecord, "id" | "createdAt">,
  ): AdvanceRecord {
    const now = new Date().toISOString();
    const newRecord: AdvanceRecord = {
      ...record,
      id: `ADV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: now,
    };
    this.data.advanceRecords.unshift(newRecord);
    this.save();
    return newRecord;
  }

  public getPayrollSettings(): PayrollSettings {
    return this.data.payrollSettings;
  }

  public getVacationRequests(): VacationRequest[] {
    return this.data.vacationRequests;
  }

  public addVacationRequest(
    request: Omit<VacationRequest, "id" | "createdAt">,
  ): VacationRequest {
    const newRequest: VacationRequest = {
      ...request,
      id: `VAC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    };
    this.data.vacationRequests.unshift(newRequest);
    this.save();
    return newRequest;
  }

  public updateVacationRequest(
    id: string,
    updates: Pick<VacationRequest, "status" | "reviewedBy" | "reviewedAt">,
  ): VacationRequest | null {
    const request = this.data.vacationRequests.find(
      (record) => record.id === id,
    );
    if (!request) return null;
    Object.assign(request, updates);
    request.updatedAt = new Date().toISOString();
    this.save();
    return request;
  }

  public getClearanceForms(): ClearanceForm[] {
    return this.data.clearanceForms;
  }

  public addClearanceForm(
    form: Omit<ClearanceForm, "id" | "createdAt" | "updatedAt">,
  ): ClearanceForm {
    const now = new Date().toISOString();
    const newForm: ClearanceForm = {
      ...form,
      id: `CLR-${randomUUID()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.data.clearanceForms.unshift(newForm);
    this.save();
    return newForm;
  }

  public approveClearanceForm(
    id: string,
    role: ClearanceApprovalRole,
    approval: ClearanceApproval,
  ): ClearanceForm | null {
    const form = this.data.clearanceForms.find((record) => record.id === id);
    if (!form) return null;
    form.approvals[role] = approval;
    form.updatedAt = new Date().toISOString();
    this.save();
    return form;
  }

  public updatePayrollSettings(
    updates: Partial<PayrollSettings>,
  ): PayrollSettings {
    this.data.payrollSettings = {
      ...this.data.payrollSettings,
      ...updates,
    };
    this.save();
    return this.data.payrollSettings;
  }

  public getDepartmentPayrollSubmissions(): DepartmentPayrollSubmission[] {
    return this.data.departmentPayrollSubmissions;
  }

  public getDepartmentPayrollSubmission(
    department: string,
    payPeriod: string,
  ): DepartmentPayrollSubmission | undefined {
    const normalizedDepartment = department.trim().toLocaleLowerCase();
    return this.data.departmentPayrollSubmissions.find(
      (submission) =>
        submission.payPeriod === payPeriod &&
        submission.department.trim().toLocaleLowerCase() ===
          normalizedDepartment,
    );
  }

  public saveDepartmentPayrollSubmission(
    submission: Omit<
      DepartmentPayrollSubmission,
      "id" | "createdAt" | "updatedAt"
    >,
  ): DepartmentPayrollSubmission {
    const existing = this.getDepartmentPayrollSubmission(
      submission.department,
      submission.payPeriod,
    );
    const now = new Date().toISOString();
    if (existing) {
      Object.assign(existing, submission, { updatedAt: now });
      this.save();
      return existing;
    }

    const created: DepartmentPayrollSubmission = {
      ...submission,
      id: `DPS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: now,
      updatedAt: now,
    };
    this.data.departmentPayrollSubmissions.unshift(created);
    this.save();
    return created;
  }

  public updateDepartmentPayrollSubmission(
    id: string,
    updates: Partial<
      Pick<
        DepartmentPayrollSubmission,
        | "rows"
        | "status"
        | "submittedBy"
        | "submittedAt"
        | "reviewedBy"
        | "reviewedAt"
        | "reviewNotes"
      >
    >,
  ): DepartmentPayrollSubmission | null {
    const submission = this.data.departmentPayrollSubmissions.find(
      (record) => record.id === id,
    );
    if (!submission) return null;
    Object.assign(submission, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return submission;
  }

  // --- Audit ---
  public getAuditLogs(): AuditLog[] {
    return [...this.data.auditLogs].sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }

  public logAudit(
    entry: Omit<AuditLog, "id" | "timestamp" | "integrityHash">,
  ): AuditLog {
    const id = `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const timestamp = new Date().toISOString();
    const payload = JSON.stringify({ id, timestamp, ...entry });
    const integrityHash = generateAuditHash(payload);

    const fullLog: AuditLog = {
      id,
      timestamp,
      ...entry,
      integrityHash,
    };

    this.data.auditLogs.unshift(fullLog);
    if (this.data.auditLogs.length > 2000) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 2000);
    }
    this.save();
    return fullLog;
  }
}

export const db = new DatabaseEngine();
