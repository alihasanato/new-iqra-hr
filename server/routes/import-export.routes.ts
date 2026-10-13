import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db/database.js';
import { authenticate, requirePermission, AuthenticatedRequest } from '../middleware/auth.js';
import { decryptField } from '../services/crypto.js';

const router = Router();

const CSV_HEADERS = [
  'Full name',
  'Personal Email Address',
  'Organization Email Address',
  'Phone number',
  'Gender',
  'Birth place',
  'Birth date',
  'Current residence',
  'Marital Status',
  'Weekly Working Days',
  'Weekly Working Hours',
  'Working Hours',
  'ID Number',
  'Working Start Date',
  'Section',
  'Office/Project',
  'Working Place (City-District)',
  'Office Location',
  'Job Title',
  'Permanent or volunteer',
  'Academic Degree',
  'Certificate Issuer',
  'Certificate (file)',
  'College/Institute - Department',
  'Skills (comma separated)',
  'Job duties',
  'English level (scale 1-5)',
  'Base Salary',
  'Resume (file)',
];

// GET /api/import-export/export-csv
router.get('/export-csv', authenticate, (req: AuthenticatedRequest, res) => {
  const allowSensitive = req.user?.role === 'super_admin' || 
                         req.user?.role === 'payroll_officer' || 
                         req.user?.permissions.includes('salary:read_sensitive');

  const employees = db.getEmployees({ decryptSensitive: allowSensitive });

  const rows = [CSV_HEADERS.join(';')];

  for (const emp of employees) {
    const row = [
      emp.fullName || '',
      emp.personalEmail || '',
      emp.orgEmail || '',
      emp.phone || '',
      emp.gender || '',
      emp.birthPlace || '',
      emp.birthDate || '',
      emp.currentResidence || '',
      emp.maritalStatus || '',
      emp.weeklyWorkingDays ?? 5,
      emp.weeklyWorkingHours ?? 40,
      emp.workingHours || '',
      emp.idNumber || '',
      emp.workingStartDate || '',
      emp.section || '',
      emp.officeProject || '',
      emp.workingPlace || '',
      emp.officeLocation || '',
      emp.jobTitle || '',
      emp.employmentType || '',
      emp.academicDegree || '',
      emp.certificateIssuer || '',
      emp.certificateFile || '',
      emp.collegeDepartment || '',
      emp.skills ? `"${emp.skills.replace(/"/g, '""')}"` : '',
      emp.jobDuties ? `"${emp.jobDuties.replace(/"/g, '""')}"` : '',
      emp.englishLevel ?? 3,
      emp.baseSalary || '',
      emp.resumeFile || '',
    ];
    rows.push(row.join(';'));
  }

  const csvContent = rows.join('\r\n');

  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: 'EXPORT',
    entityType: 'Employee',
    entityId: 'BULK_EXPORT',
    details: `Exported ${employees.length} employee records to CSV (sensitive fields ${allowSensitive ? 'included' : 'masked'})`,
    ipAddress: req.ip || '127.0.0.1',
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="iqra_hr_employees_${Date.now()}.csv"`);
  res.send(csvContent);
});

// POST /api/import-export/import-csv
router.post('/import-csv', authenticate, requirePermission('employees:write'), (req: AuthenticatedRequest, res) => {
  const { csvText } = req.body;
  if (!csvText || typeof csvText !== 'string') {
    res.status(400).json({ error: 'csvText is required in request body' });
    return;
  }

  const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length < 2) {
    res.status(400).json({ error: 'CSV must contain at least a header row and one data record.' });
    return;
  }

  // Detect delimiter (; or ,)
  const headerLine = lines[0];
  const delimiter = headerLine.includes(';') ? ';' : ',';
  const headers = headerLine.split(delimiter).map(h => h.trim().replace(/^"|"$/g, ''));

  const importedList = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    // Split by delimiter considering quotes
    const values: string[] = [];
    let current = '';
    let insideQuotes = false;
    for (let c = 0; c < line.length; c++) {
      const char = line[c];
      if (char === '"') {
        insideQuotes = !insideQuotes;
      } else if (char === delimiter && !insideQuotes) {
        values.push(current.trim().replace(/^"|"$/g, ''));
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim().replace(/^"|"$/g, ''));

    const rowObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = values[idx] || '';
    });

    const fullName = rowObj['Full name'] || rowObj['fullName'] || '';
    const orgEmail = rowObj['Organization Email Address'] || rowObj['orgEmail'] || '';
    const jobTitle = rowObj['Job Title'] || rowObj['jobTitle'] || '';

    if (!fullName || !orgEmail) {
      errors.push(`Row ${i}: Skipped due to missing Full name or Organization Email.`);
      continue;
    }

    const qrToken = `IQRA-VERIFY-${crypto.randomBytes(6).toString('hex')}`;

    try {
      const emp = db.addEmployee({
        fullName,
        personalEmail: rowObj['Personal Email Address'] || '',
        orgEmail,
        phone: rowObj['Phone number'] || '',
        gender: (rowObj['Gender'] === 'Female' ? 'Female' : 'Male') as 'Male' | 'Female',
        birthPlace: rowObj['Birth place'] || '',
        birthDate: rowObj['Birth date'] || '',
        currentResidence: rowObj['Current residence'] || '',
        maritalStatus: (rowObj['Marital Status'] as any) || 'Single',
        weeklyWorkingDays: Number(rowObj['Weekly Working Days']) || 5,
        weeklyWorkingHours: Number(rowObj['Weekly Working Hours']) || 40,
        workingHours: rowObj['Working Hours'] || '08:00 - 16:00',
        idNumber: rowObj['ID Number'] || '',
        workingStartDate: rowObj['Working Start Date'] || new Date().toISOString().split('T')[0],
        section: rowObj['Section'] || 'General Services',
        officeProject: rowObj['Office/Project'] || 'Central Operations',
        workingPlace: rowObj['Working Place (City-District)'] || 'Regional Office',
        officeLocation: rowObj['Office Location'] || 'HQ',
        jobTitle: jobTitle || 'Staff Member',
        employmentType: (rowObj['Permanent or volunteer'] === 'Volunteer' ? 'Volunteer' : 'Permanent') as any,
        academicDegree: rowObj['Academic Degree'] || 'University Degree',
        certificateIssuer: rowObj['Certificate Issuer'] || '',
        certificateFile: rowObj['Certificate (file)'] || '',
        collegeDepartment: rowObj['College/Institute - Department'] || '',
        skills: rowObj['Skills (comma separated)'] || '',
        jobDuties: rowObj['Job duties'] || rowObj['jobDuties'] || '',
        englishLevel: Number(rowObj['English level (scale 1-5)']) || 3,
        baseSalary: rowObj['Base Salary'] || '$3,000',
        resumeFile: rowObj['Resume (file)'] || '',
        status: 'Active',
        qrCodeToken: qrToken,
      });
      importedList.push(emp);
    } catch (err: any) {
      errors.push(`Row ${i}: Error saving employee (${err.message})`);
    }
  }

  if (importedList.length > 0) {
    db.logAudit({
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'CREATE',
      entityType: 'Employee',
      entityId: 'BULK_IMPORT',
      details: `Bulk imported ${importedList.length} employee records from CSV file`,
      changes: {
        after: {
          importedCount: importedList.length,
          errorsEncountered: errors.length,
        },
      },
      ipAddress: req.ip || '127.0.0.1',
    });
  }

  res.json({
    success: true,
    importedCount: importedList.length,
    errors,
  });
});

export default router;
