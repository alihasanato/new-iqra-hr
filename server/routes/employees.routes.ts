import { Router } from 'express';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { db, Employee } from '../db/database.js';
import { authenticate, requirePermission, AuthenticatedRequest } from '../middleware/auth.js';
import { decryptField } from '../services/crypto.js';

const router = Router();

// Helper to determine if user can see sensitive fields
function canViewSensitive(req: AuthenticatedRequest): boolean {
  if (!req.user) return false;
  return req.user.role === 'super_admin' || 
         req.user.role === 'payroll_officer' || 
         req.user.permissions.includes('salary:read_sensitive');
}

// GET /api/employees - List employees
router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
  const allowSensitive = canViewSensitive(req);
  const { search, section, employmentType, status } = req.query;

  let employees = db.getEmployees({ decryptSensitive: allowSensitive });

  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    employees = employees.filter(e => 
      e.fullName.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      e.jobTitle.toLowerCase().includes(q) ||
      e.section.toLowerCase().includes(q) ||
      e.orgEmail.toLowerCase().includes(q)
    );
  }

  if (section && typeof section === 'string') {
    employees = employees.filter(e => e.section === section);
  }

  if (employmentType && typeof employmentType === 'string') {
    employees = employees.filter(e => e.employmentType === employmentType);
  }

  if (status && typeof status === 'string') {
    employees = employees.filter(e => e.status === status);
  }

  res.json({
    employees,
    meta: {
      total: employees.length,
      sensitiveFieldsAccessible: allowSensitive,
      userRole: req.user?.role,
    },
  });
});

// GET /api/employees/:id - Single employee
router.get('/:id', authenticate, (req: AuthenticatedRequest, res) => {
  const allowSensitive = canViewSensitive(req);
  const employee = db.getEmployeeById(req.params.id, { decryptSensitive: allowSensitive });

  if (!employee) {
    res.status(404).json({ error: 'Employee not found' });
    return;
  }

  res.json({ employee, sensitiveFieldsAccessible: allowSensitive });
});

// GET /api/employees/:id/qr - QR Code image & verification payload
router.get('/:id/qr', authenticate, async (req: AuthenticatedRequest, res) => {
  const employee = db.getEmployeeById(req.params.id, { decryptSensitive: false });
  if (!employee) {
    res.status(404).json({ error: 'Employee not found' });
    return;
  }

  try {
    const verificationPayload = JSON.stringify({
      org: 'IQRA HR Portal',
      empId: employee.id,
      name: employee.fullName,
      role: employee.jobTitle,
      section: employee.section,
      token: employee.qrCodeToken,
      issued: employee.workingStartDate,
      vUrl: `/verify?id=${employee.id}&token=${employee.qrCodeToken}`,
    });

    const qrDataUrl = await QRCode.toDataURL(verificationPayload, {
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 320,
      color: {
        dark: '#0077B6', // IQRA primary cyan/deep cerulean
        light: '#FFFFFF',
      },
    });

    res.json({
      qrCodeDataUrl: qrDataUrl,
      verificationPayload: JSON.parse(verificationPayload),
      employeeId: employee.id,
      fullName: employee.fullName,
    });
  } catch (err) {
    console.error('QR generation error:', err);
    res.status(500).json({ error: 'Failed to generate verification QR code' });
  }
});

// POST /api/employees/verify-qr - Verify QR token
router.post('/verify-qr', (req, res) => {
  const { empId, token } = req.body;
  if (!empId || !token) {
    res.status(400).json({ valid: false, error: 'Missing employee ID or token' });
    return;
  }

  const rawEmp = db.getRawEmployeeById(empId);
  if (!rawEmp) {
    res.status(404).json({ valid: false, error: 'Employee record does not exist' });
    return;
  }

  const isValid = rawEmp.qrCodeToken === token;
  res.json({
    valid: isValid,
    status: rawEmp.status,
    employee: {
      id: rawEmp.id,
      fullName: rawEmp.fullName,
      jobTitle: rawEmp.jobTitle,
      section: rawEmp.section,
      officeProject: rawEmp.officeProject,
      workingPlace: rawEmp.workingPlace,
      employmentType: rawEmp.employmentType,
      workingStartDate: rawEmp.workingStartDate,
      status: rawEmp.status,
    },
    verifiedAt: new Date().toISOString(),
  });
});

