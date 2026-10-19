import fs from "fs";
import path from "path";
import {
  encryptField,
  decryptField,
  generateAuditHash,
} from "../services/crypto.js";

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role: "super_admin" | "hr_manager" | "payroll_officer" | "auditor";
  permissions: string[];
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Employee {
  id: string; // e.g. IQRA-EMP-1001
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
  resumeFile: string;
  jobDuties: string; // Comma-separated job duties list
  avatarUrl?: string;
  status: "Active" | "On Leave" | "Suspended" | "Terminated";
  qrCodeToken: string;
  createdAt: string;
  updatedAt: string;
  isSyncedWithMongo: boolean;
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
    | "SYNC"
    | "ACCESS_SENSITIVE";
  entityType:
    | "Employee"
    | "Salary"
    | "Attendance"
    | "User"
    | "System"
    | "Asset";
  entityId: string;
  details: string;
  changes?: {
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  };
  ipAddress: string;
  integrityHash: string;
}

export interface SyncConfig {
  mongoUri: string;
  mongoDbName: string;
  autoSync: boolean;
  syncIntervalMinutes: number;
  lastSyncTimestamp: string | null;
  syncStatus: "idle" | "syncing" | "error" | "offline";
  pendingQueueCount: number;
}

export type SyncEntity =
  | "users"
  | "employees"
  | "assets"
  | "attendance"
  | "salaries"
  | "auditLogs"
  | "categories"
  | "brands";

type SyncRecordPayload =
  | User
  | Employee
  | CustodyAsset
  | AttendanceRecord
  | SalaryRecord
  | AuditLog;

export interface SyncRecord {
  _id: string;
  entity: SyncEntity;
  payload?: SyncRecordPayload | string;
  modifiedAt: string;
  deleted?: boolean;
}

interface DatabaseSchema {
  users: User[];
  employees: Employee[];
  assets: CustodyAsset[];
  categories: string[];
  brands: string[];
  attendance: AttendanceRecord[];
  salaries: SalaryRecord[];
  auditLogs: AuditLog[];
  syncTombstones?: Record<string, string>;
  syncConfig: SyncConfig;
  staticDataCleanupVersion?: number;
  initialRecordsSeedVersion?: number;
}

const DB_DIR = path.resolve(
  process.env.IQRA_DATA_DIR || path.resolve(process.cwd(), "data"),
);
const DB_FILE = path.join(DB_DIR, "iqra_hr_database.json");

const STATIC_DATA_CLEANUP_VERSION = 1;
const INITIAL_RECORDS_SEED_VERSION = 1;
const INITIAL_ADMIN_PASSWORD_HASH =
  "$2b$10$bfDEnCnGTbq7cx9UW/l2/e9srLgqlREgK6NJl69IufbDqglY0YXBe";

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

const LEGACY_DEFAULT_CATEGORIES = new Set([
  "أجهزة حاسوب محمولة",
  "أجهزة حاسوب مكتبية",
  "شاشات عرض",
  "هواتف وأجهزة لوحية",
  "معدات شبكات وخوادم",
  "أجهزة طباعة وماسحات",
  "أثاث ومكاتب",
  "مركبات وسيارات",
  "بطاقات وصول ومفاتيح أمان",
  "أجهزة حاسوب محمولة / Laptops",
  "أجهزة حاسوب مكتبية / Desktop PCs",
  "شاشات عرض / Monitors & Displays",
  "هواتف وأجهزة لوحية / Mobile & Tablets",
  "معدات شبكات وخوادم / Networking & Servers",
  "أجهزة طباعة وماسحات / Printers & Scanners",
  "أثاث ومكاتب / Office Furniture",
  "مركبات وسيارات / Company Vehicles",
  "بطاقات وصول ومفاتيح أمان / Access Keys",
]);

const LEGACY_DEFAULT_BRANDS = new Set([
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
]);

function replaceById<T extends { id: string }>(records: T[], updated: T): T[] {
  const index = records.findIndex((record) => record.id === updated.id);
  if (index === -1) return [...records, updated];
  const result = [...records];
  result[index] = updated;
  return result;
}

class DatabaseEngine {
  private data: DatabaseSchema;
  private loadedFromExistingFile = false;

