import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ScannedPrescriptionPayload, ScannedReportPayload } from '../../types';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import {
  UploadCloud,
  FileText,
  FlaskConical,
  Pill,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Plus,
  Trash2,
  ArrowRight,
  Edit3,
  Save,
  RotateCcw,
} from 'lucide-react';

type DocKind = 'prescription' | 'report';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DocumentUploadScanner: React.FC = () => {
  const {
    documents,
    saveScannedPrescription,
    updateScannedPrescription,
    saveScannedReport,
    updateScannedReport,
    setActivePatientTab,
    addToast,
  } = useApp();

  const [docType, setDocType] = useState<DocKind>('prescription');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Saved result state
  const [savedDocId, setSavedDocId] = useState<string | null>(null);
  const [savedSecondaryId, setSavedSecondaryId] = useState<string | null>(null); // prescriptionId or metricId
  const [savedType, setSavedType] = useState<DocKind | null>(null);
  const [scannedRx, setScannedRx] = useState<ScannedPrescriptionPayload | null>(null);
  const [scannedRep, setScannedRep] = useState<ScannedReportPayload | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [viewerInitialTab, setViewerInitialTab] = useState<'summary' | 'original'>('original');
  const [viewerOpen, setViewerOpen] = useState(false);

  const savedDoc = savedDocId ? documents.find((d) => d.id === savedDocId) || null : null;

  const resetScanner = () => {
    setIsScanning(false);
    setScanError(null);
    setSavedDocId(null);
    setSavedSecondaryId(null);
    setSavedType(null);
    setScannedRx(null);
    setScannedRep(null);
    setIsEditing(false);
    setViewerOpen(false);
  };

  const processFile = (file: File, selectedType: DocKind) => {
    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setScanError('Unsupported file format. Please upload a PDF, PNG, JPG, or WEBP file.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setScanError('File exceeds 15 MB limit. Please upload a smaller document.');
      return;
    }

    setScanError(null);
    setIsScanning(true);
    setSavedDocId(null);
    setSavedSecondaryId(null);
    setScannedRx(null);
    setScannedRep(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        const commaIndex = dataUrl.indexOf(',');
        const base64Data = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : '';
        if (!base64Data) {
          throw new Error('Could not read uploaded file contents.');
        }

        const response = await fetch('/api/scan-document', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            documentType: selectedType,
            mimeType: file.type,
            base64Data,
            fileName: file.name,
          }),
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error || 'Failed to scan document.');
        }

        const originalFile = {
          dataUrl,
          fileName: file.name,
          mimeType: file.type,
          fileSize: formatBytes(file.size),
        };

        if (selectedType === 'prescription') {
          const rxData: ScannedPrescriptionPayload = {
            title: payload.data.title || `Prescription — ${file.name}`,
            prescribedBy: payload.data.prescribedBy || 'External Physician',
            prescribedDate:
              payload.data.prescribedDate ||
              new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            diagnosisOrNotes: payload.data.diagnosisOrNotes || '',
            medications: Array.isArray(payload.data.medications) ? payload.data.medications : [],
          };
          const ids = await saveScannedPrescription({ scanned: rxData, originalFile });
          setScannedRx(rxData);
          setSavedType('prescription');
          setSavedDocId(ids.documentId);
          setSavedSecondaryId(ids.prescriptionId);
        } else {
          const repData: ScannedReportPayload = {
            title: payload.data.title || `Lab Report — ${file.name}`,
            labName: payload.data.labName || 'Diagnostic Laboratory',
            reportDate:
              payload.data.reportDate ||
              new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            summary: payload.data.summary || '',
            notes: payload.data.notes || '',
            items: Array.isArray(payload.data.items) ? payload.data.items : [],
            extractedVitals: payload.data.extractedVitals || {},
          };
          const ids = await saveScannedReport({ scanned: repData, originalFile });
          setScannedRep(repData);
          setSavedType('report');
          setSavedDocId(ids.documentId);
          setSavedSecondaryId(ids.metricId);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to process document.';
        setScanError(message);
        addToast({
          title: 'Document Scan Failed',
          description: message,
          type: 'warning',
        });
      } finally {
        setIsScanning(false);
      }
    };

    reader.onerror = () => {
      setIsScanning(false);
      setScanError('Failed to read the selected file from disk.');
    };

    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file, docType);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file, docType);
    }
  };

  const handleSaveRxEdits = () => {
    if (!savedDocId || !savedSecondaryId || !scannedRx) return;
    updateScannedPrescription(savedDocId, savedSecondaryId, scannedRx);
    setIsEditing(false);
  };

  const handleSaveReportEdits = () => {
    if (!savedDocId || !savedSecondaryId || !scannedRep) return;
    updateScannedReport(savedDocId, savedSecondaryId, scannedRep);
    setIsEditing(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <DocumentViewerModal
        document={viewerOpen ? savedDoc : null}
        onClose={() => setViewerOpen(false)}
        initialTab={viewerInitialTab}
      />

      {/* Header */}
      <div className="border-b border-[#6D5D6E]/30 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Document Upload & Automatic Scanner</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            Select whether your document is a Prescription or a Lab Report. Uploaded files are automatically scanned,
            saved to your Health Records, and preserved in original format.
          </p>
        </div>
        {savedDocId && (
          <button
            type="button"
            onClick={resetScanner}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-[#6D5D6E]/30 hover:bg-[#F4EEE0] text-[#393646] self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Upload Another Document</span>
          </button>
        )}
      </div>

      {/* Step 1: Select Document Type */}
      {!savedDocId && (
        <div className="bg-white rounded-xl border border-[#6D5D6E]/30 p-5 shadow-xs space-y-5">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6D5D6E] block mb-2">
              Step 1 · Select Document Type
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isScanning}
                onClick={() => {
                  setDocType('prescription');
                  setScanError(null);
                }}
                className={`p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3.5 ${
                  docType === 'prescription'
                    ? 'border-[#393646] bg-[#F4EEE0]/70 shadow-xs'
                    : 'border-[#6D5D6E]/25 bg-white hover:border-[#6D5D6E]/60'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    docType === 'prescription' ? 'bg-[#393646] text-[#F4EEE0]' : 'bg-[#F4EEE0] text-[#4F4557]'
                  }`}
                >
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#393646]">Prescription</div>
                  <p className="text-xs text-[#6D5D6E] mt-0.5 leading-relaxed">
                    Automatically extracts prescribed medicines, dosages, frequency, and duration into Current
                    Prescription & Prescription History.
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isScanning}
                onClick={() => {
                  setDocType('report');
                  setScanError(null);
                }}
                className={`p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3.5 ${
                  docType === 'report'
                    ? 'border-[#393646] bg-[#F4EEE0]/70 shadow-xs'
                    : 'border-[#6D5D6E]/25 bg-white hover:border-[#6D5D6E]/60'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    docType === 'report' ? 'bg-[#393646] text-[#F4EEE0]' : 'bg-[#F4EEE0] text-[#4F4557]'
                  }`}
                >
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#393646]">Lab Report</div>
                  <p className="text-xs text-[#6D5D6E] mt-0.5 leading-relaxed">
                    Automatically extracts diagnostic test values, reference ranges, and biomarkers into Documents &
                    Health History.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Step 2: Upload Dropzone */}
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6D5D6E] block mb-2">
              Step 2 · Upload File to Scan & Save Automatically
            </span>
            <label
              onDragOver={(e) => {
                e.preventDefault();
                if (!isScanning) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-all cursor-pointer ${
                isScanning
                  ? 'border-[#4F4557] bg-[#F4EEE0]/60 cursor-wait'
                  : isDragging
                  ? 'border-[#393646] bg-[#F4EEE0]'
                  : 'border-[#6D5D6E]/40 bg-[#F4EEE0]/30 hover:bg-[#F4EEE0]/60 hover:border-[#4F4557]'
              }`}
            >
              <input
                type="file"
                accept="application/pdf,image/png,image/jpeg,image/webp"
                className="hidden"
                disabled={isScanning}
                onChange={handleFileChange}
              />

              {isScanning ? (
                <div className="space-y-3 max-w-md">
                  <Loader2 className="w-9 h-9 text-[#4F4557] animate-spin mx-auto" />
                  <h3 className="text-sm font-bold text-[#393646]">
                    Scanning {docType === 'prescription' ? 'Prescription' : 'Lab Report'}...
                  </h3>
                  <p className="text-xs text-[#6D5D6E]">
                    Extracting clinical fields, archiving the original file, and updating your Health Records.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-w-md">
                  <div className="w-12 h-12 rounded-xl bg-[#393646] text-[#F4EEE0] flex items-center justify-center mx-auto shadow-xs">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-bold text-[#393646]">
                    Click to upload or drag & drop your {docType === 'prescription' ? 'Prescription' : 'Lab Report'}
                  </div>
                  <p className="text-xs text-[#6D5D6E]">
                    Supported formats: PDF, PNG, JPG, WEBP (max 15 MB). Original file stays viewable anytime in your
                    records.
                  </p>
                </div>
              )}
            </label>
          </div>

          {scanError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
              <div>
                <div className="font-bold">Unable to Complete Automatic Scan</div>
                <p className="mt-0.5 leading-relaxed">{scanError}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Automatically Saved Confirmation & Extracted Preview */}
      {savedDocId && savedType === 'prescription' && scannedRx && (
        <div className="space-y-4">
          <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-white">
                  Prescription Automatically Scanned & Saved
                </div>
                <p className="text-xs text-[#F4EEE0]/80 mt-0.5">
                  {scannedRx.medications.length} medicine(s) derived and added to Current Prescription, Prescription
                  History, and Documents.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {savedDoc?.hasOriginalFile && (
                <button
                  type="button"
                  onClick={() => {
                    setViewerInitialTab('original');
                    setViewerOpen(true);
                  }}
                  className="px-3 py-2 rounded-lg bg-[#F4EEE0] text-[#393646] hover:bg-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open Original Document</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActivePatientTab('current_rx')}
                className="px-3 py-2 rounded-lg bg-[#4F4557] text-[#F4EEE0] hover:bg-[#6D5D6E] text-xs font-semibold flex items-center gap-1.5"
              >
                <span>Current Prescription</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Derived Prescription Card */}
          <div className="bg-white rounded-xl border border-[#6D5D6E]/30 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#6D5D6E]/20 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#6D5D6E]">
                  Derived Prescription Record
                </span>
                <h3 className="font-bold text-base text-[#393646]">{scannedRx.title}</h3>
              </div>
              {isEditing ? (
                <button
                  type="button"
                  onClick={handleSaveRxEdits}
                  className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 text-[#393646] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Extracted Details</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Prescribing Doctor / Clinic</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={scannedRx.prescribedBy}
                    onChange={(e) => setScannedRx({ ...scannedRx, prescribedBy: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="font-semibold text-[#393646]">{scannedRx.prescribedBy}</div>
                )}
              </div>
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Prescription Date</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={scannedRx.prescribedDate}
                    onChange={(e) => setScannedRx({ ...scannedRx, prescribedDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="font-mono text-[#393646]">{scannedRx.prescribedDate}</div>
                )}
              </div>
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Diagnosis / Clinical Notes</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={scannedRx.diagnosisOrNotes}
                    onChange={(e) => setScannedRx({ ...scannedRx, diagnosisOrNotes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="text-[#393646]">{scannedRx.diagnosisOrNotes || '—'}</div>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#393646] uppercase tracking-wider">
                  Derived Medicines ({scannedRx.medications.length})
                </h4>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() =>
                      setScannedRx({
                        ...scannedRx,
                        medications: [
                          ...scannedRx.medications,
                          { name: '', dosage: '', frequency: 'Once daily', duration: '', instructions: '' },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#4F4557] flex items-center gap-1 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Medicine</span>
                  </button>
                )}
              </div>

              {scannedRx.medications.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#F4EEE0]/40 text-xs text-[#6D5D6E]">
                  No structured medications were detected. Click "Edit Extracted Details" to add entries manually or
                  view the original document.
                </div>
              ) : (
                <div className="space-y-2">
                  {scannedRx.medications.map((med, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#F4EEE0]/40 border border-[#6D5D6E]/20 text-xs"
                    >
                      {isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                          <input
                            type="text"
                            placeholder="Medicine"
                            value={med.name}
                            onChange={(e) => {
                              const next = [...scannedRx.medications];
                              next[idx] = { ...med, name: e.target.value };
                              setScannedRx({ ...scannedRx, medications: next });
                            }}
                            className="px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Dosage"
                            value={med.dosage}
                            onChange={(e) => {
                              const next = [...scannedRx.medications];
                              next[idx] = { ...med, dosage: e.target.value };
                              setScannedRx({ ...scannedRx, medications: next });
                            }}
                            className="px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Frequency"
                            value={med.frequency}
                            onChange={(e) => {
                              const next = [...scannedRx.medications];
                              next[idx] = { ...med, frequency: e.target.value };
                              setScannedRx({ ...scannedRx, medications: next });
                            }}
                            className="px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Duration"
                            value={med.duration}
                            onChange={(e) => {
                              const next = [...scannedRx.medications];
                              next[idx] = { ...med, duration: e.target.value };
                              setScannedRx({ ...scannedRx, medications: next });
                            }}
                            className="px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white"
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Instructions"
                              value={med.instructions}
                              onChange={(e) => {
                                const next = [...scannedRx.medications];
                                next[idx] = { ...med, instructions: e.target.value };
                                setScannedRx({ ...scannedRx, medications: next });
                              }}
                              className="w-full px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = scannedRx.medications.filter((_, i) => i !== idx);
                                setScannedRx({ ...scannedRx, medications: next });
                              }}
                              className="p-1.5 text-rose-700 hover:bg-rose-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                          <div>
                            <strong className="text-[#393646] text-sm">{med.name}</strong>
                            {med.dosage && (
                              <span className="ml-2 font-mono text-[#4F4557]">({med.dosage})</span>
                            )}
                            {med.instructions && (
                              <div className="text-[#6D5D6E] text-[11px] mt-0.5">{med.instructions}</div>
                            )}
                          </div>
                          <div className="sm:text-right font-mono text-[11px] text-[#4F4557]">
                            <span>{med.frequency}</span>
                            {med.duration && <span className="ml-2">· {med.duration}</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {savedDocId && savedType === 'report' && scannedRep && (
        <div className="space-y-4">
          <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-white">
                  Lab Report Automatically Scanned & Saved
                </div>
                <p className="text-xs text-[#F4EEE0]/80 mt-0.5">
                  Saved {scannedRep.items.length} parameter(s) to Documents & Reports and updated your Health History.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {savedDoc?.hasOriginalFile && (
                <button
                  type="button"
                  onClick={() => {
                    setViewerInitialTab('original');
                    setViewerOpen(true);
                  }}
                  className="px-3 py-2 rounded-lg bg-[#F4EEE0] text-[#393646] hover:bg-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open Original Document</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActivePatientTab('health_summary')}
                className="px-3 py-2 rounded-lg bg-[#4F4557] text-[#F4EEE0] hover:bg-[#6D5D6E] text-xs font-semibold flex items-center gap-1.5"
              >
                <span>Health Summary</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#6D5D6E]/30 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#6D5D6E]/20 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#6D5D6E]">
                  Extracted Lab Report Record
                </span>
                <h3 className="font-bold text-base text-[#393646]">{scannedRep.title}</h3>
              </div>
              {isEditing ? (
                <button
                  type="button"
                  onClick={handleSaveReportEdits}
                  className="px-3 py-1.5 rounded-lg bg-[#393646] text-[#F4EEE0] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#F4EEE0] border border-[#6D5D6E]/30 text-[#393646] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Extracted Values</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Laboratory / Facility</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={scannedRep.labName}
                    onChange={(e) => setScannedRep({ ...scannedRep, labName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="font-semibold text-[#393646]">{scannedRep.labName}</div>
                )}
              </div>
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Report Date</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={scannedRep.reportDate}
                    onChange={(e) => setScannedRep({ ...scannedRep, reportDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="font-mono text-[#393646]">{scannedRep.reportDate}</div>
                )}
              </div>
            </div>

            {scannedRep.summary && (
              <div className="p-3 rounded-lg bg-[#F4EEE0]/40 border border-[#6D5D6E]/15 text-xs text-[#393646]">
                <strong className="block text-[#4F4557] mb-0.5">Report Summary:</strong>
                {scannedRep.summary}
              </div>
            )}

            <div className="overflow-x-auto border border-[#6D5D6E]/20 rounded-xl">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#4F4557] text-[#F4EEE0] text-left font-mono text-[10px] uppercase">
                    <th className="py-2.5 px-3">Parameter</th>
                    <th className="py-2.5 px-3">Value</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3">Reference Range</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#6D5D6E]/15">
                  {scannedRep.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-[#F4EEE0]/30">
                      <td className="p-2.5 font-semibold text-[#393646]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => {
                              const next = [...scannedRep.items];
                              next[idx] = { ...item, name: e.target.value };
                              setScannedRep({ ...scannedRep, items: next });
                            }}
                            className="w-full px-2 py-1 border border-[#6D5D6E]/30 rounded"
                          />
                        ) : (
                          item.name
                        )}
                      </td>
                      <td className="p-2.5 font-mono">
                        {isEditing ? (
                          <input
                            type="text"
                            value={item.value}
                            onChange={(e) => {
                              const next = [...scannedRep.items];
                              next[idx] = { ...item, value: e.target.value };
                              setScannedRep({ ...scannedRep, items: next });
                            }}
                            className="w-24 px-2 py-1 border border-[#6D5D6E]/30 rounded"
                          />
                        ) : (
                          item.value
                        )}
                      </td>
                      <td className="p-2.5 font-mono text-[#6D5D6E]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={item.unit}
                            onChange={(e) => {
                              const next = [...scannedRep.items];
                              next[idx] = { ...item, unit: e.target.value };
                              setScannedRep({ ...scannedRep, items: next });
                            }}
                            className="w-20 px-2 py-1 border border-[#6D5D6E]/30 rounded"
                          />
                        ) : (
                          item.unit || '—'
                        )}
                      </td>
                      <td className="p-2.5 font-mono text-[#6D5D6E]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={item.referenceRange}
                            onChange={(e) => {
                              const next = [...scannedRep.items];
                              next[idx] = { ...item, referenceRange: e.target.value };
                              setScannedRep({ ...scannedRep, items: next });
                            }}
                            className="w-28 px-2 py-1 border border-[#6D5D6E]/30 rounded"
                          />
                        ) : (
                          item.referenceRange || '—'
                        )}
                      </td>
                      <td className="p-2.5 text-right">
                        {isEditing ? (
                          <select
                            value={item.status}
                            onChange={(e) => {
                              const next = [...scannedRep.items];
                              next[idx] = {
                                ...item,
                                status: e.target.value as 'Normal' | 'Borderline' | 'Abnormal',
                              };
                              setScannedRep({ ...scannedRep, items: next });
                            }}
                            className="px-2 py-1 border border-[#6D5D6E]/30 rounded text-xs"
                          >
                            <option value="Normal">Normal</option>
                            <option value="Borderline">Borderline</option>
                            <option value="Abnormal">Abnormal</option>
                          </select>
                        ) : (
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
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="p-3 rounded-lg bg-[#F4EEE0]/50 border border-[#6D5D6E]/20 text-[11px] text-[#6D5D6E] flex items-center gap-2">
        <FileText className="w-4 h-4 shrink-0 text-[#4F4557]" />
        <span>
          Extracted clinical fields are AI-assisted. Always inspect the original uploaded document when verifying
          specific dosages or reference intervals.
        </span>
      </div>
    </div>
  );
};
