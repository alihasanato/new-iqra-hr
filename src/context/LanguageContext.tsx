import React, { createContext, useContext, useState, useEffect } from "react";

export type Language = "ar" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  isRtl: boolean;
  t: (key: string, fallback?: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  ar: {
    // Brand & App
    "app.title": "بوابة إقرأ للموارد البشرية",
    "app.desktop": "نظام إقرأ المكتبي",
    "app.tagline": "منظومة إدارة الكوادر، العهد، والمسيرات المالية",
    "app.local_db": "قاعدة بيانات محلية",
    "app.online": "متصل",
    "app.offline": "وضع عدم الاتصال",
    "app.sync_now": "مزامنة فورية",
    "app.syncing": "جاري المزامنة...",
    "app.synced": "متزامن بالكامل",
    "app.pending_records": "معاملات معلقة",
    "app.switch_role": "تبديل الصلاحية الاختبارية",
    "app.active": "نشط",

    // Navigation
    "nav.employees": "سجل الموظفين والكوادر",
    "nav.assets": "العهد والأصول التقنية",
    "nav.attendance": "سجل الحضور والدوام",
    "nav.salaries": "الرواتب والمسيرات المالية",
    "nav.audit": "سجل الرقابة والعمليات",
    "nav.verify": "التحقق من البطاقات الذكية",
    "nav.users": "إدارة المستخدمين",
    "nav.new_employee": "إضافة موظف جديد",
    "nav.verify_card": "فحص رمز QR للبطاقة",

    // Actions & Common
    "action.search": "بحث...",
    "action.filter": "تصفية",
    "action.all": "الكل",
    "action.save": "حفظ البيانات",
    "action.cancel": "إلغاء",
    "action.edit": "تعديل",
    "action.delete": "حذف",
    "action.view": "عرض التفاصيل",
    "action.close": "إغلاق",
    "action.print": "طباعة",
    "action.print_300dpi": "طباعة عالية الدقة (300 DPI)",
    "action.download_pdf": "تحميل البطاقة (PDF)",
    "action.export_csv": "تصدير كملف CSV",
    "action.import_csv": "استيراد من CSV",
    "action.add_asset": "تسليم عهدة جديدة",
    "action.view_assets": "العهد المسلمة",
    "action.manage_assets": "إدارة العهد والأصول",
    "action.confirm_delete": "تأكيد الحذف",
    "action.clear": "مسح",
    "action.verify_now": "بدء التحقق",

    // Employee Fields
    "field.id": "الرقم الوظيفي",
    "field.fullName": "الاسم الكامل",
    "field.personalEmail": "البريد الإلكتروني الشخصي",
    "field.orgEmail": "البريد المؤسسي الرسمي",
    "field.phone": "رقم الهاتف",
    "field.gender": "الجنس",
    "field.birthPlace": "مكان الولادة",
    "field.birthDate": "تاريخ الميلاد",
    "field.currentResidence": "مكان الإقامة الحالي",
    "field.maritalStatus": "الحالة الاجتماعية",
    "field.weeklyWorkingDays": "أيام العمل الأسبوعية",
    "field.weeklyWorkingHours": "ساعات العمل الأسبوعية",
    "field.workingHours": "أوقات الدوام اليومي",
    "field.idNumber": "رقم الهوية الوطنية / الإقامة",
    "field.workingStartDate": "تاريخ مباشرة العمل",
    "field.section": "القسم / الإدارة",
    "field.officeProject": "المكتب / المشروع",
    "field.workingPlace": "مكان العمل",
    "field.officeLocation": "موقع المكتب الداخلي",
    "field.jobTitle": "المسمى الوظيفي",
    "field.employmentType": "نوع التوظيف",
    "field.academicDegree": "المؤهل العلمي",
    "field.certificateIssuer": "الجهة المانحة للشهادة",
    "field.certificateFile": "ملف الشهادة",
    "field.collegeDepartment": "الكلية / المعهد - التخصص",
    "field.skills": "المهارات والخبرات (مفصولة بفواصل)",
    "field.jobDuties": "المهام والمسؤوليات الوظيفية",
    "field.englishLevel": "مستوى اللغة الإنجليزية (1-5)",
    "field.baseSalary": "الراتب الأساسي",
    "field.resumeFile": "السيرة الذاتية (ملف)",
    "field.status": "حالة الموظف",
    "field.avatarUrl": "رابط الصورة الشخصية",
    "field.actions": "الإجراءات",

    // Status Values
    "status.Active": "على رأس العمل",
    "status.On Leave": "في إجازة",
    "status.Suspended": "موقوف مؤقتاً",
    "status.Terminated": "منتهي الخدمة",
    "status.Permanent": "عقد دائم",
    "status.Volunteer": "تطوعي",
    "status.Contract": "عقد مؤقت",
    "status.Single": "أعزب / عزباء",
    "status.Married": "متزوج / متزوجة",
    "status.Divorced": "مطلق / مطلقة",
    "status.Widowed": "أرمل / أرملة",
    "status.Male": "ذكر",
    "status.Female": "أنثى",

    // Custody Assets
    "asset.title": "نظام إدارة العهد والأصول المسلمة للموظفين",
    "asset.subtitle":
      "تسجيل، تتبع الأجهزة والمعدات التقنية، فحص الضمان، وطباعة إقرارات التسليم",
    "asset.name": "اسم العهدة / الجهاز",
    "asset.category": "تصنيف الأصل",
    "asset.brand": "العلامة التجارية / الشركة المصنعة",
    "asset.serialNumber": "الرقم التسلسلي (فريد)",
    "asset.specs": "المواصفات التقنية",
    "asset.purchaseDate": "تاريخ الشراء",
    "asset.purchasePrice": "سعر الشراء والتكلفة",
    "asset.warrantyStatus": "حالة الضمان",
    "asset.warrantyExpiry": "تاريخ انتهاء الضمان",
    "asset.notes": "ملاحظات وحالة الجهاز",
    "asset.assignedDate": "تاريخ التسليم للعهدة",
    "asset.status": "حالة العهدة",
    "asset.employee": "الموظف المسؤول عن العهدة",
    "asset.assigned": "على ذمة الموظف (مسلمة)",
    "asset.returned": "تم الإرجاع للمستودع",
    "asset.damaged": "تالفة / صيانة",
    "asset.lost": "مفقودة / بلاغ فقدان",
    "asset.valid": "ساري المفعول",
    "asset.expired": "منتهي الصلاحية",
    "asset.no_warranty": "بدون ضمان",
    "asset.add_new": "إضافة عهدة للموظف",
    "asset.edit": "تعديل بيانات العهدة",
    "asset.handover_receipt": "طباعة إقرار استلام عهدة",
    "asset.custody_of": "العهد المسجلة باسم:",
    "asset.no_assets": "لا توجد عهد مسجلة باسم هذا الموظف حالياً.",
    "asset.serial_unique_hint":
      "يجب أن يكون الرقم التسلسلي فريداً وغير مكرر في النظام.",
    "asset.new_category": "إضافة تصنيف جديد...",
    "asset.new_brand": "إضافة علامة تجارية جديدة...",

    // Job duties
    "duties.title": "المهام الوظيفية المعتمدة",
    "duties.hint":
      "أدخل المهام الوظيفية مفصولة بفواصل (، أو ,) ليتم عرضها كقائمة مهام منظمة.",
    "duties.list": "قائمة المهام والواجبات اليومية:",

    // Roles
    "role.super_admin": "المدير العام (صلاحيات كاملة)",
    "role.hr_manager": "مدير الموارد البشرية (شؤون الموظفين والعهد)",
    "role.payroll_officer": "مسؤول الرواتب (المسيرات والبدلات)",
    "role.auditor": "مدقق الامتثال (قراءة ورقابة فقط)",

    // Audit & Security
    "audit.title": "سجل العمليات والرقابة المشفرة",
    "audit.subtitle":
      "توثيق غير قابل للتعديل لجميع العمليات (إضافة، تعديل، حذف، تسليم عهد) موقع بتوقيع HMAC-SHA256 الرقمي.",
    "audit.verify_integrity": "التحقق من السلامة المشفرة",
    "audit.export_json": "تصدير السجل بتنسيق JSON",
    "audit.timestamp": "وقت وتاريخ العملية",
    "audit.actor": "المنفذ والدور",
    "audit.action": "نوع العملية",
    "audit.entity": "العنصر المتأثر",
    "audit.diff": "فروقات البيانات",
    "audit.details": "تفاصيل العملية",

    // ID Card
    "card.title": "بطاقة الهوية والتعريف الوظيفية الرسمية",
    "card.cr80": "معيار CR-80 العالمي",
    "card.dual_side": "الوجهين معاً",
    "card.front": "الوجه الأمامي",
    "card.back": "الوجه الخلفي",
    "card.scan_verify": "امسح الرمز للتحقق الرقمي",
    "card.test_verify": "اختبار التحقق الفوري",
  },
  en: {
    // Brand & App
    "app.title": "IQRA HR Portal",
    "app.desktop": "IQRA HR Desktop",
    "app.tagline": "Personnel, Custody Assets & Payroll Management System",
    "app.local_db": "Local",
    "app.online": "Online (MongoDB Cloud Replica)",
    "app.offline": "Offline Mode (Local SQLite)",
    "app.sync_now": "Sync Now",
    "app.syncing": "Syncing...",
    "app.synced": "Fully Synced",
    "app.pending_records": "pending records",
    "app.switch_role": "Switch Test Role",
    "app.active": "Active",

    // Navigation
    "nav.employees": "Employee Directory",
    "nav.assets": "Custody & Assets",
    "nav.attendance": "Attendance Records",
    "nav.salaries": "Salaries & Payroll",
    "nav.audit": "Audit Trail",
    "nav.verify": "Card Verification",
    "nav.users": "User Management",
    "nav.new_employee": "New Employee",
    "nav.verify_card": "Verify Card QR",

    // Actions & Common
    "action.search": "Search...",
    "action.filter": "Filter",
    "action.all": "All",
    "action.save": "Save Data",
    "action.cancel": "Cancel",
    "action.edit": "Edit",
    "action.delete": "Delete",
    "action.view": "View Details",
    "action.close": "Close",
    "action.print": "Print",
    "action.print_300dpi": "Print 300 DPI",
    "action.download_pdf": "Download Card (PDF)",
    "action.export_csv": "Export CSV",
    "action.import_csv": "Import CSV",
    "action.add_asset": "Assign Custody Asset",
    "action.view_assets": "Custody Assets",
    "action.manage_assets": "Manage Assets",
    "action.confirm_delete": "Confirm Delete",
    "action.clear": "Clear",
    "action.verify_now": "Verify Now",

    // Employee Fields
    "field.id": "Employee ID",
    "field.fullName": "Full Name",
    "field.personalEmail": "Personal Email (Encrypted)",
    "field.orgEmail": "Organization Email",
    "field.phone": "Phone Number",
    "field.gender": "Gender",
    "field.birthPlace": "Birth Place",
    "field.birthDate": "Birth Date",
    "field.currentResidence": "Current Residence",
    "field.maritalStatus": "Marital Status",
    "field.weeklyWorkingDays": "Weekly Working Days",
    "field.weeklyWorkingHours": "Weekly Working Hours",
    "field.workingHours": "Daily Working Hours",
    "field.idNumber": "National ID (Encrypted)",
    "field.workingStartDate": "Working Start Date",
    "field.section": "Section / Department",
    "field.officeProject": "Office / Project",
    "field.workingPlace": "Working Place (City-District)",
    "field.officeLocation": "Office Location",
    "field.jobTitle": "Job Title",
    "field.employmentType": "Employment Type (Permanent / Volunteer)",
    "field.academicDegree": "Academic Degree",
    "field.certificateIssuer": "Certificate Issuer",
    "field.certificateFile": "Certificate File",
    "field.collegeDepartment": "College / Department",
    "field.skills": "Skills (comma separated)",
    "field.jobDuties": "Job Duties (comma separated)",
    "field.englishLevel": "English Level (1-5)",
    "field.baseSalary": "Base Salary",
    "field.resumeFile": "Resume File",
    "field.status": "Employee Status",
    "field.avatarUrl": "Avatar Photo URL",
    "field.actions": "Actions",

    // Status Values
    "status.Active": "Active",
    "status.On Leave": "On Leave",
    "status.Suspended": "Suspended",
    "status.Terminated": "Terminated",
    "status.Permanent": "Permanent",
    "status.Volunteer": "Volunteer",
    "status.Contract": "Contract",
    "status.Single": "Single",
    "status.Married": "Married",
    "status.Divorced": "Divorced",
    "status.Widowed": "Widowed",
    "status.Male": "Male",
    "status.Female": "Female",

    // Custody Assets
    "asset.title": "Employee Custody & Technical Assets Management",
    "asset.subtitle":
      "Register, track hardware assets, warranty status, and generate custody handover receipts.",
    "asset.name": "Asset / Device Name",
    "asset.category": "Asset Category",
    "asset.brand": "Brand / Manufacturer",
    "asset.serialNumber": "Serial Number (Unique)",
    "asset.specs": "Technical Specifications",
    "asset.purchaseDate": "Purchase Date",
    "asset.purchasePrice": "Purchase Price & Cost",
    "asset.warrantyStatus": "Warranty Status",
    "asset.warrantyExpiry": "Warranty Expiry Date",
    "asset.notes": "Notes & Condition",
    "asset.assignedDate": "Assigned Date",
    "asset.status": "Custody Status",
    "asset.employee": "Custodian Employee",
    "asset.assigned": "Assigned (In Custody)",
    "asset.returned": "Returned to Inventory",
    "asset.damaged": "Damaged / Under Repair",
    "asset.lost": "Lost / Reported Missing",
    "asset.valid": "Valid",
    "asset.expired": "Expired",
    "asset.no_warranty": "No Warranty",
    "asset.add_new": "Assign Asset to Custody",
    "asset.edit": "Edit Custody Asset",
    "asset.handover_receipt": "Print Handover Receipt",
    "asset.custody_of": "Assets in Custody of:",
    "asset.no_assets": "No custody assets registered for this employee yet.",
    "asset.serial_unique_hint":
      "Serial number must be unique across the organization.",
    "asset.new_category": "Add new category...",
    "asset.new_brand": "Add new brand...",

    // Job duties
    "duties.title": "Assigned Job Duties",
    "duties.hint":
      "Enter job duties separated by commas to display them as a structured task checklist.",
    "duties.list": "Key Duties & Responsibilities Checklist:",

    // Roles
    "role.super_admin": "Super Admin (Full Access)",
    "role.hr_manager": "HR Manager (Personnel & Custody)",
    "role.payroll_officer": "Payroll Officer (Salaries & Vouchers)",
    "role.auditor": "Compliance Auditor (Read-Only)",

    // Audit & Security
    "audit.title": "Cryptographic Tamper-Evident Audit Trail",
    "audit.subtitle":
      "Immutable log of every operation (create, update, delete, custody assignment) signed with HMAC-SHA256.",
    "audit.verify_integrity": "Verify Cryptographic Integrity",
    "audit.export_json": "Export JSON Trail",
    "audit.timestamp": "Timestamp",
    "audit.actor": "Actor & Role",
    "audit.action": "Action",
    "audit.entity": "Entity",
    "audit.diff": "Payload Diff",
    "audit.details": "Action details",

    // ID Card
    "card.title": "Official Employee Identity Card",
    "card.cr80": "CR-80 Standard",
    "card.dual_side": "Dual Side",
    "card.front": "Front",
    "card.back": "Back",
    "card.scan_verify": "SCAN TO VERIFY",
    "card.test_verify": "Test QR Verification",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Default language is 'ar' as requested!
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("iqra_lang");
    return saved === "en" || saved === "ar" ? saved : "ar";
  });

  const isRtl = language === "ar";

  useEffect(() => {
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = language;
    localStorage.setItem("iqra_lang", language);
  }, [language, isRtl]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string, fallback?: string): string => {
    const langDict = translations[language];
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English if missing in current
    if (translations.en[key]) {
      return translations.en[key];
    }
    return fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, isRtl, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context)
    throw new Error("useLanguage must be used within a LanguageProvider");
  return context;
};
