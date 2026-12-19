import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Calendar, Clock, CheckCircle2, XCircle, FileText, FilePlus, Users } from 'lucide-react';

type StatusFilter = 'All' | 'Requested' | 'Confirmed' | 'Completed' | 'Cancelled';

export const DoctorBookingsSchedule: React.FC = () => {
  const {
    currentUser,
    appointments,
    updateAppointmentStatus,
    selectPatientForDoctor,
    setActiveDoctorTab,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  if (!currentUser) return null;

  const myBookings = appointments.filter(
    (a) => a.doctorUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const filteredBookings =
    statusFilter === 'All' ? myBookings : myBookings.filter((a) => a.status === statusFilter);

  const counts = {
    total: myBookings.length,
    requested: myBookings.filter((a) => a.status === 'Requested').length,
    confirmed: myBookings.filter((a) => a.status === 'Confirmed').length,
    completed: myBookings.filter((a) => a.status === 'Completed').length,
  };

  const openPatientTab = (patientUsername: string, tab: 'patient_record' | 'create_rx') => {
    selectPatientForDoctor(patientUsername);
    setActiveDoctorTab(tab);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Bookings from People &amp; Schedule</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            View patients who booked appointments with <strong>{currentUser.name}</strong> (@{currentUser.username})
            and manage your consultation schedule.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveDoctorTab('appointments_patients')}
          className="px-3.5 py-2 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 hover:bg-white text-[#393646] text-xs font-semibold flex items-center gap-1.5 self-start"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Search Patient by Username</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-[#6D5D6E]">Total Bookings</div>
          <div className="text-2xl font-bold font-mono text-[#393646] mt-1">{counts.total}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-amber-700">Pending Confirmation</div>
          <div className="text-2xl font-bold font-mono text-amber-700 mt-1">{counts.requested}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-emerald-700">Confirmed Schedule</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">{counts.confirmed}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
          <div className="text-[10px] font-mono uppercase text-[#4F4557]">Completed</div>
          <div className="text-2xl font-bold font-mono text-[#393646] mt-1">{counts.completed}</div>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-1.5 bg-[#4F4557]/10 p-1 rounded-xl border border-[#6D5D6E]/20 self-start w-fit">
        {(['All', 'Requested', 'Confirmed', 'Completed', 'Cancelled'] as StatusFilter[]).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === status
                ? 'bg-[#393646] text-[#F4EEE0] shadow-xs'
                : 'text-[#6D5D6E] hover:text-[#393646]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-2">
          <Calendar className="w-8 h-8 text-[#6D5D6E]/40 mx-auto" />
          <p className="text-sm font-semibold text-[#393646]">
            {statusFilter === 'All' ? 'No Appointment Bookings Yet' : `No ${statusFilter} Bookings`}
          </p>
          <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
            When patients book appointments with @{currentUser.username}, their booked date, time slot, and reason
            will appear in your schedule here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((appt) => (
            <div
              key={appt.id}
              className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-base text-[#393646]">
                    {appt.patientName} (@{appt.patientUsername})
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F4EEE0] text-[#4F4557] font-mono text-[10px] font-semibold">
                    {appt.consultationType}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                      appt.status === 'Confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : appt.status === 'Completed'
                        ? 'bg-[#393646] text-[#F4EEE0]'
                        : appt.status === 'Cancelled'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {appt.status}
                  </span>
                </div>

                <p className="text-xs text-[#393646]">
                  <strong className="text-[#6D5D6E]">Reason:</strong> {appt.reason}
                </p>

                <div className="text-[11px] font-mono text-[#6D5D6E] flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1 text-[#393646] font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-[#4F4557]" /> {appt.date}
                  </span>
                  <span className="flex items-center gap-1 text-[#393646] font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#4F4557]" /> {appt.timeSlot}
                  </span>
                  <span>Booked: {appt.createdAt}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {appt.status === 'Requested' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateAppointmentStatus(appt.id, 'Confirmed')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateAppointmentStatus(appt.id, 'Cancelled')}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-800 text-xs font-semibold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </>
                )}
                {appt.status === 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => updateAppointmentStatus(appt.id, 'Completed')}
                    className="px-3 py-1.5 rounded-lg bg-[#4F4557] hover:bg-[#393646] text-[#F4EEE0] text-xs font-semibold"
                  >
                    Mark Completed
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openPatientTab(appt.patientUsername, 'patient_record')}
                  className="px-3 py-1.5 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 hover:bg-[#F4EEE0]/80 text-[#393646] text-xs font-semibold flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Open Record</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPatientTab(appt.patientUsername, 'create_rx')}
                  className="px-3 py-1.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1"
                >
                  <FilePlus className="w-3.5 h-3.5" />
                  <span>Prescribe</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
