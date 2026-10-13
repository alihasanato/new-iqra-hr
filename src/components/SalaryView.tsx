import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Lock, 
  DollarSign, 
  CheckCircle2, 
  Plus, 
  FileText, 
  Printer, 
  Eye, 
  Briefcase,
  AlertCircle
} from 'lucide-react';
import { SalaryRecord, Employee } from '../types/index.js';
import { useAuth } from '../context/AuthContext.js';

interface SalaryViewProps {
  employees: Employee[];
}

export const SalaryView: React.FC<SalaryViewProps> = ({ employees }) => {
  const { canViewSalary, can, authFetch, user, switchDemoRole } = useAuth();
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activePayslip, setActivePayslip] = useState<SalaryRecord | null>(null);

  // Form state
  const [formEmployeeId, setFormEmployeeId] = useState('');
  const [formPayPeriod, setFormPayPeriod] = useState('October 2026');
  const [formBaseSalary, setFormBaseSalary] = useState(4000);
  const [formAllowances, setFormAllowances] = useState(500);
  const [formDeductions, setFormDeductions] = useState(300);
  const [formCurrency, setFormCurrency] = useState('USD');
  const [formStatus, setFormStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSalaries = async () => {
    if (!canViewSalary) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await authFetch('/api/salaries');
      if (res.ok) {
        const data = await res.json();
        setSalaries(data.salaries || []);
      }
    } catch (err) {
      console.error('Failed to fetch salaries:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSalaries();
  }, [canViewSalary]);

  const handleCreateSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmployeeId) return;
    setIsSubmitting(true);
    try {
      const res = await authFetch('/api/salaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: formEmployeeId,
          payPeriod: formPayPeriod,
          baseSalary: formBaseSalary,
          allowances: formAllowances,
          deductions: formDeductions,
          currency: formCurrency,
          paymentStatus: formStatus,
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        fetchSalaries();
      }
    } catch (err) {
      console.error('Failed to add salary entry:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // If user does not have permission
  if (!canViewSalary) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center text-center max-w-xl mx-auto my-12">
        <div className="w-14 h-14 rounded-full bg-amber-950/40 border border-amber-800/80 flex items-center justify-center mb-4 text-amber-400">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-slate-100">
          Compensation Access Restricted
        </h3>
        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          In compliance with administrative data protection protocols, payroll and salary ledgers are restricted by Role-Based Access Control (RBAC). Your current active role (<span className="text-cyan-400 font-semibold">{user?.role}</span>) does not possess the <code className="text-amber-300 font-mono">salary:read_sensitive</code> privilege.
        </p>

        <div className="mt-6 pt-6 border-t border-slate-800 w-full flex flex-col items-center gap-3">
          <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
            Test Access with Authorized Roles:
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => switchDemoRole('payroll_officer')}
              className="px-3.5 py-1.5 bg-amber-950/50 hover:bg-amber-900/60 text-amber-300 border border-amber-800/60 rounded-md text-xs transition-colors"
            >
              Switch to Payroll Officer
            </button>
            <button
              onClick={() => switchDemoRole('super_admin')}
              className="px-3.5 py-1.5 bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-800/60 rounded-md text-xs transition-colors"
            >
              Switch to Super Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalPayroll = salaries.reduce((acc, s) => acc + (s.netSalary || 0), 0);
  const paidCount = salaries.filter(s => s.paymentStatus === 'Paid').length;

  return (
    <div className="flex flex-col gap-4">
      {/* Metric strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
          <span className="text-slate-400 text-xs block">Total Disbursed Net Payroll</span>
          <div className="text-xl font-bold text-cyan-400 font-mono mt-1 tabular-nums">
            ${totalPayroll.toLocaleString()}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
          <span className="text-slate-400 text-xs block">Processed Transactions</span>
          <div className="text-xl font-bold text-emerald-400 font-mono mt-1 tabular-nums">
            {paidCount} of {salaries.length} records
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
          <span className="text-slate-400 text-xs block">Encryption Status</span>
          <div className="text-xs font-mono text-cyan-300 mt-2 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>AES-256-GCM Hardware Salted</span>
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex items-center justify-between bg-slate-900/60 p-3 rounded-lg border border-slate-800">
        <div className="text-xs text-slate-300">
          Showing confidential compensation ledgers for authorized officers.
        </div>

        {can('salary:write') && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Process Payroll Voucher</span>
          </button>
        )}
      </div>

      {/* Salary Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-medium tracking-wide">
                <th className="py-3 px-4">Voucher ID</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Pay Period</th>
                <th className="py-3 px-4">Base Salary</th>
                <th className="py-3 px-4">Allowances</th>
                <th className="py-3 px-4">Deductions</th>
                <th className="py-3 px-4">Net Salary</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Decrypting payroll database...
                  </td>
                </tr>
              ) : salaries.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No payroll entries recorded yet.
                  </td>
                </tr>
              ) : (
                salaries.map(s => (
                  <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-cyan-400 whitespace-nowrap">
                      {s.id}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-200">{s.employeeName}</div>
                      <div className="text-[10px] font-mono text-slate-500">{s.employeeId}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                      {s.payPeriod}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      ${s.baseSalary.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-emerald-400 whitespace-nowrap">
                      +${s.allowances.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-rose-400 whitespace-nowrap">
                      -${s.deductions.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-bold text-cyan-300 whitespace-nowrap">
                      ${s.netSalary.toLocaleString()} {s.currency}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`text-[11px] font-medium ${
                        s.paymentStatus === 'Paid' ? 'text-emerald-400' : 'text-amber-400'
                      }`}>
                        {s.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setActivePayslip(s)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 text-[11px] rounded transition-colors inline-flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" />
                        <span>View Slip</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payslip View Modal */}
      {activePayslip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100">
                  IQRA HR Official Compensation Statement
                </h3>
                <span className="text-[11px] font-mono text-cyan-400">{activePayslip.id}</span>
              </div>
              <button onClick={() => setActivePayslip(null)} className="text-slate-400 hover:text-slate-200">
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-slate-950/40 p-3 rounded border border-slate-800">
                <div>
                  <span className="text-slate-500 block text-[11px]">Employee Name</span>
                  <strong className="text-slate-200">{activePayslip.employeeName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Employee ID</span>
                  <strong className="font-mono text-cyan-400">{activePayslip.employeeId}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Pay Period</span>
                  <strong className="text-slate-200">{activePayslip.payPeriod}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Authorized Officer</span>
                  <strong className="text-slate-200">{activePayslip.approvedBy}</strong>
                </div>
              </div>

              <div className="border border-slate-800 rounded overflow-hidden">
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-800">
                    <tr className="bg-slate-950/40">
                      <td className="py-2 px-3 text-slate-400">Base Salary</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-200">
                        ${activePayslip.baseSalary.toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 text-slate-400">Allowances (Housing, Transport)</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-400">
                        +${activePayslip.allowances.toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 text-slate-400">Tax & Insurance Deductions</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-rose-400">
                        -${activePayslip.deductions.toLocaleString()}
                      </td>
                    </tr>
                    <tr className="bg-slate-950/60 font-bold border-t border-slate-700">
                      <td className="py-2.5 px-3 text-slate-200">Net Disbursed Amount</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-cyan-400 text-sm">
                        ${activePayslip.netSalary.toLocaleString()} {activePayslip.currency}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6 pt-3 border-t border-slate-800">
              <button
                onClick={() => window.print()}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Statement</span>
              </button>
              <button
                onClick={() => setActivePayslip(null)}
                className="px-4 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold rounded text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Salary Voucher Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6">
            <h3 className="text-sm font-bold text-slate-100 mb-4 flex items-center justify-between">
              <span>Generate Payroll Voucher</span>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-200">
                ✕
              </button>
            </h3>

            <form onSubmit={handleCreateSalary} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Employee *</label>
                <select
                  required
                  value={formEmployeeId}
                  onChange={e => setFormEmployeeId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="">Select Employee...</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.id})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Pay Period *</label>
                <input
                  type="text"
                  required
                  value={formPayPeriod}
                  onChange={e => setFormPayPeriod(e.target.value)}
                  placeholder="e.g. October 2026"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Base Salary</label>
                  <input
                    type="number"
                    value={formBaseSalary}
                    onChange={e => setFormBaseSalary(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Allowances</label>
                  <input
                    type="number"
                    value={formAllowances}
                    onChange={e => setFormAllowances(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Deductions</label>
                  <input
                    type="number"
                    value={formDeductions}
                    onChange={e => setFormDeductions(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded border border-slate-800 flex items-center justify-between font-mono">
                <span className="text-slate-400">Net Calculated:</span>
                <span className="text-cyan-400 font-bold text-sm">
                  ${(formBaseSalary + formAllowances - formDeductions).toLocaleString()} USD
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !formEmployeeId}
                  className="px-4 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold rounded text-xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Recording...' : 'Authorize Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
