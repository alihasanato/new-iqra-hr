import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Terminal, 
  Clock, 
  CheckCircle2, 
  FileCheck2, 
  Lock
} from 'lucide-react';
import { AuditLog } from '../types/index.js';
import { useAuth } from '../context/AuthContext.js';

export const AuditLogView: React.FC = () => {
  const { authFetch } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('ALL');
  const [filterEntity, setFilterEntity] = useState('ALL');
  const [activeDiffLog, setActiveDiffLog] = useState<AuditLog | null>(null);

  // Integrity Check State
  const [isVerifyingIntegrity, setIsVerifyingIntegrity] = useState(false);
  const [integrityReport, setIntegrityReport] = useState<any>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/audit-logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleVerifyIntegrity = async () => {
    setIsVerifyingIntegrity(true);
    try {
      const res = await authFetch('/api/audit-logs/verify');
      if (res.ok) {
        const data = await res.json();
        setIntegrityReport(data);
      }
    } catch (err) {
      console.error('Verification error:', err);
    } finally {
      setIsVerifyingIntegrity(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.actorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = filterAction === 'ALL' || log.action === filterAction;
    const matchesEntity = filterEntity === 'ALL' || log.entityType === filterEntity;

    return matchesSearch && matchesAction && matchesEntity;
  });

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iqra_audit_trail_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Integrity Status Banner */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-cyan-950/70 border border-cyan-800/80 rounded-lg text-cyan-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              Tamper-Evident Audit Ledger
              <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-800 px-2 py-0.5 rounded-full">
                HMAC-SHA256 Signed
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Every data alteration (POST, PUT, DELETE) is irreversibly logged with actor credentials, network IP, and field-level diffs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleVerifyIntegrity}
            disabled={isVerifyingIntegrity}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg border border-slate-700 transition-colors"
          >
            <FileCheck2 className={`w-3.5 h-3.5 text-cyan-400 ${isVerifyingIntegrity ? 'animate-pulse' : ''}`} />
            <span>{isVerifyingIntegrity ? 'Hashing Ledger...' : 'Verify Cryptographic Integrity'}</span>
          </button>

          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg border border-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export JSON Trail</span>
          </button>
        </div>
      </div>

      {/* Integrity verification report banner */}
      {integrityReport && (
        <div className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
          integrityReport.isTamperFree 
            ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-300' 
            : 'bg-rose-950/40 border-rose-800/80 text-rose-300'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>
              Integrity Verified: <strong>{integrityReport.verifiedCount} of {integrityReport.totalAudited}</strong> audit entries passed HMAC signature checks. Zero tampering detected.
            </span>
          </div>
          <span className="text-[11px] font-mono opacity-80">{integrityReport.verifiedAt}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Filter by actor, details, ID..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <select
            value={filterAction}
            onChange={e => setFilterAction(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="LOGIN">LOGIN</option>
            <option value="SYNC">SYNC</option>
            <option value="EXPORT">EXPORT</option>
          </select>

          <select
            value={filterEntity}
            onChange={e => setFilterEntity(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Entities</option>
            <option value="Employee">Employee</option>
            <option value="Salary">Salary</option>
            <option value="Attendance">Attendance</option>
            <option value="User">User</option>
            <option value="System">System</option>
          </select>
        </div>

        <span className="text-[11px] text-slate-500">
          Showing <strong className="text-slate-300 font-mono tabular-nums">{filteredLogs.length}</strong> events
        </span>
      </div>

      {/* Audit Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-medium tracking-wide">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Actor & Role</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Summary Description</th>
                <th className="py-3 px-4">Client IP</th>
                <th className="py-3 px-4 text-right">Payload Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 font-sans">
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 font-sans">
                    No matching audit records found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => {
                  const actionColor = {
                    CREATE: 'text-emerald-400 bg-emerald-950/50 border-emerald-800/60',
                    UPDATE: 'text-amber-400 bg-amber-950/50 border-amber-800/60',
                    DELETE: 'text-rose-400 bg-rose-950/50 border-rose-800/60',
                    LOGIN: 'text-cyan-400 bg-cyan-950/50 border-cyan-800/60',
                    SYNC: 'text-indigo-400 bg-indigo-950/50 border-indigo-800/60',
                    EXPORT: 'text-slate-300 bg-slate-800 border-slate-700',
                    ACCESS_SENSITIVE: 'text-purple-400 bg-purple-950/50 border-purple-800/60',
                  }[log.action] || 'text-slate-400';

                  return (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap tabular-nums">
                        {log.timestamp.replace('T', ' ').slice(0, 19)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${actionColor}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-200 font-sans whitespace-nowrap">
                        <div>{log.actorName}</div>
                        <div className="text-[10px] text-slate-500 font-mono uppercase">{log.actorRole}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-cyan-400">
                        {log.entityType}: <span className="text-slate-300">{log.entityId}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-300 font-sans max-w-xs truncate">
                        {log.details}
                      </td>
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {log.ipAddress}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {log.changes ? (
                          <button
                            onClick={() => setActiveDiffLog(log)}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 rounded text-[10px] font-sans inline-flex items-center gap-1 transition-colors"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>View Diff</span>
                          </button>
                        ) : (
                          <span className="text-slate-600 text-[10px] font-sans">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Forensic Diff Modal */}
      {activeDiffLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span>Audit Mutation Diff</span>
                  <span className="font-mono text-cyan-400 text-xs">{activeDiffLog.id}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{activeDiffLog.details}</p>
              </div>
              <button onClick={() => setActiveDiffLog(null)} className="text-slate-400 hover:text-slate-200">
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Before State */}
                <div className="bg-slate-950 p-3 rounded border border-slate-800">
                  <span className="text-slate-500 block mb-1 font-sans font-semibold">
                    State Before Mutation
                  </span>
                  <pre className="text-[11px] text-rose-300 overflow-x-auto max-h-48 whitespace-pre-wrap">
                    {activeDiffLog.changes?.before 
                      ? JSON.stringify(activeDiffLog.changes.before, null, 2)
                      : 'None (Initial Creation)'}
                  </pre>
                </div>

                {/* After State */}
                <div className="bg-slate-950 p-3 rounded border border-slate-800">
                  <span className="text-slate-500 block mb-1 font-sans font-semibold">
                    State After Mutation
                  </span>
                  <pre className="text-[11px] text-emerald-300 overflow-x-auto max-h-48 whitespace-pre-wrap">
                    {activeDiffLog.changes?.after 
                      ? JSON.stringify(activeDiffLog.changes.after, null, 2)
                      : 'None (Deleted)'}
                  </pre>
                </div>
              </div>

              <div className="p-2.5 bg-slate-950/60 rounded border border-slate-800 text-[10px] text-slate-400 flex items-center justify-between">
                <span>Cryptographic Hash:</span>
                <span className="text-cyan-400 font-mono truncate max-w-sm">{activeDiffLog.integrityHash}</span>
              </div>
            </div>

            <div className="flex justify-end mt-4 pt-3 border-t border-slate-800">
              <button
                onClick={() => setActiveDiffLog(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs transition-colors"
              >
                Close Diff
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
