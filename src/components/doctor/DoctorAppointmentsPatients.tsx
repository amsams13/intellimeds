import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UsernameSearchInput } from '../common/UsernameSearchInput';
import {
  UserCheck,
  FileText,
  FilePlus,
  FlaskConical,
  Send,
  Calendar,
} from 'lucide-react';

const LAB_TEST_SUGGESTIONS = [
  'Complete Blood Count (CBC)',
  'HbA1c (Glycated Hemoglobin)',
  'Fasting Blood Glucose',
  'Lipid Profile',
  'Thyroid Profile (T3, T4, TSH)',
  'Liver Function Test (LFT)',
  'Kidney Function Test (KFT)',
  'Vitamin D (25-OH)',
];

export const DoctorAppointmentsPatients: React.FC = () => {
  const {
    currentUser,
    selectPatientForDoctor,
    sendLabTestSchedule,
    setActiveDoctorTab,
  } = useApp();

  const [lookupUsername, setLookupUsername] = useState('');
  const [labPatientUsername, setLabPatientUsername] = useState('');
  const [labUsername, setLabUsername] = useState('');
  const [selectedLabTests, setSelectedLabTests] = useState<string[]>([]);
  const [preferredSchedule, setPreferredSchedule] = useState('Morning 08:00 AM');
  const [collectionMode, setCollectionMode] = useState<'Home Collection' | 'Lab Walk-In'>('Lab Walk-In');
  const [labNotes, setLabNotes] = useState('');

  if (!currentUser) return null;

  const openRecord = (username: string, targetTab: 'patient_record' | 'create_rx') => {
    if (!username.trim()) return;
    selectPatientForDoctor(username.trim());
    setActiveDoctorTab(targetTab);
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupUsername.trim()) return;
    openRecord(lookupUsername, 'patient_record');
  };

  const toggleLabTest = (test: string) => {
    setSelectedLabTests((prev) =>
      prev.includes(test) ? prev.filter((t) => t !== test) : [...prev, test]
    );
  };

  const handleSendLabSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labPatientUsername.trim() || !labUsername.trim() || selectedLabTests.length === 0) return;
    sendLabTestSchedule({
      patientUsername: labPatientUsername.trim(),
      labUsername: labUsername.trim(),
      tests: selectedLabTests,
      preferredSchedule: preferredSchedule.trim() || 'Flexible',
      collectionMode,
      notes: labNotes.trim() || undefined,
      doctorUsername: currentUser.username,
      doctorName: currentUser.name,
    });
    setSelectedLabTests([]);
    setLabNotes('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Search Patient &amp; Send Lab Schedule</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            Search for a patient username to open their record or prescribe, or send a diagnostic test schedule to a
            laboratory by username.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveDoctorTab('bookings')}
          className="px-3.5 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1.5 self-start"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>View Bookings from People</span>
        </button>
      </div>

      {/* Patient Username Search — No patient chips shown upfront */}
      <div className="bg-white rounded-xl border border-[#6D5D6E]/30 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#6D5D6E]/15 pb-3">
          <UserCheck className="w-4 h-4 text-[#4F4557]" />
          <h3 className="text-sm font-bold text-[#393646]">Search &amp; Find Patient Username</h3>
        </div>

        <form onSubmit={handleLookupSubmit} className="flex flex-col sm:flex-row gap-3 items-start text-xs">
          <div className="flex-1 w-full">
            <UsernameSearchInput
              targetRole="patient"
              placeholder="Search patient username or name..."
              value={lookupUsername}
              onChange={(val) => {
                setLookupUsername(val);
                setLabPatientUsername(val);
              }}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={!lookupUsername.trim()}
              className="px-4 py-2.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] disabled:opacity-50 text-[#F4EEE0] font-semibold flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Open Record</span>
            </button>
            <button
              type="button"
              disabled={!lookupUsername.trim()}
              onClick={() => openRecord(lookupUsername, 'create_rx')}
              className="px-4 py-2.5 rounded-lg bg-[#4F4557] hover:bg-[#393646] disabled:opacity-50 text-[#F4EEE0] font-semibold flex items-center gap-1.5"
            >
              <FilePlus className="w-3.5 h-3.5" />
              <span>Prescribe</span>
            </button>
          </div>
        </form>
      </div>

      {/* Send Test Schedule for Lab */}
      <form
        onSubmit={handleSendLabSchedule}
        className="bg-white rounded-xl border border-[#6D5D6E]/30 p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[#6D5D6E]/15 pb-3">
          <FlaskConical className="w-4 h-4 text-[#4F4557]" />
          <h3 className="text-sm font-bold text-[#393646]">Send Test Schedule for Laboratory</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <UsernameSearchInput
            targetRole="patient"
            label="Search Patient Username *"
            placeholder="Search patient username..."
            required
            value={labPatientUsername}
            onChange={setLabPatientUsername}
          />
          <UsernameSearchInput
            targetRole="laboratory"
            label="Search Laboratory Username *"
            placeholder="Search laboratory username..."
            required
            value={labUsername}
            onChange={setLabUsername}
          />
          <div>
            <label className="block font-semibold text-[#393646] mb-1">Preferred Schedule</label>
            <input
              type="text"
              placeholder="e.g., Tomorrow 08:00 AM"
              value={preferredSchedule}
              onChange={(e) => setPreferredSchedule(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#393646] mb-1">Collection Mode</label>
            <select
              value={collectionMode}
              onChange={(e) => setCollectionMode(e.target.value as 'Home Collection' | 'Lab Walk-In')}
              className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
            >
              <option value="Lab Walk-In">Lab Walk-In</option>
              <option value="Home Collection">Home Collection</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {LAB_TEST_SUGGESTIONS.map((test) => {
            const active = selectedLabTests.includes(test);
            return (
              <button
                key={test}
                type="button"
                onClick={() => toggleLabTest(test)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[#393646] text-[#F4EEE0] border-[#393646]'
                    : 'bg-[#F4EEE0]/40 text-[#393646] border-[#6D5D6E]/25 hover:bg-[#F4EEE0]'
                }`}
              >
                {test}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between text-xs">
          <input
            type="text"
            placeholder="Optional clinical instructions for laboratory..."
            value={labNotes}
            onChange={(e) => setLabNotes(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
          />
          <button
            type="submit"
            disabled={!labPatientUsername.trim() || !labUsername.trim() || selectedLabTests.length === 0}
            className="px-4 py-2.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] disabled:opacity-50 text-[#F4EEE0] font-bold flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Test Schedule ({selectedLabTests.length})</span>
          </button>
        </div>
      </form>
    </div>
  );
};
