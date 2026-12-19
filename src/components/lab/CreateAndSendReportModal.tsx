import React, { useEffect, useState } from 'react';
import { LabRequest, LabTestItem } from '../../types';
import { useApp } from '../../context/AppContext';
import { UsernameSearchInput } from '../common/UsernameSearchInput';
import {
  FilePlus,
  Plus,
  Trash2,
  X,
  Send,
  UploadCloud,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface CreateAndSendReportModalProps {
  isOpen: boolean;
  request: LabRequest | null;
  onClose: () => void;
}

export const CreateAndSendReportModal: React.FC<CreateAndSendReportModalProps> = ({
  isOpen,
  request,
  onClose,
}) => {
  const { submitAndDispatchLabReport, addToast } = useApp();

  const [patientUsername, setPatientUsername] = useState('');
  const [doctorUsername, setDoctorUsername] = useState('');
  const [rows, setRows] = useState<LabTestItem[]>([]);
  const [technicianNotes, setTechnicianNotes] = useState('');
  const [attachedFile, setAttachedFile] = useState<{
    dataUrl: string;
    fileName: string;
    mimeType: string;
    fileSize: string;
  } | null>(null);
  const [isScanningFile, setIsScanningFile] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPatientUsername(request?.patientUsername || '');
      setDoctorUsername(request?.doctorUsername || '');
      setTechnicianNotes(request?.technicianNotes || '');
      setAttachedFile(null);
      setScanError(null);
      if (request && request.tests.length > 0) {
        setRows(
          request.tests.map((testName, idx) => ({
            id: `res-${Date.now()}-${idx}`,
            testName,
            resultValue: '',
            unit: '',
            referenceRange: '',
            status: 'Normal',
          }))
        );
      } else {
        setRows([
          {
            id: `res-${Date.now()}`,
            testName: '',
            resultValue: '',
            unit: '',
            referenceRange: '',
            status: 'Normal',
          },
        ]);
      }
    }
  }, [isOpen, request]);

  if (!isOpen) return null;

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `res-${Date.now()}-${prev.length}`,
        testName: '',
        resultValue: '',
        unit: '',
        referenceRange: '',
        status: 'Normal',
      },
    ]);
  };

  const handleRemoveRow = (id: string) => {
    if (rows.length === 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleRowChange = (id: string, field: keyof LabTestItem, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setAttachedFile({
        dataUrl,
        fileName: file.name,
        mimeType: file.type,
        fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAutoScanAttachment = async () => {
    if (!attachedFile) return;
    const commaIdx = attachedFile.dataUrl.indexOf(',');
    const base64Data = commaIdx >= 0 ? attachedFile.dataUrl.slice(commaIdx + 1) : '';
    if (!base64Data) return;

    setIsScanningFile(true);
    setScanError(null);
    try {
      const res = await fetch('/api/scan-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentType: 'report',
          mimeType: attachedFile.mimeType,
          base64Data,
          fileName: attachedFile.fileName,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not scan attached report.');
      }

      const items = Array.isArray(payload.data?.items) ? payload.data.items : [];
      if (items.length > 0) {
        setRows(
          items.map(
            (
              item: {
                name: string;
                value: string;
                unit?: string;
                referenceRange?: string;
                status?: string;
              },
              idx: number
            ) => ({
              id: `scan-row-${Date.now()}-${idx}`,
              testName: item.name || '',
              resultValue: item.value || '',
              unit: item.unit || '',
              referenceRange: item.referenceRange || '',
              status:
                item.status === 'Abnormal' || item.status === 'Borderline' ? item.status : 'Normal',
            })
          )
        );
      }
      if (payload.data?.notes || payload.data?.summary) {
        setTechnicianNotes(payload.data.notes || payload.data.summary);
      }
      addToast({
        title: 'Attachment Scanned',
        description: `Populated ${items.length} parameter(s) from ${attachedFile.fileName}.`,
        type: 'success',
      });
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Scan failed.');
    } finally {
      setIsScanningFile(false);
    }
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const validRows = rows.filter((r) => r.testName.trim() !== '' && r.resultValue.trim() !== '');
    if (!patientUsername.trim() || (validRows.length === 0 && !attachedFile)) return;

    setIsSubmitting(true);
    try {
      await submitAndDispatchLabReport({
        requestId: request?.id,
        patientUsername: patientUsername.trim(),
        doctorUsername: doctorUsername.trim() || undefined,
        testsSummary:
          validRows.length > 0
            ? validRows.map((r) => r.testName.trim())
            : [attachedFile?.fileName || 'Laboratory Diagnostic Report'],
        results: validRows,
        technicianNotes: technicianNotes.trim(),
        originalFile: attachedFile || undefined,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#6D5D6E]/40 overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="bg-[#393646] text-[#F4EEE0] p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4F4557] flex items-center justify-center border border-[#6D5D6E]/50">
              <FilePlus className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Create &amp; Dispatch Laboratory Report</h3>
              <p className="text-[11px] text-[#F4EEE0]/70 font-mono">
                Enter diagnostic specimen parameters and/or attach an original PDF/image report.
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

        {/* Form Body */}
        <form onSubmit={handleDispatch} className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F4EEE0]/20 text-xs">
          {/* Recipient Selection */}
          <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UsernameSearchInput
              targetRole="patient"
              label="Search Recipient Patient Username *"
              placeholder="Search patient username..."
              required
              readOnly={Boolean(request)}
              value={patientUsername}
              onChange={setPatientUsername}
            />

            <UsernameSearchInput
              targetRole="doctor"
              label="Search Referring Doctor Username (Optional)"
              placeholder="Search doctor username..."
              value={doctorUsername}
              onChange={setDoctorUsername}
            />
          </div>

          {/* Original File Attachment + Optional AI Auto-Extract */}
          <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-[#393646]">Attach Original Report File (Optional)</h4>
                <p className="text-[11px] text-[#6D5D6E]">
                  Attached PDF or image stays viewable for the patient &amp; doctor alongside structured results.
                </p>
              </div>

              <label className="px-3.5 py-2 rounded-lg bg-[#F4EEE0] hover:bg-[#F4EEE0]/80 border border-[#6D5D6E]/30 text-[#393646] font-semibold cursor-pointer flex items-center gap-1.5 self-start">
                <UploadCloud className="w-4 h-4" />
                <span>{attachedFile ? 'Replace File' : 'Attach PDF / Image'}</span>
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileAttach}
                  className="hidden"
                />
              </label>
            </div>

            {attachedFile && (
              <div className="p-3 rounded-lg bg-[#F4EEE0]/50 border border-[#6D5D6E]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="font-mono text-[11px] text-[#393646]">
                  <strong>{attachedFile.fileName}</strong> ({attachedFile.fileSize})
                </div>
                <button
                  type="button"
                  disabled={isScanningFile}
                  onClick={handleAutoScanAttachment}
                  className="px-3 py-1.5 rounded-lg bg-[#4F4557] hover:bg-[#393646] text-[#F4EEE0] font-semibold flex items-center gap-1.5 self-start"
                >
                  {isScanningFile ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isScanningFile ? 'Scanning...' : 'Scan File to Populate Results'}</span>
                </button>
              </div>
            )}

            {scanError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{scanError}</span>
              </div>
            )}
          </div>

          {/* Specimen Result Rows */}
          <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25 space-y-3">
            <div className="flex items-center justify-between border-b border-[#6D5D6E]/15 pb-2">
              <h4 className="font-bold text-[#393646]">Measured Specimen Parameters</h4>
              <button
                type="button"
                onClick={handleAddRow}
                className="px-3 py-1.5 rounded-lg bg-[#4F4557] text-[#F4EEE0] font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Parameter</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {rows.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 sm:grid-cols-6 gap-2 p-3 rounded-lg bg-[#F4EEE0]/30 border border-[#6D5D6E]/15 items-center"
                >
                  <input
                    type="text"
                    placeholder="Test / Parameter"
                    value={row.testName}
                    onChange={(e) => handleRowChange(row.id, 'testName', e.target.value)}
                    className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Measured Value"
                    value={row.resultValue}
                    onChange={(e) => handleRowChange(row.id, 'resultValue', e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Unit"
                    value={row.unit}
                    onChange={(e) => handleRowChange(row.id, 'unit', e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Reference Range"
                    value={row.referenceRange}
                    onChange={(e) => handleRowChange(row.id, 'referenceRange', e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-[#6D5D6E]/30 bg-white font-mono"
                  />
                  <div className="flex items-center gap-1.5">
                    <select
                      value={row.status}
                      onChange={(e) => handleRowChange(row.id, 'status', e.target.value)}
                      className="w-full px-2 py-1.5 rounded border border-[#6D5D6E]/30 bg-white"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Borderline">Borderline</option>
                      <option value="Abnormal">Abnormal</option>
                    </select>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        className="p-1.5 text-rose-700 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#6D5D6E]/25">
            <label className="block font-semibold text-[#393646] mb-1">
              Pathologist / Technician Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Methodology, specimen observations, or clinical flags..."
              value={technicianNotes}
              onChange={(e) => setTechnicianNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#6D5D6E]/40 text-[#393646] hover:bg-white font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !patientUsername.trim()}
              className="px-5 py-2 rounded-lg bg-[#393646] hover:bg-[#4F4557] disabled:opacity-50 text-[#F4EEE0] font-bold flex items-center gap-1.5"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Dispatch Report to @{patientUsername || 'patient'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
