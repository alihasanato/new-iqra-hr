export type Role =
  | "super_admin"
  | "hr_manager"
  | "department_manager"
  | "payroll_officer"
  | "auditor";

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  permissions: string[];
  employeeId?: string;
  department?: string;
  lastLogin?: string;
  createdAt?: string;
}

export interface OrganizationOffice {
  id: string;
  name: string;
}
export interface OrganizationCity {
  id: string;
  name: string;
  offices: OrganizationOffice[];
}
export interface OrganizationCountry {
  id: string;
  name: string;
  cities: OrganizationCity[];
}
export interface ProjectCityAssignment {
  cityId: string;
  managerId: string;
}
export interface OrganizationSubProject {
  id: string;
  name: string;
  managerId: string;
  children?: OrganizationSubProject[];
}
export interface OrganizationProject {
  id: string;
  name: string;
  mainManagerId: string;
  cityAssignments: ProjectCityAssignment[];
  subProjects?: OrganizationSubProject[];
  createdAt: string;
  updatedAt: string;
}
export interface OrganizationManager {
  id: string;
  fullName: string;
  jobTitle?: string;
  department?: string;
}

export interface Employee {
  id: string; // e.g. IQRA-EMP-1001
  countryId?: string;
  country?: string;
  cityId?: string;
  city?: string;
  officeId?: string;
  projectId?: string;
  subProjectId?: string;
  isManager?: boolean;
  fullName: string;
  personalEmail: string; // Masked if not authorized
  orgEmail: string;
  phone: string;
  gender: "Male" | "Female" | "Other";
  birthPlace: string;
  birthDate: string;
  currentResidence: string;
  maritalStatus: "Single" | "Married" | "Divorced" | "Widowed";
  weeklyWorkingDays: number;
  weeklyWorkingHours: number;
  workingHours: string;
  idNumber: string; // Masked if not authorized
  workingStartDate: string;
  section: string;
  officeProject: string;
  workingPlace: string;
  officeLocation: string;
  jobTitle: string;
  employmentType: "Permanent" | "Volunteer" | "Contract";
  academicDegree: string;
  certificateIssuer: string;
  certificateFile: string;
  collegeDepartment: string;
  skills: string;
  jobDuties: string; // Comma-separated job duties
  englishLevel: number;
  baseSalary: string; // Masked if not authorized
  annualVacationLimitDays?: number;
  resumeFile: string;
  avatarUrl?: string;
  status: "Active" | "On Leave" | "Suspended" | "Terminated";
  departureDate?: string;
  qrCodeToken: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustodyAsset {
  id: string; // e.g. AST-1001
  employeeId: string;
  employeeName: string;
  name: string; // Asset name
  category: string; // Dynamic list
  brand: string; // Dynamic list
  serialNumber: string; // Unique
  specs: string; // Technical specifications
  purchaseDate: string; // YYYY-MM-DD
  purchasePrice: number;
  currency: string;
  warrantyStatus: "Valid" | "Expired" | "No Warranty";
  warrantyExpiryDate?: string;
  notes?: string;
  assignedDate: string;
  status: "Assigned" | "Returned" | "Damaged" | "Lost";
  createdAt?: string;
  updatedAt?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn: string;
  checkOut: string;
  status: "Present" | "Late" | "Absent" | "On Leave" | "Remote";
  hoursWorked: number;
  notes?: string;
  recordedBy: string;
  createdAt: string;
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

export interface SalaryRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  payPeriod: string;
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

export type ClearanceApprovalRole =
  | "employee"
  | "representative"
  | "administrativeAffairs"
  | "accountant";

export interface ClearanceApproval {
  userId: string;
  userName: string;
  approvedAt: string;
  onBehalfOfEmployee?: boolean;
}

export interface ClearanceForm {
  id: string;
  employeeId: string;
  employeeName: string;
  issuerId: string;
  issuerName: string;
  workStartDate: string;
  workEndDate: string;
  droppingReason: string;
  idReturned: boolean;
  stampReturned: boolean;
  devicesReturned: boolean;
  docsReturned: boolean;
  snsReturned: boolean;
  wpTgGroupsLeft: boolean;
  privacyConsent: boolean;
  numbersEmailsReturned: boolean;
  cashInvoicesReturned: boolean;
  paidOrgDebt: boolean;
  employeeRightsReceived: boolean;
  representativeEmployeeId: string;
  representativeUserId: string;
  representativeName: string;
  administrativeAffairsEmployeeId: string;
  administrativeAffairsUserId: string;
  administrativeAffairsName: string;
  accountantEmployeeId: string;
  accountantUserId: string;
  accountantName: string;
  clearanceDate: string;
  approvals: Partial<Record<ClearanceApprovalRole, ClearanceApproval>>;
  createdAt: string;
  updatedAt: string;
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
