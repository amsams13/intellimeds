import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LabRequest } from '../../types';
import { LabSampleSchedulerModal } from './LabSampleSchedulerModal';
import { CreateAndSendReportModal } from './CreateAndSendReportModal';
import { Calendar, FilePlus, CheckCircle2, Clock, FlaskConical } from 'lucide-react';

type BookingFilter = 'All' | 'Pending Scheduling' | 'Timing Offered' | 'Timing Confirmed' | 'Completed';

export const LabRequestsList: React.FC = () => {
  const { currentUser, labRequests } = useApp();
  const [schedulingReq, setSchedulingReq] = useState<LabRequest | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTargetReq, setReportTargetReq] = useState<LabRequest | null>(null);
  const [filter, setFilter] = useState<BookingFilter>('All');

  if (!currentUser) return null;

  const myBookings = labRequests.filter(
    (r) => r.labUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const filteredBookings = myBookings.filter((req) => {
    if (filter === 'All') return true;
    if (filter === 'Completed') {
      return req.status === 'Dispatched' || req.status === 'Accepted by Patient';
    }
    return req.status === filter;
  });

  const counts = {
    total: myBookings.length,
    pending: myBookings.filter((r) => r.status === 'Pending Scheduling').length,
    confirmed: myBookings.filter((r) => r.status === 'Timing Confirmed').length,
    dispatched: myBookings.filter((r) => r.status === 'Dispatched' || r.status === 'Accepted by Patient').length,
  };

  const openReportModalFor = (req: LabRequest | null) => {
    setReportTargetReq(req);
    setReportModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <LabSampleSchedulerModal request={schedulingReq} onClose={() => setSchedulingReq(null)} />
      <CreateAndSendReportModal
        isOpen={reportModalOpen}
        request={reportTargetReq}
        onClose={() => {
          setReportModalOpen(false);
          setReportTargetReq(null);
        }}
      />

      {/* Header */}
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Bookings from People &amp; Lab Schedule</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            See every patient or physician test booking sent to <strong>{currentUser.name}</strong> (@{currentUser.username}),
            confirm collection slots, and dispatch reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openReportModalFor(null)}
          className="px-4 py-2.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5 self-start shadow-xs"
        >
          <FilePlus className="w-4 h-4" />
          <span>Create &amp; Send a New Report</span>
        </button>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-[#6D5D6E]">Total Bookings</div>
          <div className="text-2xl font-bold font-mono text-[#393646] mt-1">{counts.total}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-amber-700">Needs Timing</div>
          <div className="text-2xl font-bold font-mono text-amber-700 mt-1">{counts.pending}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-[#4F4557]">Confirmed Slots</div>
          <div className="text-2xl font-bold font-mono text-[#393646] mt-1">{counts.confirmed}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-emerald-700">Dispatched</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">{counts.dispatched}</div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5 bg-[#4F4557]/10 p-1 rounded-xl border border-[#6D5D6E]/20 self-start w-fit">
        {(['All', 'Pending Scheduling', 'Timing Offered', 'Timing Confirmed', 'Completed'] as BookingFilter[]).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === tab
                  ? 'bg-[#393646] text-[#F4EEE0] shadow-xs'
                  : 'text-[#6D5D6E] hover:text-[#393646]'
              }`}
            >
              {tab}
            </button>
          )
        )}
      </div>

      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-3">
          <FlaskConical className="w-8 h-8 text-[#6D5D6E]/40 mx-auto" />
          <h3 className="text-sm font-bold text-[#393646]">
            {filter === 'All' ? 'No Bookings from People Yet' : `No Bookings in "${filter}"`}
          </h3>
          <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
            Test schedules booked by patients or doctors for @{currentUser.username} will appear here with their
            preferred date, collection mode, and test items.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-base text-[#393646]">
                      {req.patientName} (@{req.patientUsername})
                    </h3>
                    {req.collectionMode && (
                      <span className="px-2 py-0.5 rounded bg-[#F4EEE0] text-[#4F4557] font-mono text-[10px] font-semibold">
                        {req.collectionMode}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#6D5D6E] mt-1 flex flex-wrap gap-3">
                    <span>Booked: {req.requestDate}</span>
                    {req.preferredSchedule && (
                      <span className="text-[#393646] font-semibold">
                        Preferred Schedule: {req.preferredSchedule}
                      </span>
                    )}
                    {req.doctorUsername && (
                      <span>
                        Referred by: {req.doctorName ? `${req.doctorName} (@${req.doctorUsername})` : `@${req.doctorUsername}`}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase self-start ${
                    req.status === 'Accepted by Patient' || req.status === 'Dispatched'
                      ? 'bg-emerald-100 text-emerald-800'
                      : req.status === 'Timing Confirmed'
                      ? 'bg-[#393646] text-[#F4EEE0]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {req.status}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {req.tests.map((test, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded bg-[#F4EEE0]/70 border border-[#6D5D6E]/20 text-xs font-medium text-[#393646]"
                  >
                    {test}
                  </span>
                ))}
              </div>

              {req.technicianNotes && (
                <div className="text-xs text-[#6D5D6E] bg-[#F4EEE0]/30 p-2.5 rounded-lg border border-[#6D5D6E]/15">
                  <strong className="text-[#393646]">Booking Notes:</strong> {req.technicianNotes}
                </div>
              )}

              {req.offeredTimeSlot && (
                <div className="text-xs text-[#393646] bg-[#F4EEE0]/40 p-2.5 rounded-lg border border-[#6D5D6E]/15 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#4F4557]" />
                  <span>
                    Confirmed / Offered Slot: <strong className="font-mono">{req.offeredTimeSlot}</strong>
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#6D5D6E]/15">
                {req.status === 'Pending Scheduling' && (
                  <button
                    type="button"
                    onClick={() => setSchedulingReq(req)}
                    className="px-4 py-2 rounded-lg bg-[#4F4557] hover:bg-[#393646] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Schedule Sample Timing</span>
                  </button>
                )}

                {(req.status === 'Timing Confirmed' ||
                  req.status === 'Pending Scheduling' ||
                  req.status === 'Timing Offered' ||
                  req.status === 'Sample Collected') && (
                  <button
                    type="button"
                    onClick={() => openReportModalFor(req)}
                    className="px-4 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5"
                  >
                    <FilePlus className="w-3.5 h-3.5" />
                    <span>Create &amp; Send Report</span>
                  </button>
                )}

                {(req.status === 'Dispatched' || req.status === 'Accepted by Patient') && (
                  <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Report Transmitted</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
