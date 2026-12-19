import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ClinicalDocument } from '../../types';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { History, FileText, ChevronDown, ChevronUp, Eye, UploadCloud } from 'lucide-react';

export const PatientPrescriptionHistory: React.FC = () => {
  const { currentUser, prescriptions, documents, setActivePatientTab } = useApp();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [viewingDoc, setViewingDoc] = useState<ClinicalDocument | null>(null);
  const [viewerInitialTab, setViewerInitialTab] = useState<'summary' | 'original'>('summary');

  if (!currentUser) return null;

  const myPrescriptions = prescriptions.filter(
    (rx) => rx.patientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const openDocument = (docId: string | undefined, initialTab: 'summary' | 'original') => {
    if (!docId) return;
    const doc = documents.find((d) => d.id === docId) || null;
    if (doc) {
      setViewerInitialTab(initialTab);
      setViewingDoc(doc);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <DocumentViewerModal
        document={viewingDoc}
        onClose={() => setViewingDoc(null)}
        initialTab={viewerInitialTab}
      />

      {/* Header */}
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Prescription History</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            Chronological medication timeline combining physician prescriptions and scanned uploaded prescriptions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActivePatientTab('upload_doc')}
          className="px-4 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5 self-start"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>Upload Prescription</span>
        </button>
      </div>

      {myPrescriptions.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-3">
          <History className="w-8 h-8 text-[#6D5D6E]/50 mx-auto" />
          <h3 className="text-sm font-bold text-[#393646]">No Prescription History Yet</h3>
          <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
            Uploaded prescriptions and doctor-issued prescriptions for @{currentUser.username} will automatically build
            your medication history timeline here.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-[11px] sm:before:left-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[#6D5D6E]/30">
          {myPrescriptions.map((rx) => {
            const isExpanded = expandedId === rx.id || myPrescriptions.length === 1;
            const linkedDoc = rx.documentId ? documents.find((d) => d.id === rx.documentId) : undefined;

            return (
              <div key={rx.id} className="relative">
                {/* Timeline Dot */}
                <div
                  className={`absolute -left-[24px] sm:-left-[28px] top-1.5 w-6 h-6 rounded-full border-4 border-[#F4EEE0] flex items-center justify-center shadow-xs ${
                    rx.source === 'Doctor Portal' ? 'bg-[#393646]' : 'bg-[#4F4557]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>

                {/* Card */}
                <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs hover:border-[#4F4557]/50 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-bold text-[#4F4557]">{rx.date}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#4F4557]/10 text-[#4F4557] font-semibold">
                          {rx.source}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#393646]">{rx.title}</h3>
                      <p className="text-xs text-[#6D5D6E] mt-0.5">
                        Prescribed by:{' '}
                        <strong className="text-[#393646]">
                          {rx.doctorName}
                          {rx.doctorUsername ? ` (@${rx.doctorUsername})` : ''}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start">
                      <span
                        className={`text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full ${
                          rx.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {rx.status}
                      </span>

                      {linkedDoc?.hasOriginalFile && (
                        <button
                          type="button"
                          onClick={() => openDocument(linkedDoc.id, 'original')}
                          className="px-2.5 py-1 rounded-lg bg-[#F4EEE0] hover:bg-[#F4EEE0]/80 border border-[#6D5D6E]/30 text-[#393646] text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Original Rx</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : rx.id)}
                        className="p-1.5 rounded-lg bg-[#F4EEE0]/60 hover:bg-[#F4EEE0] text-[#393646]"
                        aria-label="Toggle medication list"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {rx.notes && (
                    <p className="text-xs text-[#6D5D6E] mt-2.5 bg-[#F4EEE0]/40 p-2.5 rounded-lg border border-[#6D5D6E]/15">
                      {rx.notes}
                    </p>
                  )}

                  {isExpanded && (
                    <div className="mt-4 pt-3 border-t border-[#6D5D6E]/15 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-[#6D5D6E]">
                          Medicines ({rx.medications.length})
                        </span>
                        {linkedDoc && (
                          <button
                            type="button"
                            onClick={() => openDocument(linkedDoc.id, 'summary')}
                            className="text-[11px] font-semibold text-[#4F4557] flex items-center gap-1 hover:underline"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Open Full Record</span>
                          </button>
                        )}
                      </div>

                      {rx.medications.length === 0 ? (
                        <p className="text-xs text-[#6D5D6E] italic">No individual medication lines recorded.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {rx.medications.map((med) => (
                            <div
                              key={med.id}
                              className="p-2.5 rounded-lg bg-[#F4EEE0]/35 border border-[#6D5D6E]/15 text-xs"
                            >
                              <div className="font-bold text-[#393646]">
                                {med.name} {med.dosage ? `· ${med.dosage}` : ''}
                              </div>
                              <div className="text-[11px] text-[#6D5D6E] mt-0.5">
                                {med.frequency}
                                {med.duration ? ` · ${med.duration}` : ''}
                              </div>
                              {med.instructions && (
                                <div className="text-[11px] text-[#4F4557] mt-0.5">{med.instructions}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
