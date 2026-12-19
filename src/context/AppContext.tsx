import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import {
  Role,
  UserAccount,
  Medication,
  PrescriptionRecord,
  Appointment,
  LabRequest,
  ClinicalDocument,
  NotificationItem,
  AuditEntry,
  HealthMetric,
  ToastMessage,
  LabTestItem,
  ScannedPrescriptionPayload,
  ScannedReportPayload,
} from '../types';
import { saveOriginalFile } from '../utils/fileStore';

interface AppState {
  currentUserId: string | null;
  selectedPatientUsername: string | null;
  accounts: UserAccount[];
  medications: Medication[];
  prescriptions: PrescriptionRecord[];
  appointments: Appointment[];
  labRequests: LabRequest[];
  documents: ClinicalDocument[];
  notifications: NotificationItem[];
  auditLogs: AuditEntry[];
  healthMetrics: HealthMetric[];
  activePatientTab: string;
  activeDoctorTab: string;
  activeLabTab: string;
}

interface RegisterInput {
  role: Role;
  username: string;
  password: string;
  name: string;
  email: string;
  phone: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  city?: string;
  specialty?: string;
  doctorId?: string;
  hospital?: string;
  labId?: string;
  location?: string;
}

interface AppContextType extends AppState {
  currentUser: UserAccount | null;
  selectedPatientAccount: UserAccount | null;
  registerAccount: (input: RegisterInput) => { ok: boolean; error?: string };
  loginAccount: (role: Role, identifier: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  updateCurrentUserProfile: (updated: Partial<UserAccount>) => void;
  selectPatientForDoctor: (patientUsername: string) => void;
  bookAppointment: (input: {
    doctorUsername: string;
    date: string;
    timeSlot: string;
    consultationType: 'In-Person' | 'Teleconsultation';
    reason: string;
  }) => void;
  updateAppointmentStatus: (appointmentId: string, status: Appointment['status']) => void;
  sendLabTestSchedule: (input: {
    patientUsername: string;
    labUsername: string;
    tests: string[];
    preferredSchedule: string;
    collectionMode: 'Home Collection' | 'Lab Walk-In';
    notes?: string;
    doctorUsername?: string;
    doctorName?: string;
  }) => void;
  createPrescription: (
    patientUsername: string,
    meds: Array<{ name: string; dosage: string; frequency: string; duration: string; instructions: string }>,
    clinicalNotes: string,
    requestLab: boolean,
    labUsername: string,
    selectedTests: string[],
    preferredSchedule?: string
  ) => void;
  scheduleLabTiming: (requestId: string, slot: string) => void;
  patientAcceptLabTiming: (requestId: string) => void;
  patientRequestReschedule: (requestId: string) => void;
  submitAndDispatchLabReport: (input: {
    requestId?: string;
    patientUsername: string;
    doctorUsername?: string;
    testsSummary: string[];
    results: LabTestItem[];
    technicianNotes: string;
    originalFile?: { dataUrl: string; fileName: string; mimeType: string; fileSize: string };
  }) => Promise<void>;
  patientAcceptLabReport: (requestId: string) => void;
  saveScannedPrescription: (input: {
    scanned: ScannedPrescriptionPayload;
    originalFile: { dataUrl: string; fileName: string; mimeType: string; fileSize: string };
  }) => Promise<{ documentId: string; prescriptionId: string }>;
  updateScannedPrescription: (
    documentId: string,
    prescriptionId: string,
    updated: ScannedPrescriptionPayload
  ) => void;
  saveScannedReport: (input: {
    scanned: ScannedReportPayload;
    originalFile: { dataUrl: string; fileName: string; mimeType: string; fileSize: string };
  }) => Promise<{ documentId: string; metricId: string }>;
  updateScannedReport: (
    documentId: string,
    metricId: string,
    updated: ScannedReportPayload
  ) => void;
  markNotificationRead: (id: string) => void;
  setActivePatientTab: (tab: string) => void;
  setActiveDoctorTab: (tab: string) => void;
  setActiveLabTab: (tab: string) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  toasts: ToastMessage[];
}

const STORAGE_KEY = 'intellimed_db_v1';

const EMPTY_STATE: AppState = {
  currentUserId: null,
  selectedPatientUsername: null,
  accounts: [],
  medications: [],
  prescriptions: [],
  appointments: [],
  labRequests: [],
  documents: [],
  notifications: [],
  auditLogs: [],
  healthMetrics: [],
  activePatientTab: 'notifications',
  activeDoctorTab: 'notifications',
  activeLabTab: 'notifications',
};

function getInitialState(): AppState {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...EMPTY_STATE,
          ...parsed,
          currentUserId: null, // Always boot into Login screen
        };
      }
    } catch {
      // Fallback to clean empty baseline
    }
  }
  return EMPTY_STATE;
}

function parseNumericFromItems(
  items: Array<{ name: string; value: string; unit?: string; ref?: string; status?: string }>
): Partial<HealthMetric> {
  const vitals: Partial<HealthMetric> = {};
  for (const item of items) {
    const label = item.name.toLowerCase();
    const raw = item.value.replace(/,/g, '');
    const numMatch = raw.match(/[\d.]+/);
    const numVal = numMatch ? parseFloat(numMatch[0]) : NaN;

    if (label.includes('blood pressure') || label === 'bp') {
      const bpMatch = raw.match(/(\d+)\s*\/\s*(\d+)/);
      if (bpMatch) {
        vitals.bpSystolic = Number(bpMatch[1]);
        vitals.bpDiastolic = Number(bpMatch[2]);
      }
    } else if (!Number.isNaN(numVal)) {
      if (label.includes('hba1c') || label.includes('glycated')) {
        vitals.hba1c = numVal;
      } else if (label.includes('hemoglobin') || label === 'hb') {
        vitals.hemoglobin = numVal;
      } else if (label.includes('wbc') || label.includes('leukocyte') || label.includes('white blood')) {
        vitals.wbc = numVal;
      } else if (label.includes('platelet')) {
        vitals.platelets = numVal;
      } else if (label.includes('glucose') || label.includes('fbs') || label.includes('sugar')) {
        vitals.fastingGlucose = numVal;
      }
    }
  }
  return vitals;
}

