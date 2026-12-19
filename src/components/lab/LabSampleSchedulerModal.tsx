import React, { useState } from 'react';
import { LabRequest } from '../../types';
import { useApp } from '../../context/AppContext';
import { Calendar, Clock, X, Check } from 'lucide-react';

interface LabSampleSchedulerModalProps {
  request: LabRequest | null;
  onClose: () => void;
}

export const LabSampleSchedulerModal: React.FC<LabSampleSchedulerModalProps> = ({
  request,
  onClose,
}) => {
  const { scheduleLabTiming } = useApp();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState('08:00 AM - 09:00 AM (Fasting Window)');
  const [customSlot, setCustomSlot] = useState('');

  if (!request) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSlot = customSlot.trim() || `${selectedDate} · ${selectedTime}`;
    scheduleLabTiming(request.id, finalSlot);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-[#6D5D6E]/40 overflow-hidden animate-in zoom-in-95">
        <div className="bg-[#393646] text-[#F4EEE0] p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#4F4557] flex items-center justify-center">
              <Calendar className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Offer Sample Collection Slot</h3>
              <p className="text-[11px] text-[#F4EEE0]/70 font-mono">
                Patient: {request.patientName} (@{request.patientUsername})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#F4EEE0]/70 hover:text-white hover:bg-[#4F4557]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-6 space-y-4 text-xs">
          <div className="bg-[#F4EEE0]/50 p-3.5 rounded-xl border border-[#6D5D6E]/20 space-y-1">
            <span className="font-semibold text-[#393646]">Requested Tests:</span>
            <div className="text-[#4F4557]">{request.tests.join(', ')}</div>
            {request.preferredSchedule && (
              <div className="text-[11px] font-mono text-[#6D5D6E] pt-1">
                Patient / Doctor Preferred: <strong>{request.preferredSchedule}</strong>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-[#393646] mb-1">Collection Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white font-mono text-[#393646]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#393646] mb-1">Collection Time Window</label>
              <div className="relative">
                <Clock className="w-4 h-4 text-[#6D5D6E] absolute left-3 top-2.5" />
                <select
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white text-[#393646]"
                >
                  <option value="07:00 AM - 08:00 AM (Early Fasting)">07:00 AM - 08:00 AM (Early Fasting)</option>
                  <option value="08:00 AM - 09:00 AM (Fasting Window)">08:00 AM - 09:00 AM (Fasting Window)</option>
                  <option value="10:00 AM - 11:30 AM (Standard Morning)">10:00 AM - 11:30 AM (Standard Morning)</option>
                  <option value="02:00 PM - 04:00 PM (Afternoon)">02:00 PM - 04:00 PM (Afternoon)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#393646] mb-1">Custom Slot Note (Optional)</label>
              <input
                type="text"
                placeholder="Overrides date & window above if entered..."
                value={customSlot}
                onChange={(e) => setCustomSlot(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white text-[#393646]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#6D5D6E]/20 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#6D5D6E]/40 text-[#6D5D6E] hover:bg-stone-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] font-semibold flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Send Timing to @{request.patientUsername}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
