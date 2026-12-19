import React, { useEffect, useState } from 'react';
import { FileText, X, Download, Eye, Layers, Loader2, AlertCircle } from 'lucide-react';
import { ClinicalDocument } from '../../types';
import { getOriginalFile } from '../../utils/fileStore';

interface DocumentViewerModalProps {
  document: ClinicalDocument | null;
  onClose: () => void;
  initialTab?: 'summary' | 'original';
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  document: doc,
  onClose,
  initialTab = 'summary',
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'original'>(initialTab);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [doc?.id, initialTab]);

  useEffect(() => {
    let cancelled = false;
    if (doc && doc.hasOriginalFile) {
      setLoadingFile(true);
      getOriginalFile(doc.id)
        .then((url) => {
          if (!cancelled) {
            setOriginalUrl(url);
            setLoadingFile(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setOriginalUrl(null);
            setLoadingFile(false);
          }
        });
    } else {
      setOriginalUrl(null);
      setLoadingFile(false);
    }
    return () => {
      cancelled = true;
    };
  }, [doc]);

  if (!doc) return null;

  const isPdf = doc.originalFileMimeType === 'application/pdf';
  const isImage = doc.originalFileMimeType?.startsWith('image/');

  const handleDownload = () => {
    if (!originalUrl) return;
    const a = window.document.createElement('a');
    a.href = originalUrl;
    a.download = doc.originalFileName || `${doc.title}.${isPdf ? 'pdf' : 'png'}`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#6D5D6E]/40 overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="bg-[#393646] text-[#F4EEE0] p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#4F4557] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-white text-sm sm:text-base truncate">{doc.title}</h3>
              <p className="text-[11px] text-[#F4EEE0]/70 font-mono truncate">
                {doc.date} · {doc.source} {doc.originalFileName ? `· ${doc.originalFileName}` : ''}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#F4EEE0]/70 hover:text-white hover:bg-[#4F4557] shrink-0"
            aria-label="Close document viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Switcher Tabs when Original File is present */}
        <div className="bg-[#4F4557]/15 border-b border-[#6D5D6E]/20 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === 'summary'
                  ? 'bg-[#393646] text-[#F4EEE0] shadow-2xs'
                  : 'text-[#393646] hover:bg-white/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Scanned & Structured Details</span>
            </button>

            {doc.hasOriginalFile && (
              <button
                type="button"
                onClick={() => setActiveTab('original')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  activeTab === 'original'
                    ? 'bg-[#393646] text-[#F4EEE0] shadow-2xs'
                    : 'text-[#393646] hover:bg-white/60'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Original Uploaded Document</span>
              </button>
            )}
          </div>

          {doc.hasOriginalFile && originalUrl && (
            <button
              type="button"
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#6D5D6E]/30 hover:bg-[#F4EEE0] text-[#393646] text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Original</span>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#F4EEE0]/20 text-xs">
          {activeTab === 'summary' && (
            <>
              <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/20 space-y-2">
                <div className="flex justify-between border-b border-[#6D5D6E]/10 pb-2">
                  <span className="text-[#6D5D6E] font-medium">Issuer / Source:</span>
                  <span className="font-semibold text-[#393646]">{doc.doctorOrLab}</span>
                </div>
                <div className="flex justify-between border-b border-[#6D5D6E]/10 pb-2">
                  <span className="text-[#6D5D6E] font-medium">Record Status:</span>
                  <span className="font-mono text-emerald-800 font-semibold">{doc.status}</span>
                </div>
                {doc.details?.summary && (
                  <div className="pt-1">
                    <span className="text-[#6D5D6E] block mb-1">Summary:</span>
                    <p className="text-[#393646] leading-relaxed bg-[#F4EEE0]/40 p-2.5 rounded-lg border border-[#6D5D6E]/15">
                      {doc.details.summary}
                    </p>
                  </div>
                )}
              </div>

              {doc.details?.medications && doc.details.medications.length > 0 && (
                <div className="bg-white rounded-xl border border-[#6D5D6E]/20 p-4">
                  <h4 className="font-bold text-[#393646] mb-2">Derived Medications:</h4>
                  <div className="space-y-2">
                    {doc.details.medications.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 rounded-lg bg-[#F4EEE0]/40 border border-[#6D5D6E]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <strong className="text-sm text-[#393646]">{m.name}</strong>
                          <span className="text-[#6D5D6E] ml-2 font-mono">({m.dosage})</span>
                          <div className="text-[11px] text-[#6D5D6E] mt-0.5">{m.instructions}</div>
                        </div>
                        <div className="sm:text-right text-[11px] font-mono text-[#4F4557]">
                          <div>{m.frequency}</div>
                          <div>Duration: {m.duration}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {doc.details?.items && doc.details.items.length > 0 && (
                <div className="bg-white rounded-xl border border-[#6D5D6E]/20 overflow-hidden">
                  <div className="bg-[#4F4557] text-[#F4EEE0] px-4 py-2 font-semibold">
                    Diagnostic Test Parameters
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-[#F4EEE0]/50 text-[#6D5D6E] font-mono text-[10px] uppercase">
                          <th className="py-2 px-3 text-left">Parameter</th>
                          <th className="py-2 px-3 text-right">Measured Value</th>
                          <th className="py-2 px-3 text-right">Reference Range</th>
                          <th className="py-2 px-3 text-right">Flag</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#6D5D6E]/15">
                        {doc.details.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-[#F4EEE0]/30">
                            <td className="p-3 font-medium text-[#393646]">{item.name}</td>
                            <td className="p-3 font-mono font-bold text-right text-[#393646] tabular-nums">
                              {item.value}
                            </td>
                            <td className="p-3 text-[11px] font-mono text-[#6D5D6E] text-right">
                              {item.ref || '—'}
                            </td>
                            <td className="p-3 text-right">
                              <span
                                className={`font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                                  item.status === 'Abnormal'
                                    ? 'bg-rose-100 text-rose-800'
                                    : item.status === 'Borderline'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {item.status || 'Normal'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {doc.details?.notes && (
                <div className="text-[11px] text-[#6D5D6E] bg-white p-3 rounded-lg border border-[#6D5D6E]/15">
                  <strong className="text-[#393646]">Notes:</strong> {doc.details.notes}
                </div>
              )}
            </>
          )}

          {activeTab === 'original' && (
            <div className="bg-white rounded-xl border border-[#6D5D6E]/20 p-4 min-h-[420px] flex flex-col items-center justify-center">
              {loadingFile ? (
                <div className="flex flex-col items-center gap-2 text-[#6D5D6E]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#4F4557]" />
                  <span>Loading original document...</span>
                </div>
              ) : !originalUrl ? (
                <div className="flex flex-col items-center gap-2 text-[#6D5D6E] text-center max-w-sm">
                  <AlertCircle className="w-6 h-6 text-amber-600" />
                  <p>Original binary preview is unavailable for this record.</p>
                </div>
              ) : isPdf ? (
                <iframe
                  src={originalUrl}
                  title={doc.originalFileName || doc.title}
                  className="w-full h-[60vh] rounded-lg border border-[#6D5D6E]/20"
                />
              ) : isImage ? (
                <img
                  src={originalUrl}
                  alt={doc.originalFileName || doc.title}
                  className="max-h-[62vh] max-w-full object-contain rounded-lg border border-[#6D5D6E]/20"
                />
              ) : (
                <div className="text-center space-y-3">
                  <p className="text-[#393646] font-medium">
                    Preview not available for {doc.originalFileMimeType || 'this file format'}.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="px-4 py-2 rounded-lg bg-[#4F4557] text-[#F4EEE0] font-semibold"
                  >
                    Download Original File
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F4EEE0] border-t border-[#6D5D6E]/20 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#393646] text-[#F4EEE0] hover:bg-[#4F4557]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
