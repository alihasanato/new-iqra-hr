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
}

const DB_DIR = path.resolve(
  process.env.IQRA_DATA_DIR || path.resolve(process.cwd(), "data"),
);
const DB_FILE = path.join(DB_DIR, "iqra_hr_database.json");

const DEFAULT_CATEGORIES = [
  "أجهزة حاسوب محمولة",
  "أجهزة حاسوب مكتبية",
  "شاشات عرض",
  "هواتف وأجهزة لوحية",
  "معدات شبكات وخوادم",
  "أجهزة طباعة وماسحات",
  "أثاث ومكاتب",
  "مركبات وسيارات",
  "بطاقات وصول ومفاتيح أمان",
];

const DEFAULT_BRANDS = [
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

function replaceById<T extends { id: string }>(records: T[], updated: T): T[] {
  const index = records.findIndex((record) => record.id === updated.id);
  if (index === -1) return [...records, updated];
  const result = [...records];
  result[index] = updated;
  return result;
}

class DatabaseEngine {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadDatabase();
    //this.seedDefaultUsers();
    //this.seedInitialEmployees();
    //this.seedInitialAssets();
  }

  private loadDatabase(): DatabaseSchema {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        if (!parsed.assets) parsed.assets = [];
        if (!parsed.syncTombstones) parsed.syncTombstones = {};
        if (!parsed.categories || parsed.categories.length === 0)
          parsed.categories = [...DEFAULT_CATEGORIES];
        if (!parsed.brands || parsed.brands.length === 0)
          parsed.brands = [...DEFAULT_BRANDS];
        return parsed;
      }
    } catch (err) {
      console.error("Error loading database file:", err);
    }

    return {
      users: [],
      employees: [],
      assets: [],
      categories: [...DEFAULT_CATEGORIES],
      brands: [...DEFAULT_BRANDS],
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

  /*
  private seedDefaultUsers(): void {
    if (this.data.users.length === 0) {
      const now = new Date().toISOString();
      this.data.users = [
        {
          id: "USR-001",
          username: "admin",
          email: "admin@iqra.org",
          fullName: "د. طارق المنصور (Dr. Tariq Al-Mansoor)",
          passwordHash: bcrypt.hashSync("Admin@12345", 10),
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
        {
          id: "USR-002",
          username: "hr_manager",
          email: "hr.manager@iqra.org",
          fullName: "ليلى الخطيب (Layla Al-Khatib)",
          passwordHash: bcrypt.hashSync("Manager@12345", 10),
          role: "hr_manager",
          permissions: [
            "employees:read",
            "employees:write",
            "employees:delete",
            "attendance:manage",
            "audit:read",
            "cards:print",
            "assets:manage",
          ],
          isActive: true,
          createdAt: now,
        },
        {
          id: "USR-003",
          username: "payroll",
          email: "payroll.officer@iqra.org",
          fullName: "عمر فاروق (Omar Farooq)",
          passwordHash: bcrypt.hashSync("Payroll@12345", 10),
          role: "payroll_officer",
          permissions: [
            "employees:read",
            "salary:read_sensitive",
            "salary:write",
            "attendance:manage",
          ],
          isActive: true,
          createdAt: now,
        },
        {
          id: "USR-004",
          username: "auditor",
          email: "auditor.compliance@iqra.org",
          fullName: "نور الدين حسن (Nour El-Din Hassan)",
          passwordHash: bcrypt.hashSync("Auditor@12345", 10),
          role: "auditor",
          permissions: ["employees:read", "audit:read"],
          isActive: true,
          createdAt: now,
        },
      ];
      this.save();
    }
  }
  private seedInitialEmployees(): void {
    if (this.data.employees.length === 0) {
      const now = new Date().toISOString();
      const rawSeed = [
        {
          id: "IQRA-EMP-1001",
          fullName: "زيد الحربي (Zaid Al-Harbi)",
          personalEmail: "zaid.harbi@gmail.com",
          orgEmail: "z.alharbi@iqra.org",
          phone: "+966 50 123 4567",
          gender: "Male" as const,
          birthPlace: "الرياض (Riyadh)",
          birthDate: "1988-06-14",
          currentResidence: "الرياض - حي العليا",
          maritalStatus: "Married" as const,
          weeklyWorkingDays: 5,
          weeklyWorkingHours: 40,
          workingHours: "08:00 - 16:00",
          idNumber: "1098453210",
          workingStartDate: "2021-03-01",
          section: "التعليم وتطوير المناهج (Education & Curriculum)",
          officeProject: "برنامج إقرأ لمحو الأمية وتطوير القراءة",
          workingPlace: "الرياض - العليا",
          officeLocation: "المبنى الرئيسي، الطابق الرابع، جناح 402",
          jobTitle: "أخصائي مناهج أول (Senior Curriculum Specialist)",
          employmentType: "Permanent" as const,
          academicDegree: "ماجستير في القيادة التعليمية وتطوير المناهج",
          certificateIssuer: "جامعة الملك سعود",
          certificateFile: "zaid_msc_cert.pdf",
          collegeDepartment: "كلية التربية - قسم المناهج وطرق التدريس",
          skills:
            "تصميم الحقائب التعليمية, التعليم الإلكتروني, القياس والتقويم, البيداغوجيا الحديثة",
          englishLevel: 5,
          baseSalary: "$4,800",
          resumeFile: "zaid_alharbi_cv.pdf",
          jobDuties:
            "تطوير المناهج التعليمية المعتمدة, إعداد خطط التدريب السنوية للمعلمين, مراجعة وتدقيق الاختبارات المعيارية, الإشراف على منصة إقرأ الرقمية, إعداد التقارير الدورية للإدارة العامة",
          avatarUrl:
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=face",
          status: "Active" as const,
          qrCodeToken: "IQRA-VERIFY-7c48f8a2-9b01",
        },
        {
          id: "IQRA-EMP-1002",
          fullName: "أمينة المنصوري (Amina Mansouri)",
          personalEmail: "amina.mansouri@outlook.com",
          orgEmail: "a.mansouri@iqra.org",
          phone: "+962 7 9876 5432",
          gender: "Female" as const,
          birthPlace: "عمان (Amman)",
          birthDate: "1992-11-20",
          currentResidence: "عمان - الشميساني",
          maritalStatus: "Single" as const,
          weeklyWorkingDays: 5,
          weeklyWorkingHours: 40,
          workingHours: "08:30 - 16:30",
          idNumber: "9922041852",
          workingStartDate: "2022-08-15",
          section: "الموارد البشرية والمواهب (HR & Talent)",
          officeProject: "الإدارة المركزية والشؤون الإدارية",
          workingPlace: "عمان - الشميساني",
          officeLocation: "مكتب إقليم الأردن - الطابق الثاني",
          jobTitle: "مسؤول شؤون الموظفين (HR & Personnel Officer)",
          employmentType: "Permanent" as const,
          academicDegree: "بكالوريوس في إدارة الموارد البشرية",
          certificateIssuer: "الجامعة الأردنية",
          certificateFile: "amina_bba_degree.pdf",
          collegeDepartment: "كلية الأعمال - إدارة الموارد البشرية",
          skills:
            "استقطاب الكفاءات, إدارة النزاعات العمالية, الامتثال لقوانين العمل, تقييم الأداء",
          englishLevel: 4,
          baseSalary: "$3,400",
          resumeFile: "amina_mansouri_resume.pdf",
          jobDuties:
            "إدارة ملفات الموظفين وسجلات الإجازات, تنسيق ومتابعة العهد والأصول المسلمة, إدارة عقود العمل والتأمين الصحي, استقطاب واختيار الكفاءات الجديدة, معالجة التظلمات والشكاوى الإدارية",
          avatarUrl:
            "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop&crop=face",
          status: "Active" as const,
          qrCodeToken: "IQRA-VERIFY-3e19a4bc-11cd",
        },
        {
          id: "IQRA-EMP-1003",
          fullName: "كريم يوسف (Kareem Youssef)",
          personalEmail: "kareem.y@protonmail.com",
          orgEmail: "k.youssef@iqra.org",
          phone: "+971 52 334 8891",
          gender: "Male" as const,
          birthPlace: "القاهرة (Cairo)",
          birthDate: "1990-04-05",
          currentResidence: "دبي - الخليج التجاري",
          maritalStatus: "Married" as const,
          weeklyWorkingDays: 5,
          weeklyWorkingHours: 40,
          workingHours: "09:00 - 17:00",
          idNumber: "2900405128",
          workingStartDate: "2023-01-10",
          section: "التقنية والأنظمة الرقمية (Technology & Systems)",
          officeProject: "بوابة إقرأ السحابية والأنظمة الداخلية",
          workingPlace: "دبي - وسط المدينة",
          officeLocation: "برج الابتكار، الطابق 14",
          jobTitle: "كبير مهندسي البرمجيات (Lead Software Architect)",
          employmentType: "Permanent" as const,
          academicDegree: "بكالوريوس في علوم الحاسوب",
          certificateIssuer: "جامعة القاهرة",
          certificateFile: "kareem_cs_cert.pdf",
          collegeDepartment: "كلية الحاسبات والذكاء الاصطناعي",
          skills:
            "TypeScript, Node.js, SQLite, MongoDB, التشفير وحماية البيانات, Electron",
          englishLevel: 5,
          baseSalary: "$5,900",
          resumeFile: "kareem_youssef_cv.pdf",
          jobDuties:
            "تصميم البنية التحتية للبوابة السحابية, مراقبة أمن البيانات والنسخ الاحتياطي, إدارة خوادم المزامنة بين SQLite و MongoDB, تنفيذ واجهات البرمجة الآمنة REST APIs, قيادة فريق المطورين والمهندسين",
          avatarUrl:
            "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop&crop=face",
          status: "Active" as const,
          qrCodeToken: "IQRA-VERIFY-9f88c3a1-77fa",
        },
        {
          id: "IQRA-EMP-1004",
          fullName: "هبة النجار (Hiba Al-Najjar)",
          personalEmail: "hiba.najjar@yahoo.com",
          orgEmail: "h.najjar@iqra.org",
          phone: "+966 54 887 1123",
          gender: "Female" as const,
          birthPlace: "جدة (Jeddah)",
          birthDate: "1995-09-18",
          currentResidence: "جدة - الحمراء",
          maritalStatus: "Single" as const,
          weeklyWorkingDays: 3,
          weeklyWorkingHours: 24,
          workingHours: "09:00 - 15:00",
          idNumber: "1145892019",
          workingStartDate: "2024-02-01",
          section: "التواصل المجتمعي والعمل التطوعي (Community Outreach)",
          officeProject: "مبادرة شباب إقرأ لنشر المعرفة",
          workingPlace: "جدة - الحمراء",
          officeLocation: "مركز المبادرات والأنشطة الميدانية",
          jobTitle: "منسقة المتطوعين والأنشطة (Volunteer Coordinator)",
          employmentType: "Volunteer" as const,
          academicDegree: "بكالوريوس في علم الاجتماع",
          certificateIssuer: "جامعة الملك عبدالعزيز",
          certificateFile: "hiba_sociology_cert.pdf",
          collegeDepartment: "كلية الآداب والعلوم الإنسانية",
          skills:
            "التنظيم الميداني, إدارة الفرق التطوعية, الخطابة العامة, التنسيق اللوجستي",
          englishLevel: 4,
          baseSalary: "$1,200",
          resumeFile: "hiba_najjar_cv.pdf",
          jobDuties:
            "تنسيق فعاليات نشر القراءة الميدانية, إدارة قاعدة بيانات المتطوعين وجداولهم, التواصل مع الجمعيات والمدارس الشريكة, توثيق الفعاليات وإعداد تقارير الأثر المجتمعي",
          avatarUrl:
            "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop&crop=face",
          status: "Active" as const,
          qrCodeToken: "IQRA-VERIFY-55d21a08-44ee",
        },
      ];

      this.data.employees = rawSeed.map((emp) => ({
        ...emp,
        personalEmail: encryptField(emp.personalEmail),
        idNumber: encryptField(emp.idNumber),
        baseSalary: encryptField(emp.baseSalary),
        createdAt: now,
        updatedAt: now,
        isSyncedWithMongo: true,
      }));

      // Initial attendance
      const today = new Date().toISOString().split("T")[0];
      this.data.attendance = [
        {
          id: "ATT-2026-10-01",
          employeeId: "IQRA-EMP-1001",
          employeeName: "زيد الحربي (Zaid Al-Harbi)",
          date: today,
          checkIn: "07:55",
          checkOut: "16:05",
          status: "Present",
          hoursWorked: 8.1,
          recordedBy: "د. طارق المنصور",
          createdAt: now,
        },
        {
          id: "ATT-2026-10-02",
          employeeId: "IQRA-EMP-1002",
          employeeName: "أمينة المنصوري (Amina Mansouri)",
          date: today,
          checkIn: "08:28",
          checkOut: "16:30",
          status: "Present",
          hoursWorked: 8.0,
          recordedBy: "د. طارق المنصور",
          createdAt: now,
        },
        {
          id: "ATT-2026-10-03",
          employeeId: "IQRA-EMP-1003",
          employeeName: "كريم يوسف (Kareem Youssef)",
          date: today,
          checkIn: "09:00",
          checkOut: "17:00",
          status: "Remote",
          hoursWorked: 8.0,
          notes: "عمل عن بعد - اختبار مزامنة السجلات المشفرة",
          recordedBy: "د. طارق المنصور",
          createdAt: now,
        },
      ];

      // Initial salaries
      this.data.salaries = [
        {
          id: "SAL-2026-10-001",
          employeeId: "IQRA-EMP-1001",
          employeeName: "زيد الحربي (Zaid Al-Harbi)",
          payPeriod: "October 2026",
          baseSalary: 4800,
          financialBonus: 350,
          responsibilityAllowance: 250,
          absenceDeduction: 150,
          advanceDeduction: 200,
          total: 5050,
          allowances: 600,
          deductions: 350,
          netSalary: 5050,
          currency: "USD",
          paymentStatus: "Paid",
          paymentDate: "2026-10-01",
          approvedBy: "عمر فاروق (Omar Farooq)",
          createdAt: now,
        },
        {
          id: "SAL-2026-10-002",
          employeeId: "IQRA-EMP-1002",
          employeeName: "أمينة المنصوري (Amina Mansouri)",
          payPeriod: "October 2026",
          baseSalary: 3400,
          financialBonus: 200,
          responsibilityAllowance: 200,
          absenceDeduction: 120,
          advanceDeduction: 100,
          total: 3580,
          allowances: 400,
          deductions: 220,
          netSalary: 3580,
          currency: "USD",
          paymentStatus: "Paid",
          paymentDate: "2026-10-01",
          approvedBy: "عمر فاروق (Omar Farooq)",
          createdAt: now,
        },
      ];

      const initialLogPayload = JSON.stringify({
        action: "SYSTEM_BOOTSTRAP",
        count: this.data.employees.length,
      });
      this.data.auditLogs = [
        {
          id: "AUD-BOOT-001",
          timestamp: now,
          actorId: "SYSTEM",
          actorName: "نظام أمان إقرأ (IQRA Security Engine)",
          actorRole: "system",
          action: "CREATE",
          entityType: "System",
          entityId: "SYSTEM_INIT",
          details:
            "تهيئة قاعدة البيانات مع دعم العهد والأصول والمهام الوظيفية واللغة العربية.",
          changes: { after: { initialEmployeesSeeded: 4 } },
          ipAddress: "127.0.0.1 (محرك SQLite المحلي)",
          integrityHash: generateAuditHash(initialLogPayload),
        },
      ];

      this.save();
    }
  }

  private seedInitialAssets(): void {
    if (!this.data.assets || this.data.assets.length === 0) {
      const now = new Date().toISOString();
      this.data.assets = [
        {
          id: "AST-1001",
          employeeId: "IQRA-EMP-1003",
          employeeName: "كريم يوسف (Kareem Youssef)",
          name: "حاسوب محمول MacBook Pro 16 M3 Max",
          category: "أجهزة حاسوب محمولة / Laptops",
          brand: "Apple",
          serialNumber: "C02GF389MD6R",
          specs:
            "Apple M3 Max 16-Core CPU, 40-Core GPU, 36GB Unified Memory, 1TB SSD, Space Black",
          purchaseDate: "2024-01-15",
          purchasePrice: 3499,
          currency: "USD",
          warrantyStatus: "Valid",
          warrantyExpiryDate: "2027-01-15",
          notes: "حالة ممتازة كالجديد مع الشاحن الأصلي وحقيبة جلدية مخصصة",
          assignedDate: "2024-01-20",
          status: "Assigned",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "AST-1002",
          employeeId: "IQRA-EMP-1003",
          employeeName: "كريم يوسف (Kareem Youssef)",
          name: "شاشة عرض Dell UltraSharp 32 4K USB-C Hub",
          category: "شاشات عرض / Monitors & Displays",
          brand: "Dell",
          serialNumber: "CN-0N86H9-74445-1A9-0523",
          specs:
            "31.5-inch 4K UHD (3840 x 2160), IPS Black, 90W Power Delivery, RJ45 Hub",
          purchaseDate: "2024-01-20",
          purchasePrice: 899,
          currency: "USD",
          warrantyStatus: "Valid",
          warrantyExpiryDate: "2027-01-20",
          notes: "مكتب دبي - الطابق 14",
          assignedDate: "2024-01-22",
          status: "Assigned",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "AST-1003",
          employeeId: "IQRA-EMP-1001",
          employeeName: "زيد الحربي (Zaid Al-Harbi)",
          name: "جهاز لوحي iPad Pro 12.9 M2 + قلم Apple Pencil",
          category: "هواتف وأجهزة لوحية / Mobile & Tablets",
          brand: "Apple",
          serialNumber: "DMPY503AQ2P4",
          specs:
            "12.9-inch Liquid Retina XDR, Wi-Fi + Cellular 5G, 256GB, Space Gray",
          purchaseDate: "2023-05-10",
          purchasePrice: 1299,
          currency: "USD",
          warrantyStatus: "Expired",
          notes: "مخصص لمراجعة المناهج والكتب الرقمية التفاعلية",
          assignedDate: "2023-05-12",
          status: "Assigned",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "AST-1004",
          employeeId: "IQRA-EMP-1002",
          employeeName: "أمينة المنصوري (Amina Mansouri)",
          name: "حاسوب محمول ThinkPad T14s Gen 4",
          category: "أجهزة حاسوب محمولة / Laptops",
          brand: "Lenovo",
          serialNumber: "PF47XM19",
          specs:
            'Intel Core i7-1365U, 16GB LPDDR5x, 512GB SSD PCIe 4.0, 14" WUXGA',
          purchaseDate: "2023-09-01",
          purchasePrice: 1450,
          currency: "USD",
          warrantyStatus: "Valid",
          warrantyExpiryDate: "2026-09-01",
          notes: "مخصص لأعمال الموارد البشرية وشؤون الموظفين بالأردن",
          assignedDate: "2023-09-05",
          status: "Assigned",
          createdAt: now,
          updatedAt: now,
        },
      ];
      this.save();
    }
  }*/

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
    return this.data.categories || DEFAULT_CATEGORIES;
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
    return this.data.brands || DEFAULT_BRANDS;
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
    addRecords("attendance", this.data.attendance, (record) => record.createdAt);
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
        entity === "employees" ||
        entity === "assets" ||
        entity === "users"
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
        } else {
          continue;
        }
        this.data.syncTombstones ??= {};
        this.data.syncTombstones[remote._id] = remote.modifiedAt;
        continue;
      }

      const payload = remote.payload;
      if (
        remote.entity === "categories" ||
        remote.entity === "brands"
      ) {
        if (typeof payload !== "string" || payload !== id) continue;
        const values =
          remote.entity === "categories"
            ? this.data.categories
            : this.data.brands;
        if (!values.includes(payload)) values.push(payload);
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
