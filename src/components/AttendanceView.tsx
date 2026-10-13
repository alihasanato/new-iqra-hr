import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  UserCheck, 
  Plus, 
  Search,
  Filter
} from 'lucide-react';
import { AttendanceRecord, Employee } from '../types/index.js';
import { useAuth } from '../context/AuthContext.js';

interface AttendanceViewProps {
  employees: Employee[];
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({ employees }) => {
  const { canManageAttendance, authFetch } = useAuth();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('ALL');

  // New record form state
  const [formEmployeeId, setFormEmployeeId] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formCheckIn, setFormCheckIn] = useState('08:00');
  const [formCheckOut, setFormCheckOut] = useState('16:00');
  const [formStatus, setFormStatus] = useState<'Present' | 'Late' | 'Absent' | 'On Leave' | 'Remote'>('Present');
  const [formNotes, setFormNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchAttendance = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/attendance');
      const data = await res.json();
      if (data.attendance) {
        setAttendance(data.attendance);
      }
    } catch (err) {
      console.error('Failed to fetch attendance:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const handleLogAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmployeeId) return;
    setIsSubmitting(true);
    try {
      const res = await authFetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: formEmployeeId,
          date: formDate,
          checkIn: formCheckIn,
          checkOut: formCheckOut,
          status: formStatus,
          notes: formNotes,
        }),
      });
      if (res.ok) {
        setShowLogModal(false);
        fetchAttendance();
      }
    } catch (err) {
      console.error('Failed to log attendance:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = attendance.filter(item => {
    const matchesEmp = selectedEmployee === 'ALL' || item.employeeId === selectedEmployee;
    const matchesDate = !selectedDate || item.date === selectedDate;
    return matchesEmp && matchesDate;
  });

  // Calculate statistics
  const presentCount = filtered.filter(a => a.status === 'Present' || a.status === 'Remote').length;
  const lateCount = filtered.filter(a => a.status === 'Late').length;
  const leaveCount = filtered.filter(a => a.status === 'On Leave').length;
  const totalHours = filtered.reduce((acc, a) => acc + (a.hoursWorked || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      {/* Top Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
          <span className="text-slate-400 text-xs block">Active / Present</span>
          <div className="text-xl font-bold text-cyan-400 font-mono mt-1 tabular-nums">
            {presentCount}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
          <span className="text-slate-400 text-xs block">Late Arrivals</span>
          <div className="text-xl font-bold text-amber-400 font-mono mt-1 tabular-nums">
            {lateCount}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
          <span className="text-slate-400 text-xs block">Approved Leaves</span>
          <div className="text-xl font-bold text-slate-300 font-mono mt-1 tabular-nums">
            {leaveCount}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
          <span className="text-slate-400 text-xs block">Logged Hours</span>
          <div className="text-xl font-bold text-emerald-400 font-mono mt-1 tabular-nums">
            {totalHours.toFixed(1)} hrs
          </div>
        </div>
      </div>

      {/* Filter and Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedEmployee}
              onChange={e => setSelectedEmployee(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Employees</option>
              {employees.map(e => (
                <option key={e.id} value={e.id}>{e.fullName} ({e.id})</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            {selectedDate && (
              <button
                onClick={() => setSelectedDate('')}
                className="text-[11px] text-cyan-400 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {canManageAttendance && (
          <button
            onClick={() => setShowLogModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Daily Attendance</span>
          </button>
        )}
      </div>

      {/* Attendance Ledger Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-medium tracking-wide">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Employee ID & Name</th>
                <th className="py-3 px-4">Check-In</th>
                <th className="py-3 px-4">Check-Out</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Recorded By</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Loading attendance entries...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No attendance records for the selected criteria.
                  </td>
                </tr>
              ) : (
                filtered.map(record => (
                  <tr key={record.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                      {record.date}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-200">{record.employeeName}</div>
                      <div className="text-[10px] font-mono text-cyan-400">{record.employeeId}</div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {record.checkIn}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {record.checkOut}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-200 whitespace-nowrap">
                      {record.hoursWorked} hrs
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`text-[11px] font-medium ${
                        record.status === 'Present' || record.status === 'Remote'
                          ? 'text-emerald-400'
                          : record.status === 'Late'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {record.recordedBy}
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {record.notes || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6">
            <h3 className="text-sm font-bold text-slate-100 mb-4 flex items-center justify-between">
              <span>Log Daily Attendance</span>
              <button onClick={() => setShowLogModal(false)} className="text-slate-400 hover:text-slate-200">
                ✕
              </button>
            </h3>

            <form onSubmit={handleLogAttendance} className="space-y-3 text-xs">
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
                <label className="block text-slate-400 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={e => setFormDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Check In</label>
                  <input
                    type="time"
                    value={formCheckIn}
                    onChange={e => setFormCheckIn(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Check Out</label>
                  <input
                    type="time"
                    value={formCheckOut}
                    onChange={e => setFormCheckOut(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Status</label>
                <select
                  value={formStatus}
                  onChange={e => setFormStatus(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="Present">Present</option>
                  <option value="Late">Late</option>
                  <option value="Absent">Absent</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Optional verification notes"
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !formEmployeeId}
                  className="px-4 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold rounded text-xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Recording...' : 'Record Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
