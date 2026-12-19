import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LabRequest } from '../../types';
import { PatientReportModal } from './PatientReportModal';
import { UsernameSearchInput } from '../common/UsernameSearchInput';
import {
  FlaskConical,
  Send,
  Search,
  Plus,
  X,
  CheckCircle2,
  Clock,
  FileCheck,
  Calendar,
} from 'lucide-react';

const COMMON_DIAGNOSTIC_TESTS = [
  'Complete Blood Count (CBC)',
  'HbA1c (Glycated Hemoglobin)',
  'Fasting Blood Glucose',
  'Lipid Profile',
  'Thyroid Profile (T3, T4, TSH)',
  'Liver Function Test (LFT)',
  'Kidney Function Test (KFT)',
  'Serum Creatinine & Electrolytes',
  'Vitamin D (25-OH)',
  'Vitamin B12',
  'Urine Routine Examination',
  'CRP (C-Reactive Protein)',
];

export const PatientLabSchedule: React.FC = () => {
  const {
    currentUser,
    labRequests,
    sendLabTestSchedule,
    patientAcceptLabTiming,
    patientRequestReschedule,
  } = useApp();

  const [labUsername, setLabUsername] = useState('');
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [testSearch, setTestSearch] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [preferredTime, setPreferredTime] = useState('08:00 AM');
  const [collectionMode, setCollectionMode] = useState<'Home Collection' | 'Lab Walk-In'>('Home Collection');
  const [notes, setNotes] = useState('');
  const [reviewingReq, setReviewingReq] = useState<LabRequest | null>(null);

  if (!currentUser) return null;

  const myLabRequests = labRequests.filter(
    (r) => r.patientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const filteredTests = COMMON_DIAGNOSTIC_TESTS.filter((t) =>
    t.toLowerCase().includes(testSearch.toLowerCase())
  );

  const toggleTest = (test: string) => {
    setSelectedTests((prev) =>
      prev.includes(test) ? prev.filter((item) => item !== test) : [...prev, test]
    );
  };

  const handleAddCustomTest = () => {
    const clean = testSearch.trim();
    if (!clean) return;
    if (!selectedTests.includes(clean)) {
      setSelectedTests((prev) => [...prev, clean]);
    }
    setTestSearch('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labUsername.trim() || selectedTests.length === 0) return;
    sendLabTestSchedule({
      patientUsername: currentUser.username,
      labUsername: labUsername.trim(),
      tests: selectedTests,
      preferredSchedule: `${preferredDate} · ${preferredTime}`,
      collectionMode,
      notes: notes.trim() || undefined,
    });
    setSelectedTests([]);
    setNotes('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <PatientReportModal request={reviewingReq} onClose={() => setReviewingReq(null)} />

      <div className="border-b border-[#6D5D6E]/30 pb-4">
        <h2 className="text-xl font-bold text-[#393646]">Send Test Schedule &amp; Lab Requests</h2>
        <p className="text-xs text-[#6D5D6E] mt-1">
          Search for a laboratory by username to send your diagnostic test schedule, confirm sample collection
          timings, and review dispatched reports.
        </p>
      </div>

      {/* Send Test Schedule Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-[#6D5D6E]/30 p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[#6D5D6E]/15 pb-3">
          <FlaskConical className="w-4 h-4 text-[#4F4557]" />
          <h3 className="text-sm font-bold text-[#393646]">Send Test Schedule to Laboratory</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <UsernameSearchInput
              targetRole="laboratory"
              label="Search & Select Laboratory Username *"
              placeholder="Search laboratory username or name..."
              required
              value={labUsername}
              onChange={setLabUsername}
            />
          </div>

          <div>
            <label className="block font-semibold text-[#393646] mb-1">Collection Mode</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Home Collection', 'Lab Walk-In'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCollectionMode(mode)}
                  className={`py-2.5 px-3 rounded-lg border font-semibold transition-colors ${
                    collectionMode === mode
                      ? 'bg-[#393646] text-[#F4EEE0] border-[#393646]'
                      : 'bg-white text-[#393646] border-[#6D5D6E]/30 hover:bg-[#F4EEE0]/40'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#393646] mb-1">Preferred Collection Date</label>
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30 font-mono text-[#393646]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#393646] mb-1">Preferred Time Window</label>
            <select
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30 font-mono text-[#393646]"
            >
              <option value="07:00 AM - 08:30 AM (Fasting)">07:00 AM - 08:30 AM (Fasting)</option>
              <option value="09:00 AM - 11:00 AM">09:00 AM - 11:00 AM</option>
              <option value="11:30 AM - 01:30 PM">11:30 AM - 01:30 PM</option>
              <option value="03:00 PM - 05:00 PM">03:00 PM - 05:00 PM</option>
            </select>
          </div>
        </div>

        {/* Test Picker */}
        <div className="space-y-2 text-xs">
          <label className="block font-semibold text-[#393646]">Select Tests to Schedule *</label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#6D5D6E] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search tests (e.g., HbA1c, Thyroid, Vitamin D) or type custom test name..."
              value={testSearch}
              onChange={(e) => setTestSearch(e.target.value)}
              className="w-full pl-9 pr-9 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30 text-[#393646]"
            />
            {testSearch && (
              <button
                type="button"
                onClick={() => setTestSearch('')}
                className="absolute right-3 top-2.5 text-[#6D5D6E] hover:text-[#393646]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {testSearch.trim() && filteredTests.length === 0 && (
            <button
              type="button"
              onClick={handleAddCustomTest}
              className="px-3 py-1.5 rounded-lg bg-[#4F4557] text-[#F4EEE0] font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Test: &ldquo;{testSearch.trim()}&rdquo;</span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
            {filteredTests.map((test) => {
              const active = selectedTests.includes(test);
              return (
                <button
                  key={test}
                  type="button"
                  onClick={() => toggleTest(test)}
                  className={`p-2 rounded-lg border text-left text-[11px] font-medium transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#393646] text-[#F4EEE0] border-[#393646]'
                      : 'bg-[#F4EEE0]/30 text-[#393646] border-[#6D5D6E]/25 hover:bg-[#F4EEE0]/70'
                  }`}
                >
                  <span className="truncate">{test}</span>
                  {active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />}
                </button>
              );
            })}
          </div>

          {selectedTests.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {selectedTests.map((test) => (
                <span
                  key={test}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#4F4557] text-[#F4EEE0] text-[11px] font-medium"
                >
                  {test}
                  <button type="button" onClick={() => toggleTest(test)} className="hover:text-amber-300">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-[#393646] mb-1">Instructions / Notes (Optional)</label>
          <input
            type="text"
            placeholder="e.g., Fasting sample requested, address landmark..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30 text-[#393646]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!labUsername.trim() || selectedTests.length === 0}
            className="px-5 py-2.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] disabled:opacity-50 text-[#F4EEE0] text-xs font-bold flex items-center gap-2 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Test Schedule ({selectedTests.length} selected)</span>
          </button>
        </div>
      </form>

      {/* Active & Past Lab Requests */}
      <div className="space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#6D5D6E]">
          Your Lab Schedules &amp; Reports ({myLabRequests.length})
        </h3>

        {myLabRequests.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-8 text-center text-xs text-[#6D5D6E]">
            No diagnostic schedules or lab requests yet. Search for a lab username above to send a test schedule.
          </div>
        ) : (
          <div className="space-y-3">
            {myLabRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-xl border border-[#6D5D6E]/25 p-4 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#393646]">
                        {req.labName ? `${req.labName} (@${req.labUsername})` : `@${req.labUsername}`}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#F4EEE0] text-[#4F4557] font-mono text-[10px]">
                        {req.collectionMode || 'Lab Walk-In'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#6D5D6E] mt-1 flex flex-wrap gap-3">
                      <span>Requested: {req.requestDate}</span>
                      {req.preferredSchedule && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Preferred: {req.preferredSchedule}
                        </span>
                      )}
                      {req.doctorUsername && <span>Ordered by: @{req.doctorUsername}</span>}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase bg-[#4F4557]/10 text-[#393646] self-start">
                    {req.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {req.tests.map((test, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-[#F4EEE0]/70 border border-[#6D5D6E]/20 text-[11px] text-[#393646]"
                    >
                      {test}
                    </span>
                  ))}
                </div>

                {req.offeredTimeSlot && (
                  <div className="p-3 rounded-lg bg-[#F4EEE0]/60 border border-[#6D5D6E]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-[#393646]">
                      <Clock className="w-4 h-4 text-[#4F4557]" />
                      <span>
                        Lab Proposed Slot: <strong className="font-mono">{req.offeredTimeSlot}</strong>
                      </span>
                    </div>
                    {req.status === 'Timing Offered' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => patientAcceptLabTiming(req.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] font-semibold"
                        >
                          Accept Timing
                        </button>
                        <button
                          type="button"
                          onClick={() => patientRequestReschedule(req.id)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-[#6D5D6E]/30 hover:bg-[#F4EEE0] text-[#393646] font-semibold"
                        >
                          Request Reschedule
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {req.status === 'Dispatched' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setReviewingReq(req)}
                      className="px-4 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5"
                    >
                      <FileCheck className="w-3.5 h-3.5" />
                      <span>Review &amp; Accept Report</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
