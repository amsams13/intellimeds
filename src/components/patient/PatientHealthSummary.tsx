import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ClinicalDocument } from '../../types';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { Activity, Pill, FileText, UploadCloud, Eye } from 'lucide-react';

export const PatientHealthSummary: React.FC = () => {
  const { currentUser, healthMetrics, medications, documents, setActivePatientTab } = useApp();
  const [viewingDoc, setViewingDoc] = useState<ClinicalDocument | null>(null);

  if (!currentUser) return null;

  const myMetrics = healthMetrics.filter(
    (m) => m.patientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );
  const myMeds = medications.filter(
    (m) => m.patientUsername.toLowerCase() === currentUser.username.toLowerCase() && m.status === 'active'
  );
  const myDocs = documents.filter(
    (d) => d.patientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  // Extract latest available values across recorded metrics
  const latestWith = <K extends keyof typeof myMetrics[number]>(key: K) => {
    for (let i = myMetrics.length - 1; i >= 0; i--) {
      if (myMetrics[i][key] !== undefined) return myMetrics[i];
    }
    return null;
  };

  const latestBp = [...myMetrics].reverse().find((m) => m.bpSystolic && m.bpDiastolic);
  const latestHba1c = latestWith('hba1c');
  const latestHb = latestWith('hemoglobin');
  const latestWbc = latestWith('wbc');
  const latestPlatelets = latestWith('platelets');
  const latestGlucose = latestWith('fastingGlucose');

  const vitalCards = [
    latestBp && {
      label: 'Blood Pressure',
      value: `${latestBp.bpSystolic}/${latestBp.bpDiastolic}`,
      unit: 'mmHg',
      date: latestBp.date,
    },
    latestHba1c && {
      label: 'HbA1c',
      value: `${latestHba1c.hba1c}%`,
      unit: 'Glycated Hb',
      date: latestHba1c.date,
    },
    latestGlucose && {
      label: 'Fasting Glucose',
      value: `${latestGlucose.fastingGlucose}`,
      unit: 'mg/dL',
      date: latestGlucose.date,
    },
    latestHb && {
      label: 'Hemoglobin',
      value: `${latestHb.hemoglobin}`,
      unit: 'g/dL',
      date: latestHb.date,
    },
    latestWbc && {
      label: 'WBC Count',
      value: `${latestWbc.wbc?.toLocaleString()}`,
      unit: '/µL',
      date: latestWbc.date,
    },
    latestPlatelets && {
      label: 'Platelets',
      value: `${latestPlatelets.platelets?.toLocaleString()}`,
      unit: '/µL',
      date: latestPlatelets.date,
    },
  ].filter(Boolean) as Array<{ label: string; value: string; unit: string; date: string }>;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <DocumentViewerModal document={viewingDoc} onClose={() => setViewingDoc(null)} initialTab="summary" />

      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Health Summary & Clinical History</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            Automatically populated from accepted laboratory reports and scanned diagnostic uploads.
          </p>
        </div>

        <button
          onClick={() => setActivePatientTab('upload_doc')}
          className="px-4 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5 self-start"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>Upload Lab Report</span>
        </button>
      </div>

      {myMetrics.length === 0 && myMeds.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-10 text-center space-y-3">
          <Activity className="w-8 h-8 text-[#6D5D6E]/50 mx-auto" />
          <h3 className="text-sm font-bold text-[#393646]">No Health History Recorded Yet</h3>
          <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
            Upload a lab report or accept laboratory results dispatched to @{currentUser.username} to automatically
            build your longitudinal health summary.
          </p>
        </div>
      ) : (
        <>
          {/* Latest Extracted Key Biomarkers */}
          {vitalCards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {vitalCards.map((card) => (
                <div
                  key={card.label}
                  className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25 shadow-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#6D5D6E] uppercase">
                    <span>{card.label}</span>
                    <span>{card.date}</span>
                  </div>
                  <div className="text-2xl font-bold font-mono text-[#393646] tabular-nums">
                    {card.value} <span className="text-xs font-normal text-[#6D5D6E]">{card.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Chronological Lab Report History */}
          {myMetrics.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#6D5D6E]">
                Recorded Diagnostic Report History ({myMetrics.length})
              </h3>
              <div className="space-y-3">
                {[...myMetrics].reverse().map((metric) => {
                  const linkedDoc = metric.documentId
                    ? myDocs.find((d) => d.id === metric.documentId) || null
                    : null;

                  return (
                    <div
                      key={metric.id}
                      className="bg-white rounded-xl border border-[#6D5D6E]/25 p-4 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#6D5D6E]/15 pb-2.5">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#4F4557]" />
                          <div>
                            <div className="font-bold text-sm text-[#393646]">
                              {metric.sourceTitle || 'Diagnostic Report'}
                            </div>
                            <div className="text-[11px] font-mono text-[#6D5D6E]">Recorded Date: {metric.date}</div>
                          </div>
                        </div>

                        {linkedDoc && (
                          <button
                            type="button"
                            onClick={() => setViewingDoc(linkedDoc)}
                            className="px-3 py-1.5 rounded-lg bg-[#F4EEE0] hover:bg-[#F4EEE0]/80 border border-[#6D5D6E]/30 text-[#393646] text-xs font-semibold flex items-center gap-1.5 self-start"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{linkedDoc.hasOriginalFile ? 'View Record & Original' : 'View Report'}</span>
                          </button>
                        )}
                      </div>

                      {metric.recordedItems && metric.recordedItems.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {metric.recordedItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-lg bg-[#F4EEE0]/40 border border-[#6D5D6E]/15 text-xs flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-[#393646] truncate">{item.name}</div>
                                {item.ref && (
                                  <div className="text-[10px] font-mono text-[#6D5D6E]">Ref: {item.ref}</div>
                                )}
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-mono font-bold text-[#393646]">{item.value}</div>
                                {item.status && (
                                  <span
                                    className={`text-[9px] font-mono uppercase font-bold ${
                                      item.status === 'Abnormal'
                                        ? 'text-rose-700'
                                        : item.status === 'Borderline'
                                        ? 'text-amber-700'
                                        : 'text-emerald-700'
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Medication Summary */}
          {myMeds.length > 0 && (
            <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#393646] flex items-center gap-2">
                  <Pill className="w-4 h-4 text-[#4F4557]" />
                  <span>Active Medications ({myMeds.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActivePatientTab('current_rx')}
                  className="text-xs font-semibold text-[#4F4557] hover:underline"
                >
                  Open Current Prescription →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {myMeds.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-lg bg-[#F4EEE0]/40 border border-[#6D5D6E]/15 text-xs flex items-center justify-between"
                  >
                    <div>
                      <strong className="text-[#393646]">{m.name}</strong>
                      <div className="text-[11px] text-[#6D5D6E]">
                        {m.dosage} · {m.frequency}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-[#4F4557]">{m.duration}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