// POST /api/employees - Create employee
router.post('/', authenticate, requirePermission('employees:write'), (req: AuthenticatedRequest, res) => {
  const data = req.body;

  if (!data.fullName || !data.orgEmail || !data.jobTitle) {
    res.status(400).json({ error: 'Full name, Organization email, and Job title are required fields.' });
    return;
  }

  const qrToken = `IQRA-VERIFY-${crypto.randomBytes(6).toString('hex')}`;

  const newEmployee = db.addEmployee({
    fullName: data.fullName,
    personalEmail: data.personalEmail || '',
    orgEmail: data.orgEmail,
    phone: data.phone || '',
    gender: data.gender || 'Male',
    birthPlace: data.birthPlace || '',
    birthDate: data.birthDate || '',
    currentResidence: data.currentResidence || '',
    maritalStatus: data.maritalStatus || 'Single',
    weeklyWorkingDays: Number(data.weeklyWorkingDays) || 5,
    weeklyWorkingHours: Number(data.weeklyWorkingHours) || 40,
    workingHours: data.workingHours || '08:00 - 16:00',
    idNumber: data.idNumber || '',
    workingStartDate: data.workingStartDate || new Date().toISOString().split('T')[0],
    section: data.section || 'General Operations',
    officeProject: data.officeProject || 'Central HQ',
    workingPlace: data.workingPlace || 'HQ Campus',
    officeLocation: data.officeLocation || 'Main Building',
    jobTitle: data.jobTitle,
    employmentType: data.employmentType || 'Permanent',
    academicDegree: data.academicDegree || 'Bachelor Degree',
    certificateIssuer: data.certificateIssuer || '',
    certificateFile: data.certificateFile || '',
    collegeDepartment: data.collegeDepartment || '',
    skills: data.skills || '',
    englishLevel: Number(data.englishLevel) || 3,
    baseSalary: data.baseSalary || '$3,000',
    resumeFile: data.resumeFile || '',
    jobDuties: data.jobDuties || '',
    avatarUrl: data.avatarUrl || '',
    status: data.status || 'Active',
    qrCodeToken: qrToken,
  });

  // Audit log
  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: 'CREATE',
    entityType: 'Employee',
    entityId: newEmployee.id,
    details: `Created new employee record for '${newEmployee.fullName}' (${newEmployee.jobTitle})`,
    changes: {
      after: {
        id: newEmployee.id,
        fullName: newEmployee.fullName,
        jobTitle: newEmployee.jobTitle,
        section: newEmployee.section,
        employmentType: newEmployee.employmentType,
        workingStartDate: newEmployee.workingStartDate,
      },
    },
    ipAddress: req.ip || '127.0.0.1',
  });

  const allowSensitive = canViewSensitive(req);
  res.status(201).json({
    employee: db.getEmployeeById(newEmployee.id, { decryptSensitive: allowSensitive }),
  });
});

// PUT /api/employees/:id - Update employee
router.put('/:id', authenticate, requirePermission('employees:write'), (req: AuthenticatedRequest, res) => {
  const id = req.params.id;
  const existingRaw = db.getRawEmployeeById(id);

  if (!existingRaw) {
    res.status(404).json({ error: 'Employee not found' });
    return;
  }

  const updates = req.body;
  const allowSensitive = canViewSensitive(req);

  // If user lacks permission to write salary, do not allow changing baseSalary
  if (updates.baseSalary !== undefined && !req.user!.permissions.includes('salary:write') && req.user!.role !== 'super_admin' && req.user!.role !== 'payroll_officer') {
    delete updates.baseSalary;
  }

  const updated = db.updateEmployee(id, updates);
  if (!updated) {
    res.status(500).json({ error: 'Failed to update employee' });
    return;
  }

  // Record audit log
  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: 'UPDATE',
    entityType: 'Employee',
    entityId: id,
    details: `Updated employee record for '${updated.fullName}'`,
    changes: {
      before: {
        fullName: existingRaw.fullName,
        jobTitle: existingRaw.jobTitle,
        section: existingRaw.section,
        status: existingRaw.status,
      },
      after: {
        fullName: updated.fullName,
        jobTitle: updated.jobTitle,
        section: updated.section,
        status: updated.status,
      },
    },
    ipAddress: req.ip || '127.0.0.1',
  });

  res.json({
    employee: db.getEmployeeById(id, { decryptSensitive: allowSensitive }),
  });
});

// DELETE /api/employees/:id - Delete employee
router.delete('/:id', authenticate, requirePermission('employees:delete'), (req: AuthenticatedRequest, res) => {
  const id = req.params.id;
  const existing = db.getEmployeeById(id, { decryptSensitive: false });

  if (!existing) {
    res.status(404).json({ error: 'Employee not found' });
    return;
  }

  const success = db.deleteEmployee(id);
  if (!success) {
    res.status(500).json({ error: 'Failed to delete employee' });
    return;
  }

  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: 'DELETE',
    entityType: 'Employee',
    entityId: id,
    details: `Deleted employee record '${existing.fullName}' (ID: ${id})`,
    changes: {
      before: {
        id,
        fullName: existing.fullName,
        jobTitle: existing.jobTitle,
        section: existing.section,
      },
    },
    ipAddress: req.ip || '127.0.0.1',
  });

  res.json({ success: true, message: `Employee ${id} deleted successfully.` });
});

export default router;
