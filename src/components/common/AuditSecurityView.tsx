import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Shield, Key, FileCheck, CheckCircle2, Lock, Search, Calendar } from 'lucide-react';

export const AuditSecurityView: React.FC = () => {
  const { auditLogs, currentUser } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  if (!currentUser) return null;

  // Strictly scope activity & authorization logs to the active account and its own role only.
  // No authorization or login events from other users or other roles are ever visible.
  const visibleLogs = auditLogs.filter(
    (log) =>
      log.role === currentUser.role &&
      log.actorUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const filteredLogs = visibleLogs.filter((log) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.securityStatus.toLowerCase().includes(q) ||
      (log.details && log.details.toLowerCase().includes(q))
    );
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Authorized':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Authorized
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-blue-800 bg-blue-100 px-2 py-0.5 rounded">
            <CheckCircle2 className="w-3 h-3 text-blue-600" />
            Completed
          </span>
        );
      case 'Signed':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-purple-800 bg-purple-100 px-2 py-0.5 rounded">
            <Lock className="w-3 h-3 text-purple-600" />
            Signed
          </span>
        );
      case 'Scheduled':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
            <Calendar className="w-3 h-3 text-amber-600" />
            Scheduled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-teal-800 bg-teal-100 px-2 py-0.5 rounded">
            <Shield className="w-3 h-3 text-teal-600" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#393646] text-[#F4EEE0] p-6 rounded-xl border border-[#4F4557] shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">
                My Activity &amp; Audit History
              </h2>
            </div>
            <p className="text-xs text-[#F4EEE0]/80 mt-1 max-w-2xl leading-relaxed">
              Private activity log for <strong>{currentUser.name}</strong> (@{currentUser.username}) ·{' '}
              {currentUser.role.toUpperCase()} portal actions only.
            </p>
          </div>
          <div className="text-right sm:border-l sm:border-[#4F4557] sm:pl-6 shrink-0">
            <div className="font-mono text-2xl font-bold text-white tabular-nums">
              {visibleLogs.length}
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#F4EEE0]/60">
              Your Events
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#F4EEE0] p-5 rounded-xl border border-[#6D5D6E]/30 shadow-xs">
          <div className="flex items-center gap-2 mb-2 text-[#393646]">
            <Key className="w-4 h-4 text-[#4F4557]" />
            <h3 className="text-sm font-bold">Isolated Role Sessions</h3>
          </div>
          <p className="text-xs text-[#6D5D6E] leading-relaxed">
            Activity and authorization records are strictly scoped to your signed-in {currentUser.role} account.
          </p>
        </div>

        <div className="bg-[#F4EEE0] p-5 rounded-xl border border-[#6D5D6E]/30 shadow-xs">
          <div className="flex items-center gap-2 mb-2 text-[#393646]">
            <Lock className="w-4 h-4 text-[#4F4557]" />
            <h3 className="text-sm font-bold">Username-Driven Coordination</h3>
          </div>
          <p className="text-xs text-[#6D5D6E] leading-relaxed">
            Appointments and laboratory test schedules are routed directly using verified account usernames.
          </p>
        </div>

        <div className="bg-[#F4EEE0] p-5 rounded-xl border border-[#6D5D6E]/30 shadow-xs">
          <div className="flex items-center gap-2 mb-2 text-[#393646]">
            <FileCheck className="w-4 h-4 text-[#4F4557]" />
            <h3 className="text-sm font-bold">Original File Preservation</h3>
          </div>
          <p className="text-xs text-[#6D5D6E] leading-relaxed">
            Scanned prescriptions and lab reports retain both structured extracted data and the original uploaded document.
          </p>
        </div>
      </div>

      <div className="bg-[#F4EEE0] p-4 rounded-xl border border-[#6D5D6E]/30 flex items-center gap-2">
        <Search className="w-4 h-4 text-[#6D5D6E]" />
        <input
          type="text"
          placeholder="Search your activity log..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white/80 border border-[#6D5D6E]/30 text-xs px-3 py-2 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4F4557] text-[#393646]"
        />
      </div>

      <div className="bg-white rounded-xl border border-[#6D5D6E]/30 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#393646] text-[#F4EEE0] text-[11px] font-mono uppercase tracking-wider">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Account</th>
                <th className="py-3 px-4">Action Description</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6D5D6E]/15 text-xs text-[#393646]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-[#6D5D6E]">
                    No activity recorded for @{currentUser.username} yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F4EEE0]/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-[#6D5D6E] whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-[#393646]">{log.actorName}</div>
                      <div className="font-mono text-[10px] text-[#6D5D6E]">@{log.actorUsername}</div>
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-medium text-[#393646]">{log.action}</div>
                      {log.details && (
                        <div className="text-[11px] font-mono text-[#6D5D6E] mt-0.5">
                          {log.details}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {getStatusBadge(log.securityStatus)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
