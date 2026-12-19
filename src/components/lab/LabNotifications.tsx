import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LabRequest } from '../../types';
import { LabSampleSchedulerModal } from './LabSampleSchedulerModal';
import { Bell, Calendar, CheckCircle2, FlaskConical, ArrowRight } from 'lucide-react';

export const LabNotifications: React.FC = () => {
  const { currentUser, notifications, labRequests, markNotificationRead, setActiveLabTab } = useApp();
  const [schedulingReq, setSchedulingReq] = useState<LabRequest | null>(null);

  if (!currentUser) return null;

  const labNotifs = notifications.filter(
    (n) =>
      n.role === 'laboratory' &&
      n.recipientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const pendingReqs = labRequests.filter(
    (r) =>
      r.labUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      r.status === 'Pending Scheduling'
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <LabSampleSchedulerModal request={schedulingReq} onClose={() => setSchedulingReq(null)} />

      {/* Header */}
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Laboratory Notifications & Dispatch Alerts</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            {currentUser.name} (@{currentUser.username}) · Incoming test schedules, patient slot confirmations, and
            dispatch queue.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveLabTab('requests')}
          className="px-4 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5 self-start"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Open Bookings from People</span>
        </button>
      </div>

      {/* Pending Action Banner */}
      {pendingReqs.length > 0 && (
        <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-5 border-2 border-amber-500/70 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider font-mono">
              <Calendar className="w-4 h-4" />
              <span>Pending Sample Scheduling ({pendingReqs.length})</span>
            </div>
            <h3 className="text-base font-bold text-white">
              Test Schedule for {pendingReqs[0].patientName} (@{pendingReqs[0].patientUsername})
            </h3>
            <p className="text-xs text-[#F4EEE0]/80">
              Tests: {pendingReqs[0].tests.join(', ')}
              {pendingReqs[0].preferredSchedule ? ` · Preferred: ${pendingReqs[0].preferredSchedule}` : ''}
            </p>
          </div>

          <button
            onClick={() => setSchedulingReq(pendingReqs[0])}
            className="px-4 py-2.5 rounded-lg bg-[#F4EEE0] hover:bg-white text-[#393646] text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <span>Offer Sample Timing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Notification Stream */}
      <div className="space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#6D5D6E]">
          Recent Diagnostic Updates ({labNotifs.length})
        </h3>

        {labNotifs.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#6D5D6E]/40 mx-auto" />
            <p className="text-sm font-semibold text-[#393646]">No Laboratory Notifications Yet</p>
            <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
              Test schedules sent by patients or physicians to @{currentUser.username} will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {labNotifs.map((notif) => (
              <div
                key={notif.id}
                onClick={() => markNotificationRead(notif.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  notif.read
                    ? 'bg-white border-[#6D5D6E]/20'
                    : 'bg-[#F4EEE0]/60 border-[#4F4557] shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-[#393646] text-[#F4EEE0] shrink-0">
                      {notif.type === 'lab_schedule' ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <FlaskConical className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-[#393646]">{notif.title}</h4>
                        {!notif.read && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                      </div>
                      <p className="text-xs text-[#6D5D6E] mt-1">{notif.message}</p>
                      <span className="text-[11px] font-mono text-[#6D5D6E]/80 block mt-1.5">
                        {notif.timestamp}
                      </span>
                    </div>
                  </div>

                  {notif.actionType === 'schedule_lab' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveLabTab('requests');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold shrink-0"
                    >
                      Open Requests
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
