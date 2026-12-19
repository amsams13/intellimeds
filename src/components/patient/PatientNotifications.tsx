import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LabRequest } from '../../types';
import { PatientReportModal } from './PatientReportModal';
import {
  Bell,
  Clock,
  FileCheck,
  CheckCircle2,
  Pill,
  Calendar,
  UploadCloud,
  FlaskConical,
  AlertCircle,
} from 'lucide-react';

export const PatientNotifications: React.FC = () => {
  const {
    currentUser,
    notifications,
    labRequests,
    markNotificationRead,
    patientAcceptLabTiming,
    patientRequestReschedule,
    setActivePatientTab,
  } = useApp();

  const [reviewingReportReq, setReviewingReportReq] = useState<LabRequest | null>(null);

  if (!currentUser) return null;

  const patientNotifs = notifications.filter(
    (n) =>
      n.role === 'patient' &&
      n.recipientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const pendingScheduleReq = labRequests.find(
    (r) =>
      r.patientUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      r.status === 'Timing Offered'
  );

  const pendingDispatchedReport = labRequests.find(
    (r) =>
      r.patientUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      r.status === 'Dispatched'
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <PatientReportModal
        request={reviewingReportReq}
        onClose={() => setReviewingReportReq(null)}
      />

      {/* Header */}
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Patient Notifications & Actions</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            Signed in as <strong>{currentUser.name}</strong> (@{currentUser.username}) · Appointments, prescriptions,
            lab schedules, and diagnostic report updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActivePatientTab('upload_doc')}
            className="px-3 py-1.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1.5"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload Rx / Report</span>
          </button>
          <button
            onClick={() => setActivePatientTab('appointments')}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#6D5D6E]/30 hover:bg-[#F4EEE0] text-[#393646] text-xs font-semibold flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Book Doctor</span>
          </button>
          <button
            onClick={() => setActivePatientTab('lab_schedule')}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#6D5D6E]/30 hover:bg-[#F4EEE0] text-[#393646] text-xs font-semibold flex items-center gap-1.5"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Send Lab Schedule</span>
          </button>
        </div>
      </div>

      {/* Pending Action Banners */}
      {pendingScheduleReq && (
        <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-5 border-2 border-amber-500/70 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider font-mono">
              <Clock className="w-4 h-4" />
              <span>Action Required: Confirm Sample Timing</span>
            </div>
            <h3 className="text-base font-bold text-white">
              {pendingScheduleReq.labName || `@${pendingScheduleReq.labUsername}`} offered{' '}
              <span className="font-mono text-amber-300">{pendingScheduleReq.offeredTimeSlot}</span>
            </h3>
            <p className="text-xs text-[#F4EEE0]/80">Tests: {pendingScheduleReq.tests.join(', ')}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => patientAcceptLabTiming(pendingScheduleReq.id)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              Accept Timing
            </button>
            <button
              onClick={() => patientRequestReschedule(pendingScheduleReq.id)}
              className="px-3 py-2 rounded-lg bg-[#4F4557] hover:bg-[#6D5D6E] text-[#F4EEE0] text-xs font-semibold"
            >
              Reschedule
            </button>
          </div>
        </div>
      )}

      {pendingDispatchedReport && (
        <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-5 border-2 border-emerald-500/70 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs uppercase tracking-wider font-mono">
              <FileCheck className="w-4 h-4" />
              <span>Diagnostic Report Dispatched</span>
            </div>
            <h3 className="text-base font-bold text-white">
              Report Ready from @{pendingDispatchedReport.labUsername}
            </h3>
            <p className="text-xs text-[#F4EEE0]/80">
              Review results for {pendingDispatchedReport.tests.join(', ')} and accept into your Health Records.
            </p>
          </div>
          <button
            onClick={() => setReviewingReportReq(pendingDispatchedReport)}
            className="px-4 py-2.5 rounded-lg bg-[#F4EEE0] hover:bg-white text-[#393646] text-xs font-bold shrink-0"
          >
            Review & Accept Report
          </button>
        </div>
      )}

      {/* Notification Stream */}
      <div className="space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#6D5D6E]">
          Recent Activity Feed ({patientNotifs.length})
        </h3>

        {patientNotifs.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#6D5D6E]/40 mx-auto" />
            <p className="text-sm font-semibold text-[#393646]">No Notifications Yet</p>
            <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
              Book an appointment with a doctor, send a test schedule to a lab, or upload a prescription or lab report
              to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {patientNotifs.map((notif) => (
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
                      {notif.type === 'prescription' ? (
                        <Pill className="w-4 h-4" />
                      ) : notif.type === 'appointment' ? (
                        <Calendar className="w-4 h-4" />
                      ) : notif.type === 'lab_report' ? (
                        <FileCheck className="w-4 h-4" />
                      ) : notif.type === 'lab_schedule' || notif.type === 'lab_request' ? (
                        <FlaskConical className="w-4 h-4" />
                      ) : (
                        <AlertCircle className="w-4 h-4" />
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

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {notif.actionType === 'view_prescription' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePatientTab('current_rx');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold"
                      >
                        View Prescription
                      </button>
                    )}
                    {notif.actionType === 'view_appointments' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePatientTab('appointments');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold"
                      >
                        Open Appointments
                      </button>
                    )}
                    {notif.actionType === 'view_schedule' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePatientTab('lab_schedule');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold"
                      >
                        Open Lab Schedule
                      </button>
                    )}
                    {notif.actionType === 'review_report' && notif.referenceId && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const req = labRequests.find((r) => r.id === notif.referenceId);
                          if (req) setReviewingReportReq(req);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Review Report</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