const AppContext = createContext<AppContextType | null>(null);

const PERSISTED_KEYS = [
  'accounts',
  'medications',
  'prescriptions',
  'appointments',
  'labRequests',
  'documents',
  'notifications',
  'auditLogs',
  'healthMetrics',
] as const;

type PersistedKey = (typeof PERSISTED_KEYS)[number];

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(getInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const dbEnabledRef = useRef(false);
  const dbHydratedRef = useRef(false);
  const lastSyncedRef = useRef<Partial<Record<PersistedKey, unknown>>>({});
  const syncTimerRef = useRef<number | null>(null);

  // Hydrate persisted collections from PostgreSQL when configured in .env
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/state');
        if (!res.ok) {
          dbEnabledRef.current = false;
          dbHydratedRef.current = true;
          return;
        }
        const json = (await res.json()) as { ok?: boolean; data?: Partial<AppState> };
        if (cancelled || !json?.ok || !json.data) {
          dbHydratedRef.current = true;
          return;
        }

        const remote = json.data;
        const nextSynced: Partial<Record<PersistedKey, unknown>> = {};
        for (const key of PERSISTED_KEYS) {
          if (Array.isArray(remote[key])) {
            nextSynced[key] = remote[key];
          }
        }
        lastSyncedRef.current = nextSynced;
        dbEnabledRef.current = true;
        dbHydratedRef.current = true;

        setState((prev) => ({
          ...prev,
          ...(Array.isArray(remote.accounts) ? { accounts: remote.accounts } : {}),
          ...(Array.isArray(remote.medications) ? { medications: remote.medications } : {}),
          ...(Array.isArray(remote.prescriptions) ? { prescriptions: remote.prescriptions } : {}),
          ...(Array.isArray(remote.appointments) ? { appointments: remote.appointments } : {}),
          ...(Array.isArray(remote.labRequests) ? { labRequests: remote.labRequests } : {}),
          ...(Array.isArray(remote.documents) ? { documents: remote.documents } : {}),
          ...(Array.isArray(remote.notifications) ? { notifications: remote.notifications } : {}),
          ...(Array.isArray(remote.auditLogs) ? { auditLogs: remote.auditLogs } : {}),
          ...(Array.isArray(remote.healthMetrics) ? { healthMetrics: remote.healthMetrics } : {}),
        }));
      } catch {
        dbEnabledRef.current = false;
        dbHydratedRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues for metadata
    }

    if (!dbHydratedRef.current || !dbEnabledRef.current) return;

    const changedPayload: Partial<Record<PersistedKey, unknown>> = {};
    let hasChanges = false;
    for (const key of PERSISTED_KEYS) {
      if (state[key] !== lastSyncedRef.current[key]) {
        changedPayload[key] = state[key];
        hasChanges = true;
      }
    }
    if (!hasChanges) return;

    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }

    syncTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changedPayload),
        });
        if (res.ok) {
          lastSyncedRef.current = {
            ...lastSyncedRef.current,
            ...changedPayload,
          };
        }
      } catch {
        // Keep localStorage copy; next state change will retry sync
      }
    }, 250);
  }, [state]);

  const currentUser = state.accounts.find((a) => a.id === state.currentUserId) || null;
  const selectedPatientAccount =
    state.selectedPatientUsername
      ? state.accounts.find(
          (a) =>
            a.role === 'patient' &&
            a.username.toLowerCase() === state.selectedPatientUsername?.toLowerCase()
        ) || null
      : null;

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const makeAuditEntry = (
    role: Role,
    actorUsername: string,
    actorName: string,
    action: string,
    securityStatus: AuditEntry['securityStatus'],
    details?: string
  ): AuditEntry => ({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    role,
    actorUsername,
    actorName,
    action,
    securityStatus,
    details,
  });

  const registerAccount = (input: RegisterInput): { ok: boolean; error?: string } => {
    const cleanUsername = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();

    if (!cleanUsername || !input.password.trim() || !input.name.trim()) {
      return { ok: false, error: 'Name, username, and password are required.' };
    }

    const exists = state.accounts.some(
      (a) =>
        a.username.toLowerCase() === cleanUsername ||
        (cleanEmail && a.email.toLowerCase() === cleanEmail)
    );
    if (exists) {
      return { ok: false, error: 'An account with this username or email already exists.' };
    }

    const newAccount: UserAccount = {
      id: `usr-${Date.now()}`,
      role: input.role,
      username: cleanUsername,
      password: input.password,
      name: input.name.trim(),
      email: cleanEmail || `${cleanUsername}@intellimed.local`,
      phone: input.phone.trim(),
      dob: input.dob?.trim(),
      gender: input.gender?.trim(),
      bloodGroup: input.bloodGroup?.trim(),
      city: input.city?.trim(),
      specialty: input.specialty?.trim(),
      doctorId: input.doctorId?.trim() || (input.role === 'doctor' ? `DOC-${cleanUsername.toUpperCase()}` : undefined),
      hospital: input.hospital?.trim(),
      labId: input.labId?.trim() || (input.role === 'laboratory' ? `LAB-${cleanUsername.toUpperCase()}` : undefined),
      location: input.location?.trim(),
    };

    const audit = makeAuditEntry(
      input.role,
      cleanUsername,
      newAccount.name,
      `Registered ${input.role} account (@${cleanUsername}) and signed in`,
      'Authorized'
    );

    setState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAccount],
      currentUserId: newAccount.id,
      activePatientTab: 'notifications',
      activeDoctorTab: 'notifications',
      activeLabTab: 'notifications',
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: `Welcome, ${newAccount.name}`,
      description: `Account @${cleanUsername} created and signed in.`,
      type: 'success',
    });

    return { ok: true };
  };

  const loginAccount = (role: Role, identifier: string, password: string): { ok: boolean; error?: string } => {
    const cleanId = identifier.trim().toLowerCase();
    const matched = state.accounts.find(
      (a) =>
        a.role === role &&
        (a.username.toLowerCase() === cleanId || a.email.toLowerCase() === cleanId)
    );

    if (!matched) {
      return {
        ok: false,
        error: `No ${role} account found for "${identifier}". Switch to Register Account to create one.`,
      };
    }

    if (matched.password !== password) {
      return { ok: false, error: 'Incorrect password.' };
    }

    const audit = makeAuditEntry(
      role,
      matched.username,
      matched.name,
      `Signed into ${role.toUpperCase()} portal`,
      'Authorized'
    );

    setState((prev) => ({
      ...prev,
      currentUserId: matched.id,
      activePatientTab: 'notifications',
      activeDoctorTab: 'notifications',
      activeLabTab: 'notifications',
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: `Signed in as ${matched.name}`,
      description: `@${matched.username} • Routed to notifications.`,
      type: 'info',
    });

    return { ok: true };
  };

  const logout = () => {
    setState((prev) => ({
      ...prev,
      currentUserId: null,
      selectedPatientUsername: null,
    }));
  };

  const updateCurrentUserProfile = (updated: Partial<UserAccount>) => {
    if (!currentUser) return;
    const audit = makeAuditEntry(
      currentUser.role,
      currentUser.username,
      currentUser.name,
      'Updated profile details',
      'Signed'
    );
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === currentUser.id ? { ...a, ...updated } : a)),
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({
      title: 'Profile Saved',
      description: 'Your account details have been updated.',
      type: 'success',
    });
  };

  const selectPatientForDoctor = (patientUsername: string) => {
    const clean = patientUsername.trim().toLowerCase();
    if (!clean) return;
    const audit = currentUser
      ? makeAuditEntry(
          'doctor',
          currentUser.username,
          currentUser.name,
          `Opened clinical record for patient @${clean}`,
          'Authorized'
        )
      : null;

    setState((prev) => ({
      ...prev,
      selectedPatientUsername: clean,
      auditLogs: audit ? [audit, ...prev.auditLogs] : prev.auditLogs,
    }));
  };

  const bookAppointment = (input: {
    doctorUsername: string;
    date: string;
    timeSlot: string;
    consultationType: 'In-Person' | 'Teleconsultation';
    reason: string;
  }) => {
    if (!currentUser) return;
    const cleanDoc = input.doctorUsername.trim().toLowerCase();
    const docAcc = state.accounts.find((a) => a.role === 'doctor' && a.username.toLowerCase() === cleanDoc);
    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const newAppt: Appointment = {
      id: `appt-${Date.now()}`,
      patientUsername: currentUser.username,
      patientName: currentUser.name,
      doctorUsername: cleanDoc,
      doctorName: docAcc?.name,
      date: input.date,
      timeSlot: input.timeSlot,
      consultationType: input.consultationType,
      reason: input.reason.trim(),
      status: 'Requested',
      createdAt: nowStr,
    };

    const docNotif: NotificationItem = {
      id: `notif-doc-appt-${Date.now()}`,
      role: 'doctor',
      recipientUsername: cleanDoc,
      title: `New Appointment Request from ${currentUser.name} (@${currentUser.username})`,
      message: `${input.consultationType} consultation requested for ${input.date} at ${input.timeSlot}. Reason: ${input.reason}`,
      timestamp: nowStr,
      type: 'appointment',
      read: false,
      actionRequired: true,
      actionType: 'view_appointments',
      referenceId: newAppt.id,
    };

    const audit = makeAuditEntry(
      'patient',
      currentUser.username,
      currentUser.name,
      `Booked ${input.consultationType} appointment with doctor @${cleanDoc} for ${input.date} (${input.timeSlot})`,
      'Scheduled'
    );

    setState((prev) => ({
      ...prev,
      appointments: [newAppt, ...prev.appointments],
      notifications: [docNotif, ...prev.notifications],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Appointment Booked',
      description: `Request sent to doctor @${cleanDoc} for ${input.date} at ${input.timeSlot}.`,
      type: 'success',
    });
  };

  const updateAppointmentStatus = (appointmentId: string, status: Appointment['status']) => {
    const appt = state.appointments.find((a) => a.id === appointmentId);
    if (!appt || !currentUser) return;

    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const patNotif: NotificationItem = {
      id: `notif-pat-appt-${Date.now()}`,
      role: 'patient',
      recipientUsername: appt.patientUsername,
      title: `Appointment ${status} by ${currentUser.name}`,
      message: `Your consultation on ${appt.date} at ${appt.timeSlot} with @${appt.doctorUsername} is now ${status}.`,
      timestamp: nowStr,
      type: 'appointment',
      read: false,
      actionType: 'view_appointments',
      referenceId: appt.id,
    };

    const audit = makeAuditEntry(
      currentUser.role,
      currentUser.username,
      currentUser.name,
      `Updated appointment (${appt.id}) status to ${status}`,
      'Completed'
    );

    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === appointmentId ? { ...a, status } : a)),
      notifications: [patNotif, ...prev.notifications],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: `Appointment ${status}`,
      description: `Patient @${appt.patientUsername} has been notified.`,
      type: 'success',
    });
  };

  const sendLabTestSchedule = (input: {
    patientUsername: string;
    labUsername: string;
    tests: string[];
    preferredSchedule: string;
    collectionMode: 'Home Collection' | 'Lab Walk-In';
    notes?: string;
    doctorUsername?: string;
    doctorName?: string;
  }) => {
    if (!currentUser) return;
    const cleanPatient = input.patientUsername.trim().toLowerCase();
    const cleanLab = input.labUsername.trim().toLowerCase();
    const patAcc = state.accounts.find((a) => a.role === 'patient' && a.username.toLowerCase() === cleanPatient);
    const labAcc = state.accounts.find((a) => a.role === 'laboratory' && a.username.toLowerCase() === cleanLab);

    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const newReq: LabRequest = {
      id: `req-${Date.now()}`,
      patientUsername: cleanPatient,
      patientName: patAcc?.name || cleanPatient,
      doctorUsername: input.doctorUsername,
      doctorName: input.doctorName,
      labUsername: cleanLab,
      labName: labAcc?.name || cleanLab,
      tests: input.tests,
      preferredSchedule: input.preferredSchedule,
      collectionMode: input.collectionMode,
      requestDate: nowStr,
      status: 'Pending Scheduling',
      technicianNotes: input.notes,
    };

    const labNotif: NotificationItem = {
      id: `notif-lab-sched-${Date.now()}`,
      role: 'laboratory',
      recipientUsername: cleanLab,
      title: `New Test Schedule Received for @${cleanPatient}`,
      message: `Tests: ${input.tests.join(', ')} • Preferred schedule: ${input.preferredSchedule} (${input.collectionMode}).`,
      timestamp: nowStr,
      type: 'lab_request',
      read: false,
      actionRequired: true,
      actionType: 'schedule_lab',
      referenceId: newReq.id,
    };

    const extraNotifs: NotificationItem[] = [labNotif];
    if (currentUser.role === 'doctor') {
      extraNotifs.push({
        id: `notif-pat-labreq-${Date.now()}`,
        role: 'patient',
        recipientUsername: cleanPatient,
        title: `Lab Test Schedule Sent to @${cleanLab}`,
        message: `${currentUser.name} scheduled ${input.tests.join(', ')} with @${cleanLab} (${input.preferredSchedule}).`,
        timestamp: nowStr,
        type: 'lab_request',
        read: false,
        actionType: 'view_schedule',
        referenceId: newReq.id,
      });
    }

    const audit = makeAuditEntry(
      currentUser.role,
      currentUser.username,
      currentUser.name,
      `Sent lab test schedule to @${cleanLab} for patient @${cleanPatient} (${input.tests.join(', ')})`,
      'Scheduled'
    );

    setState((prev) => ({
      ...prev,
      labRequests: [newReq, ...prev.labRequests],
      notifications: [...extraNotifs, ...prev.notifications],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Test Schedule Sent to Lab',
      description: `Transmitted to laboratory @${cleanLab} for @${cleanPatient}.`,
      type: 'success',
    });
  };

  const createPrescription = (
    patientUsername: string,
    meds: Array<{ name: string; dosage: string; frequency: string; duration: string; instructions: string }>,
    clinicalNotes: string,
    requestLab: boolean,
    labUsername: string,
    selectedTests: string[],
    preferredSchedule?: string
  ) => {
    if (!currentUser) return;
    const cleanPatient = patientUsername.trim().toLowerCase();
    const cleanLab = labUsername.trim().toLowerCase();
    const patAcc = state.accounts.find((a) => a.role === 'patient' && a.username.toLowerCase() === cleanPatient);
    const labAcc = state.accounts.find((a) => a.role === 'laboratory' && a.username.toLowerCase() === cleanLab);

    const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const docId = `doc-rx-${Date.now()}`;

    const newMeds: Medication[] = meds.map((m, idx) => ({
      id: `med-${Date.now()}-${idx}`,
      patientUsername: cleanPatient,
      name: m.name,
      dosage: m.dosage,
      frequency: m.frequency,
      duration: m.duration,
      instructions: m.instructions,
      prescribedBy: `${currentUser.name} (@${currentUser.username})`,
      prescribedDate: dateStr,
      status: 'active',
      sourceDocumentId: docId,
    }));

    const newRxRecord: PrescriptionRecord = {
      id: `rx-${Date.now()}`,
      patientUsername: cleanPatient,
      title: `Consultation Prescription — ${dateStr}`,
      doctorName: currentUser.name,
      doctorUsername: currentUser.username,
      date: dateStr,
      notes: clinicalNotes,
      medications: newMeds,
      source: 'Doctor Portal',
      documentId: docId,
      status: 'Active',
    };

    const newDocRecord: ClinicalDocument = {
      id: docId,
      patientUsername: cleanPatient,
      title: `Physician Prescription — ${dateStr}`,
      type: 'Prescription',
      category: 'Medication',
      date: dateStr,
      source: `Doctor Portal (@${currentUser.username})`,
      doctorOrLab: `${currentUser.name} (@${currentUser.username})`,
      status: 'Verified',
      details: {
        summary: `Prescription issued by ${currentUser.name}.${clinicalNotes ? ` Notes: ${clinicalNotes}` : ''}`,
        medications: newMeds,
        notes: clinicalNotes,
      },
    };

    let newLabRequest: LabRequest | null = null;
    const newNotifs: NotificationItem[] = [
      {
        id: `notif-p-rx-${Date.now()}`,
        role: 'patient',
        recipientUsername: cleanPatient,
        title: `${currentUser.name} issued a prescription`,
        message: `${newMeds.length} medication(s) prescribed.${requestLab && cleanLab ? ` Lab order sent to @${cleanLab}.` : ''}`,
        timestamp: `${dateStr}, ${timeStr}`,
        type: 'prescription',
        read: false,
        actionRequired: true,
        actionType: 'view_prescription',
      },
    ];

    if (requestLab && selectedTests.length > 0 && cleanLab) {
      newLabRequest = {
        id: `req-${Date.now()}`,
        patientUsername: cleanPatient,
        patientName: patAcc?.name || cleanPatient,
        doctorUsername: currentUser.username,
        doctorName: currentUser.name,
        labUsername: cleanLab,
        labName: labAcc?.name || cleanLab,
        tests: selectedTests,
        preferredSchedule: preferredSchedule || 'Flexible',
        collectionMode: 'Lab Walk-In',
        requestDate: `${dateStr}, ${timeStr}`,
        status: 'Pending Scheduling',
        technicianNotes: clinicalNotes,
      };

      newNotifs.push({
        id: `notif-l-req-${Date.now()}`,
        role: 'laboratory',
        recipientUsername: cleanLab,
        title: `New Lab Test Schedule from @${currentUser.username}`,
        message: `Ordered for @${cleanPatient}: ${selectedTests.join(', ')}.${preferredSchedule ? ` Preferred: ${preferredSchedule}` : ''}`,
        timestamp: `${dateStr}, ${timeStr}`,
        type: 'lab_request',
        read: false,
        actionRequired: true,
        actionType: 'schedule_lab',
        referenceId: newLabRequest.id,
      });
    }

    const audit = makeAuditEntry(
      'doctor',
      currentUser.username,
      currentUser.name,
      `Issued prescription for @${cleanPatient} (${newMeds.length} item(s))${newLabRequest ? ` & sent test schedule to @${cleanLab}` : ''}`,
      'Authorized'
    );

    setState((prev) => ({
      ...prev,
      medications: [...newMeds, ...prev.medications],
      prescriptions: [newRxRecord, ...prev.prescriptions],
      documents: [newDocRecord, ...prev.documents],
      labRequests: newLabRequest ? [newLabRequest, ...prev.labRequests] : prev.labRequests,
      notifications: [...newNotifs, ...prev.notifications],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Prescription Saved',
      description: `Synced to @${cleanPatient}${newLabRequest ? ` and test schedule sent to @${cleanLab}` : ''}.`,
      type: 'success',
    });
  };

  const scheduleLabTiming = (requestId: string, slot: string) => {
    if (!currentUser) return;
    const targetReq = state.labRequests.find((r) => r.id === requestId);
    if (!targetReq) return;

    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const notif: NotificationItem = {
      id: `notif-p-slot-${Date.now()}`,
      role: 'patient',
      recipientUsername: targetReq.patientUsername,
      title: `Lab Sample Collection Timing Offered by @${currentUser.username}`,
      message: `${currentUser.name} proposed sample collection slot: ${slot}. Review and confirm.`,
      timestamp: nowStr,
      type: 'lab_schedule',
      read: false,
      actionRequired: true,
      actionType: 'view_schedule',
      referenceId: requestId,
    };

    const audit = makeAuditEntry(
      'laboratory',
      currentUser.username,
      currentUser.name,
      `Offered collection slot (${slot}) to @${targetReq.patientUsername}`,
      'Scheduled'
    );

    setState((prev) => ({
      ...prev,
      labRequests: prev.labRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'Timing Offered', offeredTimeSlot: slot } : r
      ),
      notifications: [notif, ...prev.notifications],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Timing Offer Sent',
      description: `Proposed ${slot} to @${targetReq.patientUsername}.`,
      type: 'info',
    });
  };

  const patientAcceptLabTiming = (requestId: string) => {
    if (!currentUser) return;
    const targetReq = state.labRequests.find((r) => r.id === requestId);
    if (!targetReq) return;

    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const labNotif: NotificationItem = {
      id: `notif-l-conf-${Date.now()}`,
      role: 'laboratory',
      recipientUsername: targetReq.labUsername,
      title: `Sample Timing Confirmed by @${currentUser.username}`,
      message: `${currentUser.name} confirmed slot: ${targetReq.offeredTimeSlot}. Ready for sample collection & testing.`,
      timestamp: nowStr,
      type: 'lab_schedule',
      read: false,
    };

    const audit = makeAuditEntry(
      'patient',
      currentUser.username,
      currentUser.name,
      `Confirmed sample collection slot (${targetReq.offeredTimeSlot}) with @${targetReq.labUsername}`,
      'Signed'
    );

    setState((prev) => ({
      ...prev,
      labRequests: prev.labRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'Timing Confirmed' } : r
      ),
      notifications: [labNotif, ...prev.notifications],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Timing Confirmed',
      description: `Laboratory @${targetReq.labUsername} notified.`,
      type: 'success',
    });
  };

  const patientRequestReschedule = (requestId: string) => {
    const targetReq = state.labRequests.find((r) => r.id === requestId);
    if (!targetReq || !currentUser) return;

    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const labNotif: NotificationItem = {
      id: `notif-l-resched-${Date.now()}`,
      role: 'laboratory',
      recipientUsername: targetReq.labUsername,
      title: `Reschedule Requested by @${currentUser.username}`,
      message: `${currentUser.name} requested a new sample collection slot.`,
      timestamp: nowStr,
      type: 'lab_schedule',
      read: false,
      actionRequired: true,
      actionType: 'schedule_lab',
      referenceId: requestId,
    };

    setState((prev) => ({
      ...prev,
      labRequests: prev.labRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'Pending Scheduling', offeredTimeSlot: undefined } : r
      ),
      notifications: [labNotif, ...prev.notifications],
    }));

    addToast({
      title: 'Reschedule Requested',
      description: `Laboratory @${targetReq.labUsername} notified to offer another slot.`,
      type: 'info',
    });
  };

  const submitAndDispatchLabReport = async (input: {
    requestId?: string;
    patientUsername: string;
    doctorUsername?: string;
    testsSummary: string[];
    results: LabTestItem[];
    technicianNotes: string;
    originalFile?: { dataUrl: string; fileName: string; mimeType: string; fileSize: string };
  }) => {
    if (!currentUser) return;
    const cleanPatient = input.patientUsername.trim().toLowerCase();
    const patAcc = state.accounts.find((a) => a.role === 'patient' && a.username.toLowerCase() === cleanPatient);
    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const reqId = input.requestId || `req-${Date.now()}`;
    if (input.originalFile) {
      await saveOriginalFile(
        reqId,
        input.originalFile.dataUrl,
        input.originalFile.fileName,
        input.originalFile.mimeType
      );
    }

    const existingReq = state.labRequests.find((r) => r.id === reqId);

    const updatedOrNewReq: LabRequest = existingReq
      ? {
          ...existingReq,
          status: 'Dispatched',
          results: input.results,
          technicianNotes: input.technicianNotes,
          dispatchedDate: nowStr,
          originalFileName: input.originalFile?.fileName || existingReq.originalFileName,
          originalFileMimeType: input.originalFile?.mimeType || existingReq.originalFileMimeType,
          hasOriginalFile: Boolean(input.originalFile) || existingReq.hasOriginalFile,
        }
      : {
          id: reqId,
          patientUsername: cleanPatient,
          patientName: patAcc?.name || cleanPatient,
          doctorUsername: input.doctorUsername?.trim().toLowerCase() || undefined,
          labUsername: currentUser.username,
          labName: currentUser.name,
          tests: input.testsSummary.length > 0 ? input.testsSummary : input.results.map((r) => r.testName),
          requestDate: nowStr,
          status: 'Dispatched',
          results: input.results,
          technicianNotes: input.technicianNotes,
          dispatchedDate: nowStr,
          originalFileName: input.originalFile?.fileName,
          originalFileMimeType: input.originalFile?.mimeType,
          hasOriginalFile: Boolean(input.originalFile),
        };

    const patientNotif: NotificationItem = {
      id: `notif-p-rep-${Date.now()}`,
      role: 'patient',
      recipientUsername: cleanPatient,
      title: `Your laboratory report is ready for review`,
      message: `Dispatched by ${currentUser.name} (@${currentUser.username}). Review and accept into your Health Records.`,
      timestamp: nowStr,
      type: 'lab_report',
      read: false,
      actionRequired: true,
      actionType: 'review_report',
      referenceId: reqId,
    };

    const audit = makeAuditEntry(
      'laboratory',
      currentUser.username,
      currentUser.name,
      `Dispatched diagnostic report to @${cleanPatient}`,
      'Completed'
    );

    setState((prev) => ({
      ...prev,
      labRequests: existingReq
        ? prev.labRequests.map((r) => (r.id === reqId ? updatedOrNewReq : r))
        : [updatedOrNewReq, ...prev.labRequests],
      notifications: [patientNotif, ...prev.notifications],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Report Dispatched',
      description: `Transmitted to patient @${cleanPatient}.`,
      type: 'success',
    });
  };

  const patientAcceptLabReport = (requestId: string) => {
    if (!currentUser) return;
    const targetReq = state.labRequests.find((r) => r.id === requestId);
    if (!targetReq) return;

    const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const docId = targetReq.id; // Reuse reqId so originalFile stored under reqId is immediately linked!

    const items = (targetReq.results || []).map((r) => ({
      name: r.testName,
      value: r.unit ? `${r.resultValue} ${r.unit}` : r.resultValue,
      unit: r.unit,
      ref: r.referenceRange,
      status: r.status,
    }));

    const newDoc: ClinicalDocument = {
      id: docId,
      patientUsername: targetReq.patientUsername,
      title: `Diagnostic Report — ${targetReq.tests.join(', ')}`,
      type: 'Lab Report',
      category: 'Diagnostic',
      date: dateStr,
      source: `${targetReq.labName || targetReq.labUsername} (@${targetReq.labUsername})`,
      doctorOrLab: `${targetReq.labName || targetReq.labUsername} (@${targetReq.labUsername})`,
      status: 'Patient Accepted',
      originalFileName: targetReq.originalFileName,
      originalFileMimeType: targetReq.originalFileMimeType,
      hasOriginalFile: targetReq.hasOriginalFile,
      details: {
        summary: `Diagnostic results verified by @${targetReq.labUsername} and accepted by @${currentUser.username}.`,
        items,
        notes: targetReq.technicianNotes,
      },
    };

    const parsedVitals = parseNumericFromItems(items);
    const newMetric: HealthMetric = {
      id: `metric-${Date.now()}`,
      patientUsername: targetReq.patientUsername,
      date: dateStr,
      sourceTitle: newDoc.title,
      documentId: docId,
      ...parsedVitals,
      recordedItems: items,
    };

    const extraNotifs: NotificationItem[] = [];
    if (targetReq.doctorUsername) {
      extraNotifs.push({
        id: `notif-d-res-${Date.now()}`,
        role: 'doctor',
        recipientUsername: targetReq.doctorUsername,
        title: `Accepted Lab Report Available: @${targetReq.patientUsername}`,
        message: `${currentUser.name} accepted report for ${targetReq.tests.join(', ')}.`,
        timestamp: `${dateStr}, ${timeStr}`,
        type: 'lab_report',
        read: false,
        actionRequired: true,
        actionType: 'review_report',
        referenceId: docId,
      });
    }

    const audit = makeAuditEntry(
      'patient',
      currentUser.username,
      currentUser.name,
      `Accepted Lab Report (${targetReq.tests.join(', ')}) into Health Records`,
      'Signed'
    );

    setState((prev) => ({
      ...prev,
      labRequests: prev.labRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'Accepted by Patient' } : r
      ),
      documents: [newDoc, ...prev.documents],
      healthMetrics: [...prev.healthMetrics, newMetric],
      notifications: [
        ...extraNotifs,
        ...prev.notifications.map((n) => (n.referenceId === requestId ? { ...n, read: true } : n)),
      ],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Report Added to Health Records',
      description: 'Health summary and documents updated.',
      type: 'success',
    });
  };

  const saveScannedPrescription = async (input: {
    scanned: ScannedPrescriptionPayload;
    originalFile: { dataUrl: string; fileName: string; mimeType: string; fileSize: string };
  }): Promise<{ documentId: string; prescriptionId: string }> => {
    const ownerUsername = currentUser?.username || 'patient';
    const ownerName = currentUser?.name || 'Patient';
    const documentId = `doc-scan-rx-${Date.now()}`;
    const prescriptionId = `rx-scan-${Date.now()}`;
    const dateStr =
      input.scanned.prescribedDate ||
      new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    await saveOriginalFile(
      documentId,
      input.originalFile.dataUrl,
      input.originalFile.fileName,
      input.originalFile.mimeType
    );

    const derivedMeds: Medication[] = (input.scanned.medications || []).map((m, idx) => ({
      id: `med-scan-${Date.now()}-${idx}`,
      patientUsername: ownerUsername,
      name: m.name,
      dosage: m.dosage,
      frequency: m.frequency,
      duration: m.duration,
      instructions: m.instructions,
      prescribedBy: input.scanned.prescribedBy || 'Uploaded Prescription',
      prescribedDate: dateStr,
      status: 'active',
      sourceDocumentId: documentId,
    }));

    const newRxRecord: PrescriptionRecord = {
      id: prescriptionId,
      patientUsername: ownerUsername,
      title: input.scanned.title || `Scanned Prescription — ${dateStr}`,
      doctorName: input.scanned.prescribedBy || 'Unspecified Physician',
      date: dateStr,
      notes: input.scanned.diagnosisOrNotes || '',
      medications: derivedMeds,
      source: 'Uploaded Prescription',
      documentId,
      status: 'Active',
    };

    const newDoc: ClinicalDocument = {
      id: documentId,
      patientUsername: ownerUsername,
      title: input.scanned.title || input.originalFile.fileName,
      type: 'Uploaded Prescription',
      category: 'Medication',
      date: dateStr,
      source: 'Patient Upload (Auto-Scanned)',
      doctorOrLab: input.scanned.prescribedBy || 'External Physician',
      status: 'Scanned & Saved',
      fileSize: input.originalFile.fileSize,
      originalFileName: input.originalFile.fileName,
      originalFileMimeType: input.originalFile.mimeType,
      hasOriginalFile: true,
      details: {
        summary:
          input.scanned.diagnosisOrNotes ||
          `Derived ${derivedMeds.length} medication(s) automatically from uploaded prescription.`,
        medications: derivedMeds,
        notes: `Original file: ${input.originalFile.fileName}`,
      },
    };

    const audit = makeAuditEntry(
      'patient',
      ownerUsername,
      ownerName,
      `Uploaded & scanned prescription "${newDoc.title}" (${derivedMeds.length} medication(s) derived)`,
      'Verified'
    );

    setState((prev) => ({
      ...prev,
      medications: [...derivedMeds, ...prev.medications],
      prescriptions: [newRxRecord, ...prev.prescriptions],
      documents: [newDoc, ...prev.documents],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Prescription Scanned & Saved',
      description: `${derivedMeds.length} medicine(s) automatically added to Current Prescription & History.`,
      type: 'success',
    });

    return { documentId, prescriptionId };
  };

  const updateScannedPrescription = (
    documentId: string,
    prescriptionId: string,
    updated: ScannedPrescriptionPayload
  ) => {
    const ownerUsername = currentUser?.username || 'patient';
    const dateStr = updated.prescribedDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    const newMeds: Medication[] = updated.medications.map((m, idx) => ({
      id: `med-edit-${Date.now()}-${idx}`,
      patientUsername: ownerUsername,
      name: m.name,
      dosage: m.dosage,
      frequency: m.frequency,
      duration: m.duration,
      instructions: m.instructions,
      prescribedBy: updated.prescribedBy,
      prescribedDate: dateStr,
      status: 'active',
      sourceDocumentId: documentId,
    }));

    setState((prev) => ({
      ...prev,
      medications: [...newMeds, ...prev.medications.filter((m) => m.sourceDocumentId !== documentId)],
      prescriptions: prev.prescriptions.map((rx) =>
        rx.id === prescriptionId
          ? {
              ...rx,
              title: updated.title,
              doctorName: updated.prescribedBy,
              date: dateStr,
              notes: updated.diagnosisOrNotes,
              medications: newMeds,
            }
          : rx
      ),
      documents: prev.documents.map((d) =>
        d.id === documentId
          ? {
              ...d,
              title: updated.title,
              date: dateStr,
              doctorOrLab: updated.prescribedBy,
              details: {
                ...d.details,
                summary: updated.diagnosisOrNotes,
                medications: newMeds,
              },
            }
          : d
      ),
    }));

    addToast({
      title: 'Prescription Details Updated',
      description: 'Changes synced across Documents, Current Prescription, and Prescription History.',
      type: 'success',
    });
  };

  const saveScannedReport = async (input: {
    scanned: ScannedReportPayload;
    originalFile: { dataUrl: string; fileName: string; mimeType: string; fileSize: string };
  }): Promise<{ documentId: string; metricId: string }> => {
    const ownerUsername = currentUser?.username || 'patient';
    const ownerName = currentUser?.name || 'Patient';
    const documentId = `doc-scan-rep-${Date.now()}`;
    const metricId = `metric-scan-${Date.now()}`;
    const dateStr =
      input.scanned.reportDate ||
      new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    await saveOriginalFile(
      documentId,
      input.originalFile.dataUrl,
      input.originalFile.fileName,
      input.originalFile.mimeType
    );

    const formattedItems = (input.scanned.items || []).map((item) => ({
      name: item.name,
      value: item.unit ? `${item.value} ${item.unit}` : item.value,
      unit: item.unit,
      ref: item.referenceRange,
      status: item.status,
    }));

    const fallbackVitals = parseNumericFromItems(formattedItems);
    const mergedVitals = {
      ...fallbackVitals,
      ...(input.scanned.extractedVitals || {}),
    };

    const newMetric: HealthMetric = {
      id: metricId,
      patientUsername: ownerUsername,
      date: dateStr,
      sourceTitle: input.scanned.title || input.originalFile.fileName,
      documentId,
      ...mergedVitals,
      recordedItems: formattedItems,
    };

    const newDoc: ClinicalDocument = {
      id: documentId,
      patientUsername: ownerUsername,
      title: input.scanned.title || input.originalFile.fileName,
      type: 'Uploaded Report',
      category: 'Diagnostic',
      date: dateStr,
      source: 'Patient Upload (Auto-Scanned)',
      doctorOrLab: input.scanned.labName || 'External Laboratory',
      status: 'Scanned & Saved',
      fileSize: input.originalFile.fileSize,
      originalFileName: input.originalFile.fileName,
      originalFileMimeType: input.originalFile.mimeType,
      hasOriginalFile: true,
      details: {
        summary: input.scanned.summary || `Extracted ${formattedItems.length} diagnostic parameter(s) from uploaded lab report.`,
        items: formattedItems,
        notes: input.scanned.notes || `Original file: ${input.originalFile.fileName}`,
      },
    };

    const audit = makeAuditEntry(
      'patient',
      ownerUsername,
      ownerName,
      `Uploaded & scanned lab report "${newDoc.title}" (${formattedItems.length} parameter(s) saved to Health History)`,
      'Verified'
    );

    setState((prev) => ({
      ...prev,
      documents: [newDoc, ...prev.documents],
      healthMetrics: [...prev.healthMetrics, newMetric],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      title: 'Lab Report Scanned & Saved',
      description: 'Saved to Documents & Reports and updated your Health History.',
      type: 'success',
    });

    return { documentId, metricId };
  };

  const updateScannedReport = (
    documentId: string,
    metricId: string,
    updated: ScannedReportPayload
  ) => {
    const dateStr = updated.reportDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const formattedItems = updated.items.map((item) => ({
      name: item.name,
      value: item.unit ? `${item.value} ${item.unit}` : item.value,
      unit: item.unit,
      ref: item.referenceRange,
      status: item.status,
    }));
    const parsedVitals = { ...parseNumericFromItems(formattedItems), ...(updated.extractedVitals || {}) };

    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === documentId
          ? {
              ...d,
              title: updated.title,
              date: dateStr,
              doctorOrLab: updated.labName,
              details: {
                ...d.details,
                summary: updated.summary,
                items: formattedItems,
                notes: updated.notes,
              },
            }
          : d
      ),
      healthMetrics: prev.healthMetrics.map((m) =>
        m.id === metricId
          ? {
              ...m,
              date: dateStr,
              sourceTitle: updated.title,
              ...parsedVitals,
              recordedItems: formattedItems,
            }
          : m
      ),
    }));

    addToast({
      title: 'Report Details Updated',
      description: 'Updated across Documents & Health History.',
      type: 'success',
    });
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const setActivePatientTab = (tab: string) => {
    setState((prev) => ({ ...prev, activePatientTab: tab }));
  };

  const setActiveDoctorTab = (tab: string) => {
    setState((prev) => ({ ...prev, activeDoctorTab: tab }));
  };

  const setActiveLabTab = (tab: string) => {
    setState((prev) => ({ ...prev, activeLabTab: tab }));
  };

  return (
    <AppContext.Provider
      value={{
        ...state,
        currentUser,
        selectedPatientAccount,
        registerAccount,
        loginAccount,
        logout,
        updateCurrentUserProfile,
        selectPatientForDoctor,
        bookAppointment,
        updateAppointmentStatus,
        sendLabTestSchedule,
        createPrescription,
        scheduleLabTiming,
        patientAcceptLabTiming,
        patientRequestReschedule,
        submitAndDispatchLabReport,
        patientAcceptLabReport,
        saveScannedPrescription,
        updateScannedPrescription,
        saveScannedReport,
        updateScannedReport,
        markNotificationRead,
        setActivePatientTab,
        setActiveDoctorTab,
        setActiveLabTab,
        addToast,
        dismissToast,
        toasts,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
