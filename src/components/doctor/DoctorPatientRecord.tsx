import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ClinicalDocument } from '../../types';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { UsernameSearchInput } from '../common/UsernameSearchInput';
import {
  User,
  Activity,
  Pill,
  FileText,
  Sparkles,
  FilePlus,
  Eye,
} from 'lucide-react';

export const DoctorPatientRecord: React.FC = () => {
  const {
    selectedPatientUsername,
    selectedPatientAccount,
    selectPatientForDoctor,
    medications,
    prescriptions,
    documents,
    healthMetrics,
    setActiveDoctorTab,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'summary' | 'ai_summary' | 'prescriptions' | 'documents'>('summary');
  const [quickUsername, setQuickUsername] = useState('');
  const [viewingDoc, setViewingDoc] = useState<ClinicalDocument | null>(null);
  const [viewerInitialTab, setViewerInitialTab] = useState<'summary' | 'original'>('summary');

  if (!selectedPatientUsername) {
    return (
      <div className="bg-white rounded-xl border border-[#6D5D6E]/30 p-8 max-w-xl mx-auto text-center space-y-4">
        <User className="w-10 h-10 text-[#4F4557] mx-auto" />
        <h3 className="text-lg font-bold text-[#393646]">Search Patient by Username</h3>
        <p className="text-xs text-[#6D5D6E]">
          Search for a patient&apos;s username to review their health summary, prescriptions, and uploaded original
          documents.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (quickUsername.trim()) selectPatientForDoctor(quickUsername.trim());
          }}
          className="flex flex-col sm:flex-row gap-2 items-start text-left text-xs"
        >
          <div className="flex-1 w-full">
            <UsernameSearchInput
              targetRole="patient"
              placeholder="Search patient username or name..."
              value={quickUsername}
              onChange={setQuickUsername}
            />
          </div>
          <button
            type="submit"
            disabled={!quickUsername.trim()}
            className="px-4 py-2.5 rounded-lg bg-[#393646] hover:bg-[#4F4557] disabled:opacity-50 text-[#F4EEE0] font-bold shrink-0"
          >
            Load Record
          </button>
        </form>
      </div>
    );
  }

  const targetKey = selectedPatientUsername.toLowerCase();
  const patientMeds = medications.filter((m) => m.patientUsername.toLowerCase() === targetKey);
  const patientRxHistory = prescriptions.filter((r) => r.patientUsername.toLowerCase() === targetKey);
  const patientDocs = documents.filter((d) => d.patientUsername.toLowerCase() === targetKey);
  const patientMetrics = healthMetrics.filter((m) => m.patientUsername.toLowerCase() === targetKey);

  const latestBp = [...patientMetrics].reverse().find((m) => m.bpSystolic && m.bpDiastolic);
  const latestHba1c = [...patientMetrics].reverse().find((m) => m.hba1c !== undefined);
  const latestHb = [...patientMetrics].reverse().find((m) => m.hemoglobin !== undefined);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <DocumentViewerModal
        document={viewingDoc}
        onClose={() => setViewingDoc(null)}
        initialTab={viewerInitialTab}
      />

      {/* Patient Banner */}
      <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#4F4557] border-2 border-[#6D5D6E] flex items-center justify-center text-xl font-bold text-white">
            {(selectedPatientAccount?.name || selectedPatientUsername).charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-white">
                {selectedPatientAccount?.name || `@${selectedPatientUsername}`}
              </h2>
              <span className="text-[11px] font-mono bg-[#4F4557] px-2 py-0.5 rounded">
                @{selectedPatientUsername}
              </span>
            </div>
            <p className="text-xs text-[#F4EEE0]/75 font-mono mt-1">
              {selectedPatientAccount?.dob || 'DOB not set'} · {selectedPatientAccount?.gender || 'Gender not set'} ·
              Blood: {selectedPatientAccount?.bloodGroup || '—'} ·{' '}
              {selectedPatientAccount?.phone || 'Phone not set'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveDoctorTab('appointments_patients')}
            className="px-3 py-2 rounded-lg bg-[#4F4557] hover:bg-[#6D5D6E] text-[#F4EEE0] text-xs font-semibold"
          >
            Search Another Patient
          </button>
          <button
            type="button"
            onClick={() => setActiveDoctorTab('create_rx')}
            className="px-4 py-2 rounded-lg bg-[#F4EEE0] hover:bg-white text-[#393646] text-xs font-bold flex items-center gap-1.5"
          >
            <FilePlus className="w-4 h-4" />
            <span>Prescribe &amp; Order Lab</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#4F4557]/10 p-1 rounded-xl border border-[#6D5D6E]/20">
        {[
          { id: 'summary', label: 'Clinical Overview', icon: Activity },
          { id: 'ai_summary', label: 'AI-Assisted Summary', icon: Sparkles },
          { id: 'prescriptions', label: `Prescriptions (${patientRxHistory.length})`, icon: Pill },
          { id: 'documents', label: `Documents & Reports (${patientDocs.length})`, icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as typeof activeSubTab)}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                active
                  ? 'bg-[#393646] text-[#F4EEE0] shadow-xs'
                  : 'text-[#6D5D6E] hover:text-[#393646] hover:bg-white/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: Overview */}
      {activeSubTab === 'summary' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
              <div className="text-[11px] font-mono text-[#6D5D6E] uppercase">Latest Blood Pressure</div>
              <div className="text-xl font-bold font-mono text-[#393646] mt-1">
                {latestBp ? `${latestBp.bpSystolic}/${latestBp.bpDiastolic} mmHg` : 'Not recorded'}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
              <div className="text-[11px] font-mono text-[#6D5D6E] uppercase">Latest HbA1c</div>
              <div className="text-xl font-bold font-mono text-[#393646] mt-1">
                {latestHba1c ? `${latestHba1c.hba1c}%` : 'Not recorded'}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
              <div className="text-[11px] font-mono text-[#6D5D6E] uppercase">Latest Hemoglobin</div>
              <div className="text-xl font-bold font-mono text-[#393646] mt-1">
                {latestHb ? `${latestHb.hemoglobin} g/dL` : 'Not recorded'}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#393646]">Active Medications ({patientMeds.length})</h3>
            {patientMeds.length === 0 ? (
              <p className="text-xs text-[#6D5D6E]">No medications recorded for @{selectedPatientUsername} yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {patientMeds.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-lg bg-[#F4EEE0]/40 border border-[#6D5D6E]/20 text-xs flex justify-between"
                  >
                    <div>
                      <strong className="text-[#393646]">{m.name}</strong>
                      <div className="text-[#6D5D6E]">
                        {m.dosage} · {m.frequency}
                      </div>
                    </div>
                    <span className="font-mono text-[#4F4557]">{m.duration}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: AI-Assisted Summary */}
      {activeSubTab === 'ai_summary' && (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/30 p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[#6D5D6E]/20 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#4F4557]" />
              <h3 className="font-bold text-sm text-[#393646]">Clinical Record Synthesis</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
              Doctor review required
            </span>
          </div>

          {patientMeds.length === 0 && patientMetrics.length === 0 && patientDocs.length === 0 ? (
            <p className="text-[#6D5D6E]">
              No clinical records, prescriptions, or lab reports are stored for @{selectedPatientUsername} yet.
            </p>
          ) : (
            <div className="space-y-3 text-[#393646] leading-relaxed">
              <p>
                <strong>Patient:</strong> {selectedPatientAccount?.name || `@${selectedPatientUsername}`} has{' '}
                <strong>{patientMeds.length}</strong> recorded medication(s),{' '}
                <strong>{patientMetrics.length}</strong> lab metric snapshot(s), and{' '}
                <strong>{patientDocs.length}</strong> clinical document(s).
              </p>
              {patientMetrics.length > 0 && (
                <div>
                  <strong>Recent Lab Panels:</strong>
                  <ul className="list-disc pl-5 mt-1 space-y-1 text-[#6D5D6E]">
                    {[...patientMetrics]
                      .reverse()
                      .slice(0, 5)
                      .map((m) => (
                        <li key={m.id}>
                          <span className="font-semibold text-[#393646]">{m.sourceTitle || 'Lab Report'}</span> ({m.date})
                          {m.recordedItems && m.recordedItems.length > 0
                            ? `: ${m.recordedItems
                                .slice(0, 4)
                                .map((i) => `${i.name} = ${i.value}`)
                                .join('; ')}`
                            : ''}
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab: Prescriptions */}
      {activeSubTab === 'prescriptions' && (
        <div className="space-y-3">
          {patientRxHistory.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-8 text-center text-xs text-[#6D5D6E]">
              No prescription records found for @{selectedPatientUsername}.
            </div>
          ) : (
            patientRxHistory.map((rx) => (
              <div key={rx.id} className="bg-white rounded-xl border border-[#6D5D6E]/25 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <strong className="text-sm text-[#393646]">{rx.title}</strong>
                    <div className="text-[#6D5D6E]">
                      {rx.doctorName} · {rx.date} · {rx.source}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#F4EEE0] text-[#393646] font-bold">
                    {rx.status}
                  </span>
                </div>
                {rx.notes && <p className="text-[#6D5D6E]">{rx.notes}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {rx.medications.map((m) => (
                    <div key={m.id} className="p-2 rounded bg-[#F4EEE0]/40 border border-[#6D5D6E]/15">
                      <strong className="text-[#393646]">{m.name}</strong> ({m.dosage}) · {m.frequency}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Documents & Reports */}
      {activeSubTab === 'documents' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {patientDocs.length === 0 ? (
            <div className="col-span-full bg-white rounded-xl border border-[#6D5D6E]/25 p-8 text-center text-xs text-[#6D5D6E]">
              No documents or reports uploaded for @{selectedPatientUsername}.
            </div>
          ) : (
            patientDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-xl border border-[#6D5D6E]/25 p-4 flex flex-col justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-sm text-[#393646]">{doc.title}</div>
                  <div className="font-mono text-[11px] text-[#6D5D6E] mt-0.5">
                    {doc.date} · {doc.type} · {doc.doctorOrLab}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewerInitialTab('summary');
                      setViewingDoc(doc);
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#393646] text-[#F4EEE0] font-semibold flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>View Extracted</span>
                  </button>
                  {doc.hasOriginalFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setViewerInitialTab('original');
                        setViewingDoc(doc);
                      }}
                      className="py-2 px-3 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 text-[#393646] font-semibold flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Original</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
