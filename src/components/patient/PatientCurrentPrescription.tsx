import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ClinicalDocument } from '../../types';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { Pill, UploadCloud, Calendar, Eye } from 'lucide-react';

export const PatientCurrentPrescription: React.FC = () => {
  const { currentUser, medications, documents, setActivePatientTab } = useApp();
  const [viewingDoc, setViewingDoc] = useState<ClinicalDocument | null>(null);

  if (!currentUser) return null;

  const activeMeds = medications.filter(
    (m) => m.patientUsername.toLowerCase() === currentUser.username.toLowerCase() && m.status === 'active'
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <DocumentViewerModal
        document={viewingDoc}
        onClose={() => setViewingDoc(null)}
        initialTab="original"
      />

      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Current Active Prescriptions</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            Includes medications issued by doctors and regimens derived automatically from uploaded prescriptions.
          </p>
        </div>

        <button
          onClick={() => setActivePatientTab('upload_doc')}
          className="px-4 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5 self-start"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>Upload Prescription</span>
        </button>
      </div>

      {activeMeds.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-3">
          <Pill className="w-8 h-8 text-[#6D5D6E]/50 mx-auto" />
          <h3 className="text-sm font-bold text-[#393646]">No Active Medications</h3>
          <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
            Upload a prescription file to extract your medicines automatically, or book an appointment with your doctor.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActivePatientTab('upload_doc')}
              className="px-4 py-2 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold"
            >
              Upload & Scan Prescription
            </button>
            <button
              type="button"
              onClick={() => setActivePatientTab('appointments')}
              className="px-4 py-2 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 text-[#393646] text-xs font-semibold flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book Doctor Appointment</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeMeds.map((med) => {
            const sourceDoc = med.sourceDocumentId
              ? documents.find((d) => d.id === med.sourceDocumentId) || null
              : null;

            return (
              <div
                key={med.id}
                className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-[#393646] text-[#F4EEE0] flex items-center justify-center shrink-0">
                        <Pill className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#393646]">{med.name}</h3>
                        <span className="text-xs font-mono text-[#4F4557] font-semibold">
                          {med.dosage || 'Standard Dose'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase">
                      Active
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F4EEE0]/40 p-3 rounded-lg border border-[#6D5D6E]/15">
                    <div>
                      <span className="text-[#6D5D6E] block text-[10px] uppercase font-mono">Frequency</span>
                      <span className="font-semibold text-[#393646]">{med.frequency || 'As directed'}</span>
                    </div>
                    <div>
                      <span className="text-[#6D5D6E] block text-[10px] uppercase font-mono">Duration</span>
                      <span className="font-semibold text-[#393646]">{med.duration || 'Ongoing'}</span>
                    </div>
                    {med.instructions && (
                      <div className="col-span-2 pt-1 border-t border-[#6D5D6E]/15">
                        <span className="text-[#6D5D6E] block text-[10px] uppercase font-mono">Instructions</span>
                        <span className="text-[#393646]">{med.instructions}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#6D5D6E] pt-2 border-t border-[#6D5D6E]/15">
                  <span>
                    {med.prescribedBy} · {med.prescribedDate}
                  </span>
                  {sourceDoc && (
                    <button
                      type="button"
                      onClick={() => setViewingDoc(sourceDoc)}
                      className="text-[#393646] font-semibold flex items-center gap-1 hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{sourceDoc.hasOriginalFile ? 'View Original' : 'View Rx'}</span>
                    </button>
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
