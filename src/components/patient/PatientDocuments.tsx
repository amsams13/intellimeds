import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ClinicalDocument } from '../../types';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { FileText, Search, Eye, UploadCloud, FileCheck } from 'lucide-react';

export const PatientDocuments: React.FC = () => {
  const { currentUser, documents, setActivePatientTab } = useApp();
  const [filterType, setFilterType] = useState<'all' | 'reports' | 'prescriptions'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingDoc, setViewingDoc] = useState<ClinicalDocument | null>(null);
  const [viewerInitialTab, setViewerInitialTab] = useState<'summary' | 'original'>('summary');

  if (!currentUser) return null;

  const myDocuments = documents.filter(
    (d) => d.patientUsername.toLowerCase() === currentUser.username.toLowerCase()
  );

  const filteredDocs = myDocuments.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.doctorOrLab.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === 'reports') return doc.type === 'Lab Report' || doc.type === 'Uploaded Report';
    if (filterType === 'prescriptions') {
      return doc.type === 'Prescription' || doc.type === 'Uploaded Prescription';
    }
    return true;
  });

  const openViewer = (doc: ClinicalDocument, tab: 'summary' | 'original') => {
    setViewerInitialTab(tab);
    setViewingDoc(doc);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <DocumentViewerModal
        document={viewingDoc}
        onClose={() => setViewingDoc(null)}
        initialTab={viewerInitialTab}
      />

      {/* Header */}
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Documents & Diagnostic Reports</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            All doctor prescriptions, accepted lab reports, and scanned uploads — including original files.
          </p>
        </div>

        <button
          onClick={() => setActivePatientTab('upload_doc')}
          className="px-4 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-bold flex items-center gap-1.5 self-start transition-colors"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>Upload Prescription / Report</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#4F4557]/10 p-1 rounded-lg border border-[#6D5D6E]/20 self-start">
          {[
            { id: 'all', label: 'All Records' },
            { id: 'reports', label: 'Lab Reports' },
            { id: 'prescriptions', label: 'Prescriptions' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id as 'all' | 'reports' | 'prescriptions')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                filterType === tab.id
                  ? 'bg-[#393646] text-[#F4EEE0] shadow-xs'
                  : 'text-[#6D5D6E] hover:text-[#393646]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#6D5D6E] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by document title, doctor, or lab..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#6D5D6E]/30 bg-white focus:outline-none focus:ring-1 focus:ring-[#4F4557]"
          />
        </div>
      </div>

      {/* Document Cards */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/20 p-10 text-center space-y-3">
          <FileText className="w-8 h-8 text-[#6D5D6E]/50 mx-auto" />
          <p className="text-sm font-semibold text-[#393646]">No documents in your records yet</p>
          <p className="text-xs text-[#6D5D6E] max-w-md mx-auto">
            Upload a prescription or laboratory report to automatically scan and archive it, or accept reports sent
            from your doctor or laboratory.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-xl border border-[#6D5D6E]/25 p-4 shadow-xs hover:border-[#4F4557]/50 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#4F4557]/10 text-[#4F4557] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#393646] truncate">{doc.title}</h3>
                      <div className="text-[11px] font-mono text-[#6D5D6E] truncate">
                        {doc.date} · {doc.type}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {doc.status}
                  </span>
                </div>

                <div className="text-xs text-[#6D5D6E] bg-[#F4EEE0]/30 p-2.5 rounded-lg border border-[#6D5D6E]/10 space-y-1">
                  <div className="flex justify-between gap-2">
                    <span>Source:</span>
                    <span className="font-medium text-[#393646] text-right">{doc.source}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Issuer:</span>
                    <span className="font-medium text-[#393646] text-right">{doc.doctorOrLab}</span>
                  </div>
                  {doc.originalFileName && (
                    <div className="flex justify-between gap-2">
                      <span>Original File:</span>
                      <span className="font-mono text-[#4F4557] truncate max-w-[200px]">
                        {doc.originalFileName}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#6D5D6E]/15">
                <button
                  onClick={() => openViewer(doc, 'summary')}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] text-xs font-semibold transition-colors"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>View Extracted Record</span>
                </button>
                {doc.hasOriginalFile && (
                  <button
                    onClick={() => openViewer(doc, 'original')}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#F4EEE0] hover:bg-[#F4EEE0]/80 border border-[#6D5D6E]/30 text-[#393646] text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Original File</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
