import { Router } from 'express';
import { db } from '../db/database.js';
import { authenticate, requirePermission, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/salaries - List salary records
router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
  const isAuthorized = req.user?.role === 'super_admin' || 
                       req.user?.role === 'payroll_officer' || 
                       req.user?.permissions.includes('salary:read_sensitive');

  if (!isAuthorized) {
    res.status(403).json({
      error: 'Restricted: You do not have permission to view salary and compensation ledgers.',
      userRole: req.user?.role,
    });
    return;
  }

  const { employeeId, payPeriod } = req.query;
  let salaries = db.getSalaries();

  if (employeeId && typeof employeeId === 'string') {
    salaries = salaries.filter(s => s.employeeId === employeeId);
  }

  if (payPeriod && typeof payPeriod === 'string') {
    salaries = salaries.filter(s => s.payPeriod === payPeriod);
  }

  res.json({ salaries });
});

// POST /api/salaries - Add salary compensation entry
router.post('/', authenticate, requirePermission('salary:write'), (req: AuthenticatedRequest, res) => {
  const { 
    employeeId, 
    payPeriod, 
    baseSalary, 
    financialBonus, 
    responsibilityAllowance, 
    absenceDeduction, 
    advanceDeduction, 
    total,
    allowances, 
    deductions, 
    currency, 
    paymentStatus, 
    notes 
  } = req.body;

  if (!employeeId || !payPeriod || baseSalary === undefined) {
    res.status(400).json({ error: 'employeeId, payPeriod, and baseSalary are required' });
    return;
  }

  const employee = db.getRawEmployeeById(employeeId);
  if (!employee) {
    res.status(404).json({ error: 'Employee not found' });
    return;
  }

  const base = Number(baseSalary) || 0;
  const finBonus = Number(financialBonus) || 0;
  const respAllow = Number(responsibilityAllowance) || 0;
  const absDed = Number(absenceDeduction) || 0;
  const advDed = Number(advanceDeduction) || 0;

  const net = total !== undefined ? Number(total) : (base + finBonus + respAllow - absDed - advDed);
  const allow = allowances !== undefined ? Number(allowances) : (finBonus + respAllow);
  const ded = deductions !== undefined ? Number(deductions) : (absDed + advDed);

  const newRecord = db.addSalaryRecord({
    employeeId,
    employeeName: employee.fullName,
    payPeriod,
    baseSalary: base,
    financialBonus: finBonus,
    responsibilityAllowance: respAllow,
    absenceDeduction: absDed,
    advanceDeduction: advDed,
    total: net,
    allowances: allow,
    deductions: ded,
    netSalary: net,
    currency: currency || 'USD',
    paymentStatus: paymentStatus || 'Pending',
    paymentDate: paymentStatus === 'Paid' ? new Date().toISOString().split('T')[0] : undefined,
    notes: notes || '',
    approvedBy: req.user!.fullName,
  });

  // Audit log
  db.logAudit({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: req.user!.role,
    action: 'CREATE',
    entityType: 'Salary',
    entityId: newRecord.id,
    details: `Generated payroll record for ${employee.fullName} (${payPeriod}) - Base: ${base}, Bonus: ${finBonus}, Allowance: ${respAllow}, AbsDed: ${absDed}, AdvDed: ${advDed}, Total: ${newRecord.currency} ${net}`,
    changes: {
      after: {
        employeeId,
        payPeriod,
        baseSalary: base,
        financialBonus: finBonus,
        responsibilityAllowance: respAllow,
        absenceDeduction: absDed,
        advanceDeduction: advDed,
        total: net,
        netSalary: net,
        paymentStatus: newRecord.paymentStatus,
      },
    },
    ipAddress: req.ip || '127.0.0.1',
  });

  res.status(201).json({ salary: newRecord });
});

export default router;
