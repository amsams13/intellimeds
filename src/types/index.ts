export type Role = 'patient' | 'doctor' | 'laboratory';

export interface UserAccount {
  id: string;
  role: Role;
  username: string;
  password: string;
  name: string;
  email: string;
  phone: string;
  // Patient fields
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  city?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  allergies?: string[];
  // Doctor fields
  specialty?: string;
  doctorId?: string;
  hospital?: string;
  // Laboratory fields
  labId?: string;
  location?: string;
  accreditation?: string;
}

export interface Medication {
  id: string;
  patientUsername: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  prescribedBy: string;
  prescribedDate: string;
  status: 'active' | 'completed' | 'discontinued';
  sourceDocumentId?: string;
}

export interface PrescriptionRecord {
  id: string;
  patientUsername: string;
  title: string;
  doctorName: string;
  doctorUsername?: string;
  date: string;
  notes: string;
  medications: Medication[];
  source: 'Doctor Portal' | 'Uploaded Prescription';
  documentId?: string;
  status: 'Active' | 'Completed';
}

export interface Appointment {
  id: string;
  patientUsername: string;
  patientName: string;
  doctorUsername: string;
  doctorName?: string;
  date: string;
  timeSlot: string;
  consultationType: 'In-Person' | 'Teleconsultation';
  reason: string;
  status: 'Requested' | 'Confirmed' | 'Completed' | 'Cancelled';
  createdAt: string;
  notes?: string;
}

export interface LabTestItem {
  id: string;
  testName: string;
  resultValue: string;
  unit: string;
  referenceRange: string;
  status: 'Normal' | 'Borderline' | 'Abnormal';
}

export interface LabRequest {
  id: string;
  patientUsername: string;
  patientName: string;
  doctorUsername?: string;
  doctorName?: string;
  labUsername: string;
  labName?: string;
  tests: string[];
  preferredSchedule?: string;
  collectionMode?: 'Home Collection' | 'Lab Walk-In';
  requestDate: string;
  status:
    | 'Pending Scheduling'
    | 'Timing Offered'
    | 'Timing Confirmed'
    | 'Sample Collected'
    | 'Results Entered'
    | 'Dispatched'
    | 'Accepted by Patient';
  offeredTimeSlot?: string;
  results?: LabTestItem[];
  technicianNotes?: string;
  dispatchedDate?: string;
  originalFileName?: string;
  originalFileMimeType?: string;
  hasOriginalFile?: boolean;
}

export interface ClinicalDocument {
  id: string;
  patientUsername: string;
  title: string;
  type: 'Lab Report' | 'Prescription' | 'Uploaded Report' | 'Uploaded Prescription';
  category: 'Diagnostic' | 'Medication' | 'Consultation';
  date: string;
  source: string;
  doctorOrLab: string;
  status: 'Verified' | 'Patient Accepted' | 'Scanned & Saved';
  fileSize?: string;
  originalFileName?: string;
  originalFileMimeType?: string;
  hasOriginalFile?: boolean;
  details?: {
    summary?: string;
    items?: Array<{ name: string; value: string; unit?: string; ref?: string; status?: string }>;
    medications?: Medication[];
    notes?: string;
  };
}

export interface NotificationItem {
  id: string;
  role: Role;
  recipientUsername: string;
  title: string;
  message: string;
  timestamp: string;
  type:
    | 'prescription'
    | 'lab_request'
    | 'lab_schedule'
    | 'lab_report'
    | 'appointment'
    | 'document_scan';
  read: boolean;
  actionRequired?: boolean;
  actionType?:
    | 'review_report'
    | 'view_schedule'
    | 'view_prescription'
    | 'view_appointments'
    | 'schedule_lab'
    | 'view_documents';
  referenceId?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  role: Role;
  actorUsername: string;
  actorName: string;
  action: string;
  securityStatus: 'Authorized' | 'Completed' | 'Signed' | 'Verified' | 'Scheduled';
  details?: string;
}

export interface HealthMetric {
  id: string;
  patientUsername: string;
  date: string;
  sourceTitle?: string;
  documentId?: string;
  bpSystolic?: number;
  bpDiastolic?: number;
  hba1c?: number;
  hemoglobin?: number;
  wbc?: number;
  platelets?: number;
  fastingGlucose?: number;
  recordedItems?: Array<{
    name: string;
    value: string;
    unit?: string;
    ref?: string;
    status?: string;
  }>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description: string;
  type?: 'success' | 'info' | 'warning';
}

export interface ScannedPrescriptionPayload {
  title: string;
  prescribedBy: string;
  prescribedDate: string;
  diagnosisOrNotes: string;
  medications: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
  }>;
}

export interface ScannedReportPayload {
  title: string;
  labName: string;
  reportDate: string;
  summary: string;
  notes: string;
  items: Array<{
    name: string;
    value: string;
    unit: string;
    referenceRange: string;
    status: 'Normal' | 'Borderline' | 'Abnormal';
  }>;
  extractedVitals?: {
    bpSystolic?: number;
    bpDiastolic?: number;
    hba1c?: number;
    hemoglobin?: number;
    wbc?: number;
    platelets?: number;
    fastingGlucose?: number;
  };
}