  constructor() {
    const isFirstInit = !fs.existsSync(DB_FILE);
    this.data = this.loadDatabase();
    if (isFirstInit) {
      this.seedInitialRecords();
    } else {
      this.removeStaticData();
      this.seedInitialRecordsIfEmpty();
    }
  }

  private loadDatabase(): DatabaseSchema {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        this.loadedFromExistingFile = true;
        if (!Array.isArray(parsed.users)) parsed.users = [];
        if (!Array.isArray(parsed.employees)) parsed.employees = [];
        if (!Array.isArray(parsed.assets)) parsed.assets = [];
        if (!Array.isArray(parsed.categories)) parsed.categories = [];
        if (!Array.isArray(parsed.brands)) parsed.brands = [];
        if (!Array.isArray(parsed.attendance)) parsed.attendance = [];
        if (!Array.isArray(parsed.salaries)) parsed.salaries = [];
        if (!Array.isArray(parsed.auditLogs)) parsed.auditLogs = [];
        if (!parsed.syncTombstones) parsed.syncTombstones = {};
        return parsed;
      }
    } catch (err) {
      console.error("Error loading database file:", err);
    }

    return {
      users: [],
      employees: [],
      assets: [],
      categories: [],
      brands: [],
      attendance: [],
      salaries: [],
      auditLogs: [],
      syncConfig: {
        mongoUri:
          "mongodb+srv://admin:secure_cloud_sync@cluster0.iqra-hr.internal/iqra_hr_cloud",
        mongoDbName: "iqra_hr_cloud",
        autoSync: true,
        syncIntervalMinutes: 5,
        lastSyncTimestamp: new Date().toISOString(),
        syncStatus: "idle",
        pendingQueueCount: 0,
      },
      syncTombstones: {},
    };
  }

  private seedInitialRecords(): void {
    const now = new Date().toISOString();
    this.data.users = [
      {
        id: "USR-001",
        username: "admin",
        email: "hr.iqra@iqracharity.org",
        fullName: "عبد الرحمن أبو بكر",
        passwordHash: INITIAL_ADMIN_PASSWORD_HASH,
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
          "system:sync",
          "assets:manage",
        ],
        isActive: true,
        createdAt: now,
      },
    ];
    this.data.categories = [...INITIAL_CATEGORIES];
    this.data.brands = [...INITIAL_BRANDS];
    for (const category of INITIAL_CATEGORIES) {
      delete this.data.syncTombstones?.[`categories:${category}`];
    }
    for (const brand of INITIAL_BRANDS) {
      delete this.data.syncTombstones?.[`brands:${brand}`];
    }
    this.data.staticDataCleanupVersion = STATIC_DATA_CLEANUP_VERSION;
    this.data.initialRecordsSeedVersion = INITIAL_RECORDS_SEED_VERSION;
    this.save();
  }

  private seedInitialRecordsIfEmpty(): void {
    if (
      !this.loadedFromExistingFile ||
      (this.data.initialRecordsSeedVersion ?? 0) >=
        INITIAL_RECORDS_SEED_VERSION
    ) {
      return;
    }

    const isEmpty =
      this.data.users.length === 0 &&
      this.data.employees.length === 0 &&
      this.data.assets.length === 0 &&
      this.data.categories.length === 0 &&
      this.data.brands.length === 0 &&
      this.data.attendance.length === 0 &&
      this.data.salaries.length === 0 &&
      this.data.auditLogs.length === 0;

    if (isEmpty) {
      this.seedInitialRecords();
      return;
    }

    this.data.initialRecordsSeedVersion = INITIAL_RECORDS_SEED_VERSION;
    this.save();
  }

  private removeStaticData(): void {
    if (
      (this.data.staticDataCleanupVersion ?? 0) >=
      STATIC_DATA_CLEANUP_VERSION
    ) {
      return;
    }

    const now = new Date().toISOString();
    const seededUsers = new Set([
      "USR-002|hr_manager|hr.manager@iqra.org",
      "USR-003|payroll|payroll.officer@iqra.org",
      "USR-004|auditor|auditor.compliance@iqra.org",
    ]);
    const seededEmployeeEmails = new Set([
      "IQRA-EMP-1001|z.alharbi@iqra.org",
      "IQRA-EMP-1002|a.mansouri@iqra.org",
      "IQRA-EMP-1003|k.youssef@iqra.org",
      "IQRA-EMP-1004|h.najjar@iqra.org",
    ]);
    const seededAssetSerialNumbers = new Set([
      "C02GF389MD6R",
      "CN-0N86H9-74445-1A9-0523",
      "DMPY503AQ2P4",
      "PF47XM19",
    ]);
    const seededUsersToRemove = this.data.users.filter((user) =>
      seededUsers.has(`${user.id}|${user.username}|${user.email}`),
    );
    const seededEmployeesToRemove = this.data.employees.filter((employee) =>
      seededEmployeeEmails.has(`${employee.id}|${employee.orgEmail}`),
    );
    const seededAssetsToRemove = this.data.assets.filter(
      (asset) =>
        /^AST-100[1-4]$/.test(asset.id) &&
        seededAssetSerialNumbers.has(asset.serialNumber),
    );
    const seededAttendanceIds = new Set([
      "ATT-2026-10-01",
      "ATT-2026-10-02",
      "ATT-2026-10-03",
    ]);
    const seededSalaryIds = new Set([
      "SAL-2026-10-001",
      "SAL-2026-10-002",
    ]);

    this.data.users = this.data.users.filter(
      (user) =>
        !seededUsersToRemove.some((seededUser) => seededUser.id === user.id),
    );
    this.data.employees = this.data.employees.filter(
      (employee) =>
        !seededEmployeesToRemove.some(
          (seededEmployee) => seededEmployee.id === employee.id,
        ),
    );
    this.data.assets = this.data.assets.filter(
      (asset) =>
        !seededAssetsToRemove.some(
          (seededAsset) => seededAsset.id === asset.id,
        ),
    );
    this.data.attendance = this.data.attendance.filter(
      (record) => !seededAttendanceIds.has(record.id),
    );
    this.data.salaries = this.data.salaries.filter(
      (record) => !seededSalaryIds.has(record.id),
    );
    this.data.auditLogs = this.data.auditLogs.filter(
      (record) => record.id !== "AUD-BOOT-001",
    );
    this.data.categories = this.data.categories.filter(
      (category) => !LEGACY_DEFAULT_CATEGORIES.has(category),
    );
    this.data.brands = this.data.brands.filter(
      (brand) => !LEGACY_DEFAULT_BRANDS.has(brand),
    );

    this.data.syncTombstones ??= {};
    for (const user of seededUsersToRemove) {
      this.data.syncTombstones[`users:${user.id}`] = now;
    }
    for (const employee of seededEmployeesToRemove) {
      this.data.syncTombstones[`employees:${employee.id}`] = now;
    }
    for (const asset of seededAssetsToRemove) {
      this.data.syncTombstones[`assets:${asset.id}`] = now;
    }
    for (const recordId of seededAttendanceIds) {
      this.data.syncTombstones[`attendance:${recordId}`] = now;
    }
    for (const recordId of seededSalaryIds) {
      this.data.syncTombstones[`salaries:${recordId}`] = now;
    }
    this.data.syncTombstones["auditLogs:AUD-BOOT-001"] = now;
    for (const category of LEGACY_DEFAULT_CATEGORIES) {
      this.data.syncTombstones[`categories:${category}`] = now;
    }
    for (const brand of LEGACY_DEFAULT_BRANDS) {
      this.data.syncTombstones[`brands:${brand}`] = now;
    }

    this.data.staticDataCleanupVersion = STATIC_DATA_CLEANUP_VERSION;
    this.save();
  }

  public save(): void {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), "utf-8");
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      console.error("Failed to save database to disk:", err);
    }
  }

  // --- Users ---
  public getUsers(): User[] {
    return this.data.users;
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
    employeeData: Omit<
      Employee,
      "id" | "createdAt" | "updatedAt" | "isSyncedWithMongo"
    >,
  ): Employee {
    const nextNumber = this.data.employees.length + 1001;
    const id = `IQRA-EMP-${nextNumber}`;
    const now = new Date().toISOString();

    const newEmp: Employee = {
      ...employeeData,
      id,
      jobDuties: employeeData.jobDuties || "",
      personalEmail: encryptField(employeeData.personalEmail),
      idNumber: encryptField(employeeData.idNumber),
      baseSalary: encryptField(employeeData.baseSalary),
      createdAt: now,
      updatedAt: now,
      isSyncedWithMongo: false,
    };

    this.data.employees.push(newEmp);
    delete this.data.syncTombstones?.[`employees:${id}`];
    this.data.syncConfig.pendingQueueCount += 1;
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
      isSyncedWithMongo: false,
    };

    this.data.employees[index] = updated;
    this.data.syncConfig.pendingQueueCount += 1;
    this.save();
    return updated;
  }

  public deleteEmployee(id: string): boolean {
    const index = this.data.employees.findIndex((e) => e.id === id);
    if (index === -1) return false;

    this.data.employees.splice(index, 1);
    this.data.syncTombstones ??= {};
    this.data.syncTombstones[`employees:${id}`] = new Date().toISOString();
    this.data.syncConfig.pendingQueueCount += 1;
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
    delete this.data.syncTombstones?.[`assets:${id}`];

    if (
      assetData.category &&
      !this.data.categories.includes(assetData.category)
    ) {
      this.data.categories.push(assetData.category);
    }
    if (assetData.brand && !this.data.brands.includes(assetData.brand)) {
      this.data.brands.push(assetData.brand);
    }

    this.data.syncConfig.pendingQueueCount += 1;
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

    this.data.syncConfig.pendingQueueCount += 1;
    this.save();
    return updated;
  }

  public deleteAsset(id: string): boolean {
    if (!this.data.assets) return false;
    const index = this.data.assets.findIndex((a) => a.id === id);
    if (index === -1) return false;

    this.data.assets.splice(index, 1);
    this.data.syncTombstones ??= {};
    this.data.syncTombstones[`assets:${id}`] = new Date().toISOString();
    this.data.syncConfig.pendingQueueCount += 1;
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
      delete this.data.syncTombstones?.[`categories:${trimmed}`];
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
      delete this.data.syncTombstones?.[`brands:${trimmed}`];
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

  // --- Sync ---
  public getSyncConfig(): SyncConfig {
    return this.data.syncConfig;
  }

  public updateSyncConfig(updates: Partial<SyncConfig>): SyncConfig {
    this.data.syncConfig = {
      ...this.data.syncConfig,
      ...updates,
    };
    this.save();
    return this.data.syncConfig;
  }

  public getSyncRecords(): SyncRecord[] {
    const records: SyncRecord[] = [];
    const addRecords = <T extends SyncRecordPayload & { id: string }>(
      entity: Exclude<SyncEntity, "categories" | "brands">,
      values: T[],
      getModifiedAt: (record: T) => string,
    ) => {
      for (const payload of values) {
        records.push({
          _id: `${entity}:${payload.id}`,
          entity,
          payload,
          modifiedAt: getModifiedAt(payload),
        });
      }
    };

    addRecords(
      "users",
      this.data.users,
      (record) => record.updatedAt || record.createdAt,
    );
    addRecords(
      "employees",
      this.data.employees,
      (record) => record.updatedAt || record.createdAt,
    );
    addRecords(
      "assets",
      this.data.assets || [],
      (record) => record.updatedAt || record.createdAt,
    );
    addRecords(
      "attendance",
      this.data.attendance,
      (record) => record.createdAt,
    );
    addRecords("salaries", this.data.salaries, (record) => record.createdAt);
    addRecords("auditLogs", this.data.auditLogs, (record) => record.timestamp);

    for (const category of this.data.categories || []) {
      records.push({
        _id: `categories:${category}`,
        entity: "categories",
        payload: category,
        modifiedAt: "1970-01-01T00:00:00.000Z",
      });
    }
    for (const brand of this.data.brands || []) {
      records.push({
        _id: `brands:${brand}`,
        entity: "brands",
        payload: brand,
        modifiedAt: "1970-01-01T00:00:00.000Z",
      });
    }

    for (const [id, modifiedAt] of Object.entries(
      this.data.syncTombstones || {},
    )) {
      const entity = id.split(":", 1)[0] as SyncEntity;
      if (
        [
          "users",
          "employees",
          "assets",
          "attendance",
          "salaries",
          "auditLogs",
          "categories",
          "brands",
        ].includes(entity)
      ) {
        records.push({ _id: id, entity, modifiedAt, deleted: true });
      }
    }

    return records;
  }

  public mergeSyncRecords(remoteRecords: SyncRecord[]): void {
    const localRecords = new Map(
      this.getSyncRecords().map((record) => [record._id, record]),
    );
    const timestamp = (value: string) => {
      const parsed = Date.parse(value);
      return Number.isFinite(parsed) ? parsed : 0;
    };

    for (const remote of remoteRecords) {
      if (
        !remote ||
        typeof remote._id !== "string" ||
        typeof remote.modifiedAt !== "string" ||
        ![
          "users",
          "employees",
          "assets",
          "attendance",
          "salaries",
          "auditLogs",
          "categories",
          "brands",
        ].includes(remote.entity) ||
        !remote._id.startsWith(`${remote.entity}:`)
      ) {
        continue;
      }

      const local = localRecords.get(remote._id);
      if (local && timestamp(local.modifiedAt) > timestamp(remote.modifiedAt))
        continue;

      const id = remote._id.slice(remote.entity.length + 1);
      if (!id) continue;

      if (remote.deleted) {
        if (remote.entity === "employees") {
          this.data.employees = this.data.employees.filter(
            (record) => record.id !== id,
          );
        } else if (remote.entity === "assets") {
          this.data.assets = this.data.assets.filter(
            (record) => record.id !== id,
          );
        } else if (remote.entity === "users") {
          this.data.users = this.data.users.filter(
            (record) => record.id !== id,
          );
        } else if (remote.entity === "attendance") {
          this.data.attendance = this.data.attendance.filter(
            (record) => record.id !== id,
          );
        } else if (remote.entity === "salaries") {
          this.data.salaries = this.data.salaries.filter(
            (record) => record.id !== id,
          );
        } else if (remote.entity === "auditLogs") {
          this.data.auditLogs = this.data.auditLogs.filter(
            (record) => record.id !== id,
          );
        } else if (remote.entity === "categories") {
          this.data.categories = this.data.categories.filter(
            (record) => record !== id,
          );
        } else if (remote.entity === "brands") {
          this.data.brands = this.data.brands.filter(
            (record) => record !== id,
          );
        } else {
          continue;
        }
        this.data.syncTombstones ??= {};
        this.data.syncTombstones[remote._id] = remote.modifiedAt;
        continue;
      }

      const payload = remote.payload;
      if (remote.entity === "categories" || remote.entity === "brands") {
        if (typeof payload !== "string" || payload !== id) continue;
        const values =
          remote.entity === "categories"
            ? this.data.categories
            : this.data.brands;
        if (!values.includes(payload)) values.push(payload);
        delete this.data.syncTombstones?.[remote._id];
        continue;
      }
      if (!payload || typeof payload !== "object" || !("id" in payload))
        continue;
      if (payload.id !== id) continue;
      if (remote.entity === "employees" || remote.entity === "assets") {
        delete this.data.syncTombstones?.[remote._id];
      }

      switch (remote.entity) {
        case "users":
          this.data.users = replaceById(this.data.users, payload as User);
          break;
        case "employees":
          this.data.employees = replaceById(
            this.data.employees,
            payload as Employee,
          );
          break;
        case "assets":
          this.data.assets = replaceById(
            this.data.assets,
            payload as CustodyAsset,
          );
          break;
        case "attendance":
          this.data.attendance = replaceById(
            this.data.attendance,
            payload as AttendanceRecord,
          );
          break;
        case "salaries":
          this.data.salaries = replaceById(
            this.data.salaries,
            payload as SalaryRecord,
          );
          break;
        case "auditLogs":
          this.data.auditLogs = replaceById(
            this.data.auditLogs,
            payload as AuditLog,
          );
          break;
      }
    }

    this.save();
  }

  public markSynced(): void {
    this.data.employees.forEach((e) => {
      e.isSyncedWithMongo = true;
    });
    this.data.syncConfig.pendingQueueCount = 0;
    this.data.syncConfig.lastSyncTimestamp = new Date().toISOString();
    this.data.syncConfig.syncStatus = "idle";
    this.save();
  }
}

export const db = new DatabaseEngine();
