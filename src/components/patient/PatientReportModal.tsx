import React, { useEffect, useState } from 'react';
import { LabRequest } from '../../types';
import { useApp } from '../../context/AppContext';
import { getOriginalFile } from '../../utils/fileStore';
import { FileCheck, X, CheckCircle2, Eye, Download } from 'lucide-react';

interface PatientReportModalProps {
  request: LabRequest | null;
  onClose: () => void;
}

export const PatientReportModal: React.FC<PatientReportModalProps> = ({ request, onClose }) => {
  const { currentUser, patientAcceptLabReport, setActivePatientTab } = useApp();
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setShowOriginal(false);
    if (request?.hasOriginalFile) {
      getOriginalFile(request.id).then((url) => {
        if (!cancelled) setOriginalUrl(url);
      });
    } else {
      setOriginalUrl(null);
    }
    return () => {
      cancelled = true;
    };
  }, [request]);

  if (!request || !currentUser) return null;

  const handleAccept = () => {
    patientAcceptLabReport(request.id);
    onClose();
    setActivePatientTab('documents');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#6D5D6E]/40 overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="bg-[#393646] text-[#F4EEE0] p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4F4557] flex items-center justify-center border border-[#6D5D6E]/50">
              <FileCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Dispatched Laboratory Report Review</h3>
              <p className="text-[11px] text-[#F4EEE0]/70 font-mono">
                {request.labName || `@${request.labUsername}`} · Dispatched: {request.dispatchedDate || request.requestDate}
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F4EEE0]/20 text-xs">
          <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/20 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="text-[#6D5D6E] block text-[10px] uppercase font-mono">Patient</span>
              <span className="font-bold text-[#393646]">
                {currentUser.name} (@{currentUser.username})
              </span>
            </div>
            <div>
              <span className="text-[#6D5D6E] block text-[10px] uppercase font-mono">Laboratory</span>
              <span className="font-bold text-[#393646]">@{request.labUsername}</span>
            </div>
            <div>
              <span className="text-[#6D5D6E] block text-[10px] uppercase font-mono">Requested By</span>
              <span className="font-bold text-[#393646]">
                {request.doctorUsername ? `@${request.doctorUsername}` : 'Self-Scheduled'}
              </span>
            </div>
            <div>
              <span className="text-[#6D5D6E] block text-[10px] uppercase font-mono">Status</span>
              <span className="font-mono font-bold text-emerald-700">{request.status}</span>
            </div>
          </div>

          {request.hasOriginalFile && originalUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-[#6D5D6E]/25">
              <span className="font-semibold text-[#393646]">
                Attached Original Report: <span className="font-mono">{request.originalFileName}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowOriginal(!showOriginal)}
                  className="px-3 py-1.5 rounded-lg bg-[#F4EEE0] hover:bg-[#F4EEE0]/80 border border-[#6D5D6E]/30 text-[#393646] font-semibold flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showOriginal ? 'Hide Original Preview' : 'Preview Original Document'}</span>
                </button>
                <a
                  href={originalUrl}
                  download={request.originalFileName || 'lab-report'}
                  className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] font-semibold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </div>
          )}

          {showOriginal && originalUrl && (
            <div className="bg-white p-3 rounded-xl border border-[#6D5D6E]/25">
              {request.originalFileMimeType === 'application/pdf' ? (
                <iframe src={originalUrl} title={request.originalFileName || 'Report'} className="w-full h-80 rounded-lg" />
              ) : (
                <img
                  src={originalUrl}
                  alt={request.originalFileName || 'Report'}
                  className="max-h-80 mx-auto object-contain rounded-lg"
                />
              )}
            </div>
          )}

          {/* Results Table */}
          {request.results && request.results.length > 0 && (
            <div className="bg-white rounded-xl border border-[#6D5D6E]/25 overflow-hidden">
              <div className="bg-[#4F4557] text-[#F4EEE0] px-4 py-2.5 font-semibold">
                Measured Laboratory Parameters
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#F4EEE0]/50 text-[#6D5D6E] font-mono text-[10px] uppercase">
                    <th className="py-2 px-3 text-left">Test Parameter</th>
                    <th className="py-2 px-3 text-right">Measured Value</th>
                    <th className="py-2 px-3 text-right">Reference Range</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#6D5D6E]/15">
                  {request.results.map((item) => (
                    <tr key={item.id}>
                      <td className="p-3 font-medium text-[#393646]">{item.testName}</td>
                      <td className="p-3 font-mono font-bold text-right text-[#393646]">
                        {item.resultValue} {item.unit}
                      </td>
                      <td className="p-3 font-mono text-right text-[#6D5D6E]">{item.referenceRange || '—'}</td>
                      <td className="p-3 text-right">
                        <span
                          className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                            item.status === 'Abnormal'
                              ? 'bg-rose-100 text-rose-800'
                              : item.status === 'Borderline'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {request.technicianNotes && (
            <div className="bg-white p-3.5 rounded-xl border border-[#6D5D6E]/20 text-[#393646]">
              <strong className="block text-[#4F4557] mb-1">Laboratory Notes:</strong>
              {request.technicianNotes}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F4EEE0] border-t border-[#6D5D6E]/20 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#6D5D6E]/40 text-[#393646] hover:bg-white"
          >
            Close
          </button>
          {request.status === 'Dispatched' && (
            <button
              onClick={handleAccept}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] flex items-center gap-1.5 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Accept & Save to Health Records</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
