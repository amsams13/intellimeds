import React from 'react';
import { useApp } from '../../context/AppContext';
import { Bell, Calendar, FileCheck, FilePlus, Users, ArrowRight } from 'lucide-react';

export const DoctorNotifications: React.FC = () => {
  const {
    currentUser,
    notifications,
    appointments,
    markNotificationRead,
    selectPatientForDoctor,
    setActiveDoctorTab,
  } = useApp();

  if (!currentUser) return null;

  const docNotifs = notifications.filter(
    (n) =>
      n.role === 'doctor' &&
      n.recipientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const pendingAppts = appointments.filter(
    (a) =>
      a.doctorUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      a.status === 'Requested'
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Doctor Notifications &amp; Clinical Queue</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            {currentUser.name} (@{currentUser.username}) · Incoming patient bookings, lab results, and clinical actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveDoctorTab('bookings')}
            className="px-3.5 py-2 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 hover:bg-white text-[#393646] text-xs font-semibold flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Bookings from People</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveDoctorTab('appointments_patients')}
            className="px-3.5 py-2 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 hover:bg-white text-[#393646] text-xs font-semibold flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Search Patient</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveDoctorTab('create_rx')}
            className="px-3.5 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5"
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>New Prescription</span>
          </button>
        </div>
      </div>

      {/* Pending Consultation Summary Banner */}
      {pendingAppts.length > 0 && (
        <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Pending Bookings from People ({pendingAppts.length})</span>
            </div>
            <p className="text-sm font-bold text-white mt-1">
              {pendingAppts[0].patientName} (@{pendingAppts[0].patientUsername}) booked {pendingAppts[0].date} at{' '}
              {pendingAppts[0].timeSlot}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              selectPatientForDoctor(pendingAppts[0].patientUsername);
              setActiveDoctorTab('bookings');
            }}
            className="px-4 py-2 rounded-lg bg-[#F4EEE0] hover:bg-white text-[#393646] text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <span>Open Bookings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Notification Stream */}
      <div className="space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#6D5D6E]">
          Clinical Alerts &amp; Updates ({docNotifs.length})
        </h3>

        {docNotifs.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#6D5D6E]/40 mx-auto" />
            <p className="text-sm font-semibold text-[#393646]">No Physician Notifications Yet</p>
            <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
              Appointment requests booked with @{currentUser.username} and accepted patient laboratory reports will
              appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {docNotifs.map((notif) => (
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
                      {notif.type === 'appointment' ? (
                        <Calendar className="w-4 h-4" />
                      ) : (
                        <FileCheck className="w-4 h-4" />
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

                  {notif.actionType === 'view_appointments' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDoctorTab('bookings');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold shrink-0"
                    >
                      View Bookings
                    </button>
                  )}
                  {notif.actionType === 'review_report' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDoctorTab('appointments_patients');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold shrink-0"
                    >
                      Find Patient Record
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
