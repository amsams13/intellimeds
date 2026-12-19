import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UsernameSearchInput } from '../common/UsernameSearchInput';
import { Calendar, Clock, Stethoscope, Video, MapPin, Send, CheckCircle2 } from 'lucide-react';

export const PatientAppointments: React.FC = () => {
  const { currentUser, appointments, bookAppointment } = useApp();

  const [doctorUsername, setDoctorUsername] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState('10:30 AM');
  const [consultationType, setConsultationType] = useState<'In-Person' | 'Teleconsultation'>('In-Person');
  const [reason, setReason] = useState('');

  if (!currentUser) return null;

  const myAppointments = appointments.filter(
    (a) => a.patientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorUsername.trim() || !date || !timeSlot.trim() || !reason.trim()) return;
    bookAppointment({
      doctorUsername: doctorUsername.trim(),
      date,
      timeSlot: timeSlot.trim(),
      consultationType,
      reason: reason.trim(),
    });
    setReason('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="border-b border-[#6D5D6E]/30 pb-4">
        <h2 className="text-xl font-bold text-[#393646]">Book Appointment with Doctor</h2>
        <p className="text-xs text-[#6D5D6E] mt-1">
          Search for your doctor by username or name to book a consultation and track your appointment schedule.
        </p>
      </div>

      {/* Booking Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-[#6D5D6E]/30 p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[#6D5D6E]/15 pb-3">
          <Stethoscope className="w-4 h-4 text-[#4F4557]" />
          <h3 className="text-sm font-bold text-[#393646]">New Consultation Request</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <UsernameSearchInput
              targetRole="doctor"
              label="Search & Select Doctor Username *"
              placeholder="Search doctor username or name..."
              required
              value={doctorUsername}
              onChange={setDoctorUsername}
            />
          </div>

          <div>
            <label className="block font-semibold text-[#393646] mb-1">Consultation Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConsultationType('In-Person')}
                className={`py-2.5 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  consultationType === 'In-Person'
                    ? 'bg-[#393646] text-[#F4EEE0] border-[#393646]'
                    : 'bg-white text-[#393646] border-[#6D5D6E]/30 hover:bg-[#F4EEE0]/40'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>In-Person</span>
              </button>
              <button
                type="button"
                onClick={() => setConsultationType('Teleconsultation')}
                className={`py-2.5 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  consultationType === 'Teleconsultation'
                    ? 'bg-[#393646] text-[#F4EEE0] border-[#393646]'
                    : 'bg-white text-[#393646] border-[#6D5D6E]/30 hover:bg-[#F4EEE0]/40'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Teleconsultation</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#393646] mb-1">Preferred Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30 font-mono text-[#393646]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#393646] mb-1">Preferred Time Slot *</label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30 font-mono text-[#393646]"
            >
              <option value="09:00 AM">09:00 AM</option>
              <option value="10:30 AM">10:30 AM</option>
              <option value="12:00 PM">12:00 PM</option>
              <option value="02:30 PM">02:30 PM</option>
              <option value="04:30 PM">04:30 PM</option>
              <option value="06:00 PM">06:00 PM</option>
            </select>
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-[#393646] mb-1">Reason for Visit / Symptoms *</label>
          <textarea
            rows={2}
            required
            placeholder="Describe your symptoms, follow-up topic, or report review request..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30 text-[#393646]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!doctorUsername.trim() || !reason.trim()}
            className="px-5 py-2.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] disabled:opacity-50 text-[#F4EEE0] text-xs font-bold flex items-center gap-2 transition-colors shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Book Appointment</span>
          </button>
        </div>
      </form>

      {/* Appointments List */}
      <div className="space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#6D5D6E]">
          Your Appointments ({myAppointments.length})
        </h3>

        {myAppointments.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-8 text-center text-xs text-[#6D5D6E]">
            No appointments booked yet. Search for a doctor&apos;s username above to request a consultation.
          </div>
        ) : (
          <div className="space-y-3">
            {myAppointments.map((appt) => (
              <div
                key={appt.id}
                className="bg-white rounded-xl border border-[#6D5D6E]/25 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#393646]">
                      {appt.doctorName ? `${appt.doctorName} (@${appt.doctorUsername})` : `@${appt.doctorUsername}`}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F4EEE0] text-[#4F4557] font-mono text-[10px] font-semibold">
                      {appt.consultationType}
                    </span>
                  </div>
                  <p className="text-xs text-[#6D5D6E]">{appt.reason}</p>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-[#6D5D6E]">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {appt.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {appt.timeSlot}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase flex items-center gap-1 ${
                      appt.status === 'Confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : appt.status === 'Completed'
                        ? 'bg-[#393646] text-[#F4EEE0]'
                        : appt.status === 'Cancelled'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {appt.status === 'Confirmed' && <CheckCircle2 className="w-3 h-3" />}
                    {appt.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
