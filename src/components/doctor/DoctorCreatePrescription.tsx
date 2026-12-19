import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UsernameSearchInput } from '../common/UsernameSearchInput';
import {
  FilePlus,
  Plus,
  Trash2,
  FlaskConical,
  Send,
  Search,
  X,
  Check,
} from 'lucide-react';

interface MedInputRow {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

const DIAGNOSTIC_TEST_CATALOG = [
  'Complete Blood Count (CBC)',
  'HbA1c (Glycated Hemoglobin)',
  'Fasting Blood Glucose (FBG)',
  'Postprandial Blood Glucose (PPBS)',
  'Lipid Profile',
  'Thyroid Profile (T3, T4, TSH)',
  'Liver Function Test (LFT)',
  'Kidney Function Test (KFT)',
  'Serum Creatinine & Electrolytes',
  'Vitamin D (25-OH)',
  'Vitamin B12',
  'Serum Ferritin',
  'Urine Routine Examination',
  'CRP (C-Reactive Protein)',
];

export const DoctorCreatePrescription: React.FC = () => {
  const {
    currentUser,
    accounts,
    selectedPatientUsername,
    selectedPatientAccount,
    selectPatientForDoctor,
    createPrescription,
    setActiveDoctorTab,
  } = useApp();

  const [patientUsername, setPatientUsername] = useState(selectedPatientUsername || '');
  const [meds, setMeds] = useState<MedInputRow[]>([
    { name: '', dosage: '', frequency: 'Once daily', duration: '', instructions: '' },
  ]);
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [requestLab, setRequestLab] = useState(false);
  const [labUsername, setLabUsername] = useState('');
  const [preferredSchedule, setPreferredSchedule] = useState('Morning 08:00 AM');
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [testSearchQuery, setTestSearchQuery] = useState('');

  if (!currentUser) return null;

  const targetUsername = patientUsername.trim().toLowerCase();
  const matchedPatient =
    accounts.find((a) => a.role === 'patient' && a.username.toLowerCase() === targetUsername) ||
    selectedPatientAccount;

  const filteredTests = DIAGNOSTIC_TEST_CATALOG.filter((test) =>
    test.toLowerCase().includes(testSearchQuery.toLowerCase())
  );

  const handleAddMedRow = () => {
    setMeds((prev) => [
      ...prev,
      { name: '', dosage: '', frequency: 'Once daily', duration: '', instructions: '' },
    ]);
  };

  const handleRemoveMedRow = (idx: number) => {
    if (meds.length === 1) return;
    setMeds((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMedChange = (idx: number, field: keyof MedInputRow, value: string) => {
    setMeds((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const toggleTest = (test: string) => {
    setSelectedTests((prev) =>
      prev.includes(test) ? prev.filter((t) => t !== test) : [...prev, test]
    );
  };

  const handleAddCustomTest = () => {
    const clean = testSearchQuery.trim();
    if (!clean) return;
    if (!selectedTests.includes(clean)) {
      setSelectedTests((prev) => [...prev, clean]);
    }
    setTestSearchQuery('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validMeds = meds.filter((m) => m.name.trim() !== '');
    if (!targetUsername || validMeds.length === 0) return;

    selectPatientForDoctor(targetUsername);
    createPrescription(
      targetUsername,
      validMeds,
      clinicalNotes,
      requestLab,
      labUsername.trim(),
      selectedTests,
      preferredSchedule.trim()
    );
    setActiveDoctorTab('patient_record');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="border-b border-[#6D5D6E]/30 pb-4">
        <h2 className="text-xl font-bold text-[#393646]">Physician Prescription &amp; Diagnostic Order Terminal</h2>
        <p className="text-xs text-[#6D5D6E] mt-1">
          Search a patient by username to issue medications and optionally send a scheduled diagnostic requisition to a
          laboratory username.
        </p>
      </div>

      {/* Prescribed For Banner */}
      <div
        className="bg-[#F4EEE0] rounded-xl p-5 space-y-3 shadow-xs"
        style={{ border: '1.5px solid #6D5D6E' }}
      >
        <span className="inline-block px-2.5 py-0.5 rounded bg-[#393646] text-[#F4EEE0] font-mono text-[10px] font-bold uppercase tracking-wider">
          Prescription Issued To
        </span>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start text-xs">
          <div>
            <UsernameSearchInput
              targetRole="patient"
              label="Search Patient Username *"
              placeholder="Search patient username..."
              required
              value={patientUsername}
              onChange={setPatientUsername}
            />
          </div>

          <div className="text-[#393646] pt-1">
            <span className="text-[#6D5D6E] block text-[11px]">Patient Profile</span>
            <strong className="text-sm">
              {matchedPatient ? matchedPatient.name : targetUsername ? `@${targetUsername}` : 'Search patient username'}
            </strong>
            {matchedPatient && (
              <div className="text-[11px] font-mono text-[#6D5D6E]">
                {matchedPatient.gender || '—'} · Blood: {matchedPatient.bloodGroup || '—'}
              </div>
            )}
          </div>

          <div className="text-[#393646] pt-1">
            <span className="text-[#6D5D6E] block text-[11px]">Prescribing Physician</span>
            <strong className="text-sm">{currentUser.name}</strong>
            <div className="text-[11px] font-mono text-[#6D5D6E]">
              @{currentUser.username} {currentUser.specialty ? `· ${currentUser.specialty}` : ''}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Medications Card */}
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#6D5D6E]/15 pb-3">
            <h3 className="font-bold text-sm text-[#393646] flex items-center gap-2">
              <FilePlus className="w-4 h-4 text-[#4F4557]" />
              <span>Prescribed Pharmaceutical Items</span>
            </h3>
            <button
              type="button"
              onClick={handleAddMedRow}
              className="px-3 py-1.5 rounded-lg bg-[#4F4557] hover:bg-[#393646] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Medication</span>
            </button>
          </div>

          <div className="space-y-3">
            {meds.map((med, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#F4EEE0]/30 border border-[#6D5D6E]/20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs relative"
              >
                <div>
                  <label className="block text-[#6D5D6E] font-medium mb-1">Drug Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Amoxicillin"
                    value={med.name}
                    onChange={(e) => handleMedChange(idx, 'name', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white text-[#393646]"
                  />
                </div>
                <div>
                  <label className="block text-[#6D5D6E] font-medium mb-1">Dosage</label>
                  <input
                    type="text"
                    placeholder="e.g., 500 mg"
                    value={med.dosage}
                    onChange={(e) => handleMedChange(idx, 'dosage', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white font-mono text-[#393646]"
                  />
                </div>
                <div>
                  <label className="block text-[#6D5D6E] font-medium mb-1">Frequency</label>
                  <select
                    value={med.frequency}
                    onChange={(e) => handleMedChange(idx, 'frequency', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white text-[#393646]"
                  >
                    <option value="Once daily">Once daily</option>
                    <option value="Twice daily">Twice daily</option>
                    <option value="Thrice daily">Thrice daily</option>
                    <option value="Every 8 hours">Every 8 hours</option>
                    <option value="At bedtime">At bedtime</option>
                    <option value="As needed">As needed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#6D5D6E] font-medium mb-1">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g., 7 days"
                    value={med.duration}
                    onChange={(e) => handleMedChange(idx, 'duration', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white text-[#393646]"
                  />
                </div>
                <div className="flex items-end gap-1.5">
                  <div className="flex-1">
                    <label className="block text-[#6D5D6E] font-medium mb-1">Instructions</label>
                    <input
                      type="text"
                      placeholder="e.g., After meals"
                      value={med.instructions}
                      onChange={(e) => handleMedChange(idx, 'instructions', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white text-[#393646]"
                    />
                  </div>
                  {meds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMedRow(idx)}
                      className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs">
            <label className="block text-[#6D5D6E] font-medium mb-1">Clinical Notes / Advice</label>
            <textarea
              rows={2}
              placeholder="Dietary guidance, follow-up instructions, or clinical observations..."
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/20 text-[#393646]"
            />
          </div>
        </div>

        {/* Optional Lab Requisition & Test Schedule */}
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#4F4557]" />
              <h3 className="font-bold text-sm text-[#393646]">Laboratory Diagnostic Test Schedule</h3>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#393646] cursor-pointer">
              <input
                type="checkbox"
                checked={requestLab}
                onChange={(e) => setRequestLab(e.target.checked)}
                className="w-4 h-4 accent-[#393646]"
              />
              <span>Include Lab Test Schedule</span>
            </label>
          </div>

          {requestLab && (
            <div className="space-y-4 pt-2 border-t border-[#6D5D6E]/15 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <UsernameSearchInput
                  targetRole="laboratory"
                  label="Search Laboratory Username *"
                  placeholder="Search laboratory username..."
                  required={requestLab}
                  value={labUsername}
                  onChange={setLabUsername}
                />
                <div>
                  <label className="block font-semibold text-[#393646] mb-1">Preferred Sample Schedule</label>
                  <input
                    type="text"
                    placeholder="e.g., Fasting 08:00 AM"
                    value={preferredSchedule}
                    onChange={(e) => setPreferredSchedule(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#6D5D6E] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search diagnostic tests (e.g., Vitamin D, Liver Function, HbA1c)..."
                  value={testSearchQuery}
                  onChange={(e) => setTestSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-9 py-2 rounded-lg border-[1.5px] border-[#6D5D6E] bg-[#F4EEE0] text-[#393646]"
                />
                {testSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setTestSearchQuery('')}
                    className="absolute right-3 top-2.5 text-[#6D5D6E]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {testSearchQuery.trim() && filteredTests.length === 0 && (
                <button
                  type="button"
                  onClick={handleAddCustomTest}
                  className="px-3 py-1.5 rounded-lg bg-[#4F4557] text-[#F4EEE0] font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Test: &ldquo;{testSearchQuery.trim()}&rdquo;</span>
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredTests.map((test) => {
                  const active = selectedTests.includes(test);
                  return (
                    <button
                      key={test}
                      type="button"
                      onClick={() => toggleTest(test)}
                      className={`p-2 rounded-lg border text-left text-[11px] font-medium flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-[#393646] text-[#F4EEE0] border-[#393646]'
                          : 'bg-[#F4EEE0]/40 text-[#393646] border-[#6D5D6E]/25 hover:bg-[#F4EEE0]'
                      }`}
                    >
                      <span className="truncate">{test}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!targetUsername || meds.every((m) => !m.name.trim())}
            className="px-6 py-3 rounded-xl bg-[#393646] hover:bg-[#4F4557] disabled:opacity-50 text-[#F4EEE0] text-xs font-bold flex items-center gap-2 shadow-sm"
          >
            <Send className="w-4 h-4" />
            <span>Sign &amp; Issue Prescription</span>
          </button>
        </div>
      </form>
    </div>
  );
};
