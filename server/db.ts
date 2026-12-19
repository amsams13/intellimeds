import pg, { type Pool, type PoolClient, type PoolConfig } from 'pg';
import type {
  Appointment,
  AuditEntry,
  ClinicalDocument,
  HealthMetric,
  LabRequest,
  Medication,
  NotificationItem,
  PrescriptionRecord,
  UserAccount,
} from '../src/types/index.ts';

const { Pool: PgPool } = pg;

export interface PersistedAppData {
  accounts: UserAccount[];
  medications: Medication[];
  prescriptions: PrescriptionRecord[];
  appointments: Appointment[];
  labRequests: LabRequest[];
  documents: ClinicalDocument[];
  notifications: NotificationItem[];
  auditLogs: AuditEntry[];
  healthMetrics: HealthMetric[];
}

export interface DatabaseStatus {
  configured: boolean;
  connected: boolean;
  host?: string;
  database?: string;
  ssl: boolean;
  error?: string;
  tableCounts?: Record<string, number>;
}

const PLACEHOLDER_URLS = new Set([
  '',
  'postgresql://USER:PASSWORD@HOST:5432/DATABASE',
  'postgres://USER:PASSWORD@HOST:5432/DATABASE',
  'postgresql://postgres:YOUR_PASSWORD@localhost:5432/intellimed',
]);

let pool: Pool | null = null;
let initialized = false;
let lastError: string | null = null;

function parseSslSetting(connectionString?: string): boolean | { rejectUnauthorized: boolean } {
  const explicit = process.env.DATABASE_SSL?.trim().toLowerCase();
  if (explicit === 'true' || explicit === '1' || explicit === 'require') {
    return { rejectUnauthorized: false };
  }
  if (explicit === 'false' || explicit === '0' || explicit === 'disable') {
    return false;
  }

  const pgSslMode = process.env.PGSSLMODE?.trim().toLowerCase();
  if (pgSslMode && pgSslMode !== 'disable') {
    return { rejectUnauthorized: false };
  }

  if (connectionString) {
    try {
      const parsed = new URL(connectionString);
      const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
      if (sslMode && sslMode !== 'disable') {
        return { rejectUnauthorized: false };
      }
      if (sslMode === 'disable') {
        return false;
      }
    } catch {
      // Ignore URL parse error; pg will surface a clear error on connect.
    }
  }

  return false;
}

function resolvePoolConfig(): { config: PoolConfig; host?: string; database?: string; ssl: boolean } | null {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (rawUrl && !PLACEHOLDER_URLS.has(rawUrl)) {
    const sslOption = parseSslSetting(rawUrl);
    let host: string | undefined;
    let database: string | undefined;
    let sanitizedUrl = rawUrl;

    try {
      const parsed = new URL(rawUrl);
      host = parsed.hostname;
      database = parsed.pathname.replace(/^\//, '') || undefined;
      if (sslOption && parsed.searchParams.has('sslmode')) {
        // Avoid pg sslmode conflict when explicit ssl option is provided
        parsed.searchParams.delete('sslmode');
        sanitizedUrl = parsed.toString();
      }
    } catch {
      // Let pg handle malformed URL reporting
    }

    return {
      config: {
        connectionString: sanitizedUrl,
        ssl: sslOption,
        max: Number(process.env.PG_POOL_MAX) || 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
      },
      host,
      database,
      ssl: Boolean(sslOption),
    };
  }

  const pgHost = process.env.PGHOST?.trim();
  const pgDatabase = process.env.PGDATABASE?.trim();
  const pgUser = process.env.PGUSER?.trim();

  if (pgHost && pgDatabase && pgUser) {
    const sslOption = parseSslSetting();
    return {
      config: {
        host: pgHost,
        port: Number(process.env.PGPORT) || 5432,
        database: pgDatabase,
        user: pgUser,
        password: process.env.PGPASSWORD ?? '',
        ssl: sslOption,
        max: Number(process.env.PG_POOL_MAX) || 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
      },
      host: pgHost,
      database: pgDatabase,
      ssl: Boolean(sslOption),
    };
  }

  return null;
}

export function isDatabaseConfigured(): boolean {
  return resolvePoolConfig() !== null;
}

export function getPool(): Pool | null {
  if (pool) return pool;
  const resolved = resolvePoolConfig();
  if (!resolved) return null;

  pool = new PgPool(resolved.config);
  pool.on('error', (err) => {
    lastError = err.message;
    console.error('PostgreSQL pool error:', err.message);
  });
  return pool;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('patient', 'doctor', 'laboratory')),
  username TEXT NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  dob TEXT,
  gender TEXT,
  blood_group TEXT,
  city TEXT,
  address TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  allergies JSONB,
  specialty TEXT,
  doctor_id TEXT,
  hospital TEXT,
  lab_id TEXT,
  location TEXT,
  accreditation TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medications (
  id TEXT PRIMARY KEY,
  patient_username TEXT NOT NULL,
  name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  duration TEXT NOT NULL,
  instructions TEXT NOT NULL,
  prescribed_by TEXT NOT NULL,
  prescribed_date TEXT NOT NULL,
  status TEXT NOT NULL,
  source_document_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id TEXT PRIMARY KEY,
  patient_username TEXT NOT NULL,
  title TEXT NOT NULL,
  doctor_name TEXT NOT NULL,
  doctor_username TEXT,
  date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  source TEXT NOT NULL,
  document_id TEXT,
  status TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  patient_username TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  doctor_username TEXT NOT NULL,
  doctor_name TEXT,
  date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  consultation_type TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lab_requests (
  id TEXT PRIMARY KEY,
  patient_username TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  doctor_username TEXT,
  doctor_name TEXT,
  lab_username TEXT NOT NULL,
  lab_name TEXT,
  tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_schedule TEXT,
  collection_mode TEXT,
  request_date TEXT NOT NULL,
  status TEXT NOT NULL,
  offered_time_slot TEXT,
  results JSONB,
  technician_notes TEXT,
  dispatched_date TEXT,
  original_file_name TEXT,
  original_file_mime_type TEXT,
  has_original_file BOOLEAN DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  patient_username TEXT NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  category TEXT NOT NULL,
  date TEXT NOT NULL,
  source TEXT NOT NULL,
  doctor_or_lab TEXT NOT NULL,
  status TEXT NOT NULL,
  file_size TEXT,
  original_file_name TEXT,
  original_file_mime_type TEXT,
  has_original_file BOOLEAN DEFAULT FALSE,
  details JSONB,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  recipient_username TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  type TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  action_required BOOLEAN DEFAULT FALSE,
  action_type TEXT,
  reference_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  role TEXT NOT NULL,
  actor_username TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  security_status TEXT NOT NULL,
  details TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS health_metrics (
  id TEXT PRIMARY KEY,
  patient_username TEXT NOT NULL,
  date TEXT NOT NULL,
  source_title TEXT,
  document_id TEXT,
  bp_systolic DOUBLE PRECISION,
  bp_diastolic DOUBLE PRECISION,
  hba1c DOUBLE PRECISION,
  hemoglobin DOUBLE PRECISION,
  wbc DOUBLE PRECISION,
  platelets DOUBLE PRECISION,
  fasting_glucose DOUBLE PRECISION,
  recorded_items JSONB,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS uploaded_files (
  doc_id TEXT PRIMARY KEY,
  data_url TEXT NOT NULL,
  file_name TEXT,
  mime_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

export async function initDatabase(): Promise<DatabaseStatus> {
  const resolved = resolvePoolConfig();
  if (!resolved) {
    lastError = null;
    return {
      configured: false,
      connected: false,
      ssl: false,
      error: 'DATABASE_URL (or PGHOST/PGDATABASE/PGUSER) is not configured in .env.',
    };
  }

  const activePool = getPool();
  if (!activePool) {
    return {
      configured: false,
      connected: false,
      ssl: false,
    };
  }

  try {
    await activePool.query('SELECT 1');
    await activePool.query(SCHEMA_SQL);
    initialized = true;
    lastError = null;
    return {
      configured: true,
      connected: true,
      host: resolved.host,
      database: resolved.database,
      ssl: resolved.ssl,
    };
  } catch (err) {
    initialized = false;
    lastError = err instanceof Error ? err.message : String(err);
    return {
      configured: true,
      connected: false,
      host: resolved.host,
      database: resolved.database,
      ssl: resolved.ssl,
      error: lastError,
    };
  }
}

export async function ensureInitialized(): Promise<Pool> {
  const activePool = getPool();
  if (!activePool) {
    throw new Error('PostgreSQL is not configured. Set DATABASE_URL in .env.');
  }
  if (!initialized) {
    const status = await initDatabase();
    if (!status.connected) {
      throw new Error(status.error || 'Failed to connect to PostgreSQL.');
    }
  }
  return activePool;
}

export async function getDatabaseStatus(): Promise<DatabaseStatus> {
  const resolved = resolvePoolConfig();
  if (!resolved) {
    return {
      configured: false,
      connected: false,
      ssl: false,
      error: 'Set DATABASE_URL (or PGHOST/PGDATABASE/PGUSER) in .env to connect PostgreSQL.',
    };
  }

  try {
    const activePool = await ensureInitialized();
    const countsResult = await activePool.query<{ table_name: string; row_count: string }>(`
      SELECT 'accounts' AS table_name, COUNT(*)::text AS row_count FROM accounts
      UNION ALL SELECT 'medications', COUNT(*)::text FROM medications
      UNION ALL SELECT 'prescriptions', COUNT(*)::text FROM prescriptions
      UNION ALL SELECT 'appointments', COUNT(*)::text FROM appointments
      UNION ALL SELECT 'lab_requests', COUNT(*)::text FROM lab_requests
      UNION ALL SELECT 'documents', COUNT(*)::text FROM documents
      UNION ALL SELECT 'notifications', COUNT(*)::text FROM notifications
      UNION ALL SELECT 'audit_logs', COUNT(*)::text FROM audit_logs
      UNION ALL SELECT 'health_metrics', COUNT(*)::text FROM health_metrics
      UNION ALL SELECT 'uploaded_files', COUNT(*)::text FROM uploaded_files
    `);

    const tableCounts: Record<string, number> = {};
    for (const row of countsResult.rows) {
      tableCounts[row.table_name] = Number(row.row_count);
    }

    return {
      configured: true,
      connected: true,
      host: resolved.host,
      database: resolved.database,
      ssl: resolved.ssl,
      tableCounts,
    };
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    return {
      configured: true,
      connected: false,
      host: resolved.host,
      database: resolved.database,
      ssl: resolved.ssl,
      error: lastError,
    };
  }
}

export async function loadAppData(): Promise<PersistedAppData> {
  const activePool = await ensureInitialized();

  const [
    accountsRes,
    medicationsRes,
    prescriptionsRes,
    appointmentsRes,
    labRequestsRes,
    documentsRes,
    notificationsRes,
    auditLogsRes,
    healthMetricsRes,
  ] = await Promise.all([
    activePool.query('SELECT * FROM accounts ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM medications ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM prescriptions ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM appointments ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM lab_requests ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM documents ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM notifications ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM audit_logs ORDER BY sort_order ASC, updated_at ASC'),
    activePool.query('SELECT * FROM health_metrics ORDER BY sort_order ASC, updated_at ASC'),
  ]);

  return {
    accounts: accountsRes.rows.map((r) => ({
      id: r.id,
      role: r.role,
      username: r.username,
      password: r.password,
      name: r.name,
      email: r.email,
      phone: r.phone ?? '',
      ...(r.dob != null ? { dob: r.dob } : {}),
      ...(r.gender != null ? { gender: r.gender } : {}),
      ...(r.blood_group != null ? { bloodGroup: r.blood_group } : {}),
      ...(r.city != null ? { city: r.city } : {}),
      ...(r.address != null ? { address: r.address } : {}),
      ...(r.emergency_contact_name != null ? { emergencyContactName: r.emergency_contact_name } : {}),
      ...(r.emergency_contact_phone != null ? { emergencyContactPhone: r.emergency_contact_phone } : {}),
      ...(r.allergies != null ? { allergies: r.allergies } : {}),
      ...(r.specialty != null ? { specialty: r.specialty } : {}),
      ...(r.doctor_id != null ? { doctorId: r.doctor_id } : {}),
      ...(r.hospital != null ? { hospital: r.hospital } : {}),
      ...(r.lab_id != null ? { labId: r.lab_id } : {}),
      ...(r.location != null ? { location: r.location } : {}),
      ...(r.accreditation != null ? { accreditation: r.accreditation } : {}),
    })),
    medications: medicationsRes.rows.map((r) => ({
      id: r.id,
      patientUsername: r.patient_username,
      name: r.name,
      dosage: r.dosage,
      frequency: r.frequency,
      duration: r.duration,
      instructions: r.instructions,
      prescribedBy: r.prescribed_by,
      prescribedDate: r.prescribed_date,
      status: r.status,
      ...(r.source_document_id != null ? { sourceDocumentId: r.source_document_id } : {}),
    })),
    prescriptions: prescriptionsRes.rows.map((r) => ({
      id: r.id,
      patientUsername: r.patient_username,
      title: r.title,
      doctorName: r.doctor_name,
      ...(r.doctor_username != null ? { doctorUsername: r.doctor_username } : {}),
      date: r.date,
      notes: r.notes ?? '',
      medications: r.medications ?? [],
      source: r.source,
      ...(r.document_id != null ? { documentId: r.document_id } : {}),
      status: r.status,
    })),
    appointments: appointmentsRes.rows.map((r) => ({
      id: r.id,
      patientUsername: r.patient_username,
      patientName: r.patient_name,
      doctorUsername: r.doctor_username,
      ...(r.doctor_name != null ? { doctorName: r.doctor_name } : {}),
      date: r.date,
      timeSlot: r.time_slot,
      consultationType: r.consultation_type,
      reason: r.reason ?? '',
      status: r.status,
      createdAt: r.created_at,
      ...(r.notes != null ? { notes: r.notes } : {}),
    })),
    labRequests: labRequestsRes.rows.map((r) => ({
      id: r.id,
      patientUsername: r.patient_username,
      patientName: r.patient_name,
      ...(r.doctor_username != null ? { doctorUsername: r.doctor_username } : {}),
      ...(r.doctor_name != null ? { doctorName: r.doctor_name } : {}),
      labUsername: r.lab_username,
      ...(r.lab_name != null ? { labName: r.lab_name } : {}),
      tests: r.tests ?? [],
      ...(r.preferred_schedule != null ? { preferredSchedule: r.preferred_schedule } : {}),
      ...(r.collection_mode != null ? { collectionMode: r.collection_mode } : {}),
      requestDate: r.request_date,
      status: r.status,
      ...(r.offered_time_slot != null ? { offeredTimeSlot: r.offered_time_slot } : {}),
      ...(r.results != null ? { results: r.results } : {}),
      ...(r.technician_notes != null ? { technicianNotes: r.technician_notes } : {}),
      ...(r.dispatched_date != null ? { dispatchedDate: r.dispatched_date } : {}),
      ...(r.original_file_name != null ? { originalFileName: r.original_file_name } : {}),
      ...(r.original_file_mime_type != null ? { originalFileMimeType: r.original_file_mime_type } : {}),
      ...(r.has_original_file != null ? { hasOriginalFile: r.has_original_file } : {}),
    })),
    documents: documentsRes.rows.map((r) => ({
      id: r.id,
      patientUsername: r.patient_username,
      title: r.title,
      type: r.type,
      category: r.category,
      date: r.date,
      source: r.source,
      doctorOrLab: r.doctor_or_lab,
      status: r.status,
      ...(r.file_size != null ? { fileSize: r.file_size } : {}),
      ...(r.original_file_name != null ? { originalFileName: r.original_file_name } : {}),
      ...(r.original_file_mime_type != null ? { originalFileMimeType: r.original_file_mime_type } : {}),
      ...(r.has_original_file != null ? { hasOriginalFile: r.has_original_file } : {}),
      ...(r.details != null ? { details: r.details } : {}),
    })),
    notifications: notificationsRes.rows.map((r) => ({
      id: r.id,
      role: r.role,
      recipientUsername: r.recipient_username,
      title: r.title,
      message: r.message,
      timestamp: r.timestamp,
      type: r.type,
      read: Boolean(r.read),
      ...(r.action_required != null ? { actionRequired: Boolean(r.action_required) } : {}),
      ...(r.action_type != null ? { actionType: r.action_type } : {}),
      ...(r.reference_id != null ? { referenceId: r.reference_id } : {}),
    })),
    auditLogs: auditLogsRes.rows.map((r) => ({
      id: r.id,
      timestamp: r.timestamp,
      role: r.role,
      actorUsername: r.actor_username,
      actorName: r.actor_name,
      action: r.action,
      securityStatus: r.security_status,
      ...(r.details != null ? { details: r.details } : {}),
    })),
    healthMetrics: healthMetricsRes.rows.map((r) => ({
      id: r.id,
      patientUsername: r.patient_username,
      date: r.date,
      ...(r.source_title != null ? { sourceTitle: r.source_title } : {}),
      ...(r.document_id != null ? { documentId: r.document_id } : {}),
      ...(r.bp_systolic != null ? { bpSystolic: Number(r.bp_systolic) } : {}),
      ...(r.bp_diastolic != null ? { bpDiastolic: Number(r.bp_diastolic) } : {}),
      ...(r.hba1c != null ? { hba1c: Number(r.hba1c) } : {}),
      ...(r.hemoglobin != null ? { hemoglobin: Number(r.hemoglobin) } : {}),
      ...(r.wbc != null ? { wbc: Number(r.wbc) } : {}),
      ...(r.platelets != null ? { platelets: Number(r.platelets) } : {}),
      ...(r.fasting_glucose != null ? { fastingGlucose: Number(r.fasting_glucose) } : {}),
      ...(r.recorded_items != null ? { recordedItems: r.recorded_items } : {}),
    })),
  };
}

async function deleteMissing(client: PoolClient, table: string, ids: string[]) {
  if (ids.length === 0) {
    await client.query(`DELETE FROM ${table}`);
  } else {
    await client.query(`DELETE FROM ${table} WHERE NOT (id = ANY($1::text[]))`, [ids]);
  }
}

export async function syncAppData(payload: Partial<PersistedAppData>): Promise<void> {
  const activePool = await ensureInitialized();
  const client = await activePool.connect();

  try {
    await client.query('BEGIN');

    if (Array.isArray(payload.accounts)) {
      await deleteMissing(client, 'accounts', payload.accounts.map((a) => a.id));
      for (let i = 0; i < payload.accounts.length; i++) {
        const a = payload.accounts[i];
        await client.query(
          `INSERT INTO accounts (
            id, role, username, password, name, email, phone, dob, gender, blood_group,
            city, address, emergency_contact_name, emergency_contact_phone, allergies,
            specialty, doctor_id, hospital, lab_id, location, accreditation, sort_order, updated_at
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
            $11,$12,$13,$14,$15,
            $16,$17,$18,$19,$20,$21,$22,NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            role=EXCLUDED.role, username=EXCLUDED.username, password=EXCLUDED.password,
            name=EXCLUDED.name, email=EXCLUDED.email, phone=EXCLUDED.phone,
            dob=EXCLUDED.dob, gender=EXCLUDED.gender, blood_group=EXCLUDED.blood_group,
            city=EXCLUDED.city, address=EXCLUDED.address,
            emergency_contact_name=EXCLUDED.emergency_contact_name,
            emergency_contact_phone=EXCLUDED.emergency_contact_phone,
            allergies=EXCLUDED.allergies, specialty=EXCLUDED.specialty,
            doctor_id=EXCLUDED.doctor_id, hospital=EXCLUDED.hospital,
            lab_id=EXCLUDED.lab_id, location=EXCLUDED.location,
            accreditation=EXCLUDED.accreditation, sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            a.id,
            a.role,
            a.username,
            a.password,
            a.name,
            a.email,
            a.phone ?? '',
            a.dob ?? null,
            a.gender ?? null,
            a.bloodGroup ?? null,
            a.city ?? null,
            a.address ?? null,
            a.emergencyContactName ?? null,
            a.emergencyContactPhone ?? null,
            a.allergies != null ? JSON.stringify(a.allergies) : null,
            a.specialty ?? null,
            a.doctorId ?? null,
            a.hospital ?? null,
            a.labId ?? null,
            a.location ?? null,
            a.accreditation ?? null,
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.medications)) {
      await deleteMissing(client, 'medications', payload.medications.map((m) => m.id));
      for (let i = 0; i < payload.medications.length; i++) {
        const m = payload.medications[i];
        await client.query(
          `INSERT INTO medications (
            id, patient_username, name, dosage, frequency, duration, instructions,
            prescribed_by, prescribed_date, status, source_document_id, sort_order, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
          ON CONFLICT (id) DO UPDATE SET
            patient_username=EXCLUDED.patient_username, name=EXCLUDED.name,
            dosage=EXCLUDED.dosage, frequency=EXCLUDED.frequency,
            duration=EXCLUDED.duration, instructions=EXCLUDED.instructions,
            prescribed_by=EXCLUDED.prescribed_by, prescribed_date=EXCLUDED.prescribed_date,
            status=EXCLUDED.status, source_document_id=EXCLUDED.source_document_id,
            sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            m.id,
            m.patientUsername,
            m.name,
            m.dosage,
            m.frequency,
            m.duration,
            m.instructions,
            m.prescribedBy,
            m.prescribedDate,
            m.status,
            m.sourceDocumentId ?? null,
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.prescriptions)) {
      await deleteMissing(client, 'prescriptions', payload.prescriptions.map((p) => p.id));
      for (let i = 0; i < payload.prescriptions.length; i++) {
        const p = payload.prescriptions[i];
        await client.query(
          `INSERT INTO prescriptions (
            id, patient_username, title, doctor_name, doctor_username, date, notes,
            medications, source, document_id, status, sort_order, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
          ON CONFLICT (id) DO UPDATE SET
            patient_username=EXCLUDED.patient_username, title=EXCLUDED.title,
            doctor_name=EXCLUDED.doctor_name, doctor_username=EXCLUDED.doctor_username,
            date=EXCLUDED.date, notes=EXCLUDED.notes, medications=EXCLUDED.medications,
            source=EXCLUDED.source, document_id=EXCLUDED.document_id,
            status=EXCLUDED.status, sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            p.id,
            p.patientUsername,
            p.title,
            p.doctorName,
            p.doctorUsername ?? null,
            p.date,
            p.notes ?? '',
            JSON.stringify(p.medications ?? []),
            p.source,
            p.documentId ?? null,
            p.status,
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.appointments)) {
      await deleteMissing(client, 'appointments', payload.appointments.map((a) => a.id));
      for (let i = 0; i < payload.appointments.length; i++) {
        const a = payload.appointments[i];
        await client.query(
          `INSERT INTO appointments (
            id, patient_username, patient_name, doctor_username, doctor_name, date,
            time_slot, consultation_type, reason, status, created_at, notes, sort_order, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW())
          ON CONFLICT (id) DO UPDATE SET
            patient_username=EXCLUDED.patient_username, patient_name=EXCLUDED.patient_name,
            doctor_username=EXCLUDED.doctor_username, doctor_name=EXCLUDED.doctor_name,
            date=EXCLUDED.date, time_slot=EXCLUDED.time_slot,
            consultation_type=EXCLUDED.consultation_type, reason=EXCLUDED.reason,
            status=EXCLUDED.status, created_at=EXCLUDED.created_at,
            notes=EXCLUDED.notes, sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            a.id,
            a.patientUsername,
            a.patientName,
            a.doctorUsername,
            a.doctorName ?? null,
            a.date,
            a.timeSlot,
            a.consultationType,
            a.reason ?? '',
            a.status,
            a.createdAt,
            a.notes ?? null,
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.labRequests)) {
      await deleteMissing(client, 'lab_requests', payload.labRequests.map((l) => l.id));
      for (let i = 0; i < payload.labRequests.length; i++) {
        const l = payload.labRequests[i];
        await client.query(
          `INSERT INTO lab_requests (
            id, patient_username, patient_name, doctor_username, doctor_name, lab_username,
            lab_name, tests, preferred_schedule, collection_mode, request_date, status,
            offered_time_slot, results, technician_notes, dispatched_date,
            original_file_name, original_file_mime_type, has_original_file, sort_order, updated_at
          ) VALUES (
            $1,$2,$3,$4,$5,$6,
            $7,$8,$9,$10,$11,$12,
            $13,$14,$15,$16,
            $17,$18,$19,$20,NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            patient_username=EXCLUDED.patient_username, patient_name=EXCLUDED.patient_name,
            doctor_username=EXCLUDED.doctor_username, doctor_name=EXCLUDED.doctor_name,
            lab_username=EXCLUDED.lab_username, lab_name=EXCLUDED.lab_name,
            tests=EXCLUDED.tests, preferred_schedule=EXCLUDED.preferred_schedule,
            collection_mode=EXCLUDED.collection_mode, request_date=EXCLUDED.request_date,
            status=EXCLUDED.status, offered_time_slot=EXCLUDED.offered_time_slot,
            results=EXCLUDED.results, technician_notes=EXCLUDED.technician_notes,
            dispatched_date=EXCLUDED.dispatched_date,
            original_file_name=EXCLUDED.original_file_name,
            original_file_mime_type=EXCLUDED.original_file_mime_type,
            has_original_file=EXCLUDED.has_original_file,
            sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            l.id,
            l.patientUsername,
            l.patientName,
            l.doctorUsername ?? null,
            l.doctorName ?? null,
            l.labUsername,
            l.labName ?? null,
            JSON.stringify(l.tests ?? []),
            l.preferredSchedule ?? null,
            l.collectionMode ?? null,
            l.requestDate,
            l.status,
            l.offeredTimeSlot ?? null,
            l.results != null ? JSON.stringify(l.results) : null,
            l.technicianNotes ?? null,
            l.dispatchedDate ?? null,
            l.originalFileName ?? null,
            l.originalFileMimeType ?? null,
            Boolean(l.hasOriginalFile),
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.documents)) {
      await deleteMissing(client, 'documents', payload.documents.map((d) => d.id));
      for (let i = 0; i < payload.documents.length; i++) {
        const d = payload.documents[i];
        await client.query(
          `INSERT INTO documents (
            id, patient_username, title, type, category, date, source, doctor_or_lab,
            status, file_size, original_file_name, original_file_mime_type,
            has_original_file, details, sort_order, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,NOW())
          ON CONFLICT (id) DO UPDATE SET
            patient_username=EXCLUDED.patient_username, title=EXCLUDED.title,
            type=EXCLUDED.type, category=EXCLUDED.category, date=EXCLUDED.date,
            source=EXCLUDED.source, doctor_or_lab=EXCLUDED.doctor_or_lab,
            status=EXCLUDED.status, file_size=EXCLUDED.file_size,
            original_file_name=EXCLUDED.original_file_name,
            original_file_mime_type=EXCLUDED.original_file_mime_type,
            has_original_file=EXCLUDED.has_original_file, details=EXCLUDED.details,
            sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            d.id,
            d.patientUsername,
            d.title,
            d.type,
            d.category,
            d.date,
            d.source,
            d.doctorOrLab,
            d.status,
            d.fileSize ?? null,
            d.originalFileName ?? null,
            d.originalFileMimeType ?? null,
            Boolean(d.hasOriginalFile),
            d.details != null ? JSON.stringify(d.details) : null,
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.notifications)) {
      await deleteMissing(client, 'notifications', payload.notifications.map((n) => n.id));
      for (let i = 0; i < payload.notifications.length; i++) {
        const n = payload.notifications[i];
        await client.query(
          `INSERT INTO notifications (
            id, role, recipient_username, title, message, timestamp, type,
            read, action_required, action_type, reference_id, sort_order, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
          ON CONFLICT (id) DO UPDATE SET
            role=EXCLUDED.role, recipient_username=EXCLUDED.recipient_username,
            title=EXCLUDED.title, message=EXCLUDED.message, timestamp=EXCLUDED.timestamp,
            type=EXCLUDED.type, read=EXCLUDED.read,
            action_required=EXCLUDED.action_required, action_type=EXCLUDED.action_type,
            reference_id=EXCLUDED.reference_id, sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            n.id,
            n.role,
            n.recipientUsername,
            n.title,
            n.message,
            n.timestamp,
            n.type,
            Boolean(n.read),
            Boolean(n.actionRequired),
            n.actionType ?? null,
            n.referenceId ?? null,
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.auditLogs)) {
      await deleteMissing(client, 'audit_logs', payload.auditLogs.map((a) => a.id));
      for (let i = 0; i < payload.auditLogs.length; i++) {
        const a = payload.auditLogs[i];
        await client.query(
          `INSERT INTO audit_logs (
            id, timestamp, role, actor_username, actor_name, action,
            security_status, details, sort_order, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW())
          ON CONFLICT (id) DO UPDATE SET
            timestamp=EXCLUDED.timestamp, role=EXCLUDED.role,
            actor_username=EXCLUDED.actor_username, actor_name=EXCLUDED.actor_name,
            action=EXCLUDED.action, security_status=EXCLUDED.security_status,
            details=EXCLUDED.details, sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            a.id,
            a.timestamp,
            a.role,
            a.actorUsername,
            a.actorName,
            a.action,
            a.securityStatus,
            a.details ?? null,
            i,
          ]
        );
      }
    }

    if (Array.isArray(payload.healthMetrics)) {
      await deleteMissing(client, 'health_metrics', payload.healthMetrics.map((m) => m.id));
      for (let i = 0; i < payload.healthMetrics.length; i++) {
        const m = payload.healthMetrics[i];
        await client.query(
          `INSERT INTO health_metrics (
            id, patient_username, date, source_title, document_id,
            bp_systolic, bp_diastolic, hba1c, hemoglobin, wbc, platelets,
            fasting_glucose, recorded_items, sort_order, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,NOW())
          ON CONFLICT (id) DO UPDATE SET
            patient_username=EXCLUDED.patient_username, date=EXCLUDED.date,
            source_title=EXCLUDED.source_title, document_id=EXCLUDED.document_id,
            bp_systolic=EXCLUDED.bp_systolic, bp_diastolic=EXCLUDED.bp_diastolic,
            hba1c=EXCLUDED.hba1c, hemoglobin=EXCLUDED.hemoglobin, wbc=EXCLUDED.wbc,
            platelets=EXCLUDED.platelets, fasting_glucose=EXCLUDED.fasting_glucose,
            recorded_items=EXCLUDED.recorded_items, sort_order=EXCLUDED.sort_order, updated_at=NOW()`,
          [
            m.id,
            m.patientUsername,
            m.date,
            m.sourceTitle ?? null,
            m.documentId ?? null,
            m.bpSystolic ?? null,
            m.bpDiastolic ?? null,
            m.hba1c ?? null,
            m.hemoglobin ?? null,
            m.wbc ?? null,
            m.platelets ?? null,
            m.fastingGlucose ?? null,
            m.recordedItems != null ? JSON.stringify(m.recordedItems) : null,
            i,
          ]
        );
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function saveUploadedFileToDb(
  docId: string,
  dataUrl: string,
  fileName?: string,
  mimeType?: string
): Promise<void> {
  const activePool = await ensureInitialized();
  await activePool.query(
    `INSERT INTO uploaded_files (doc_id, data_url, file_name, mime_type, created_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (doc_id) DO UPDATE SET
       data_url=EXCLUDED.data_url,
       file_name=COALESCE(EXCLUDED.file_name, uploaded_files.file_name),
       mime_type=COALESCE(EXCLUDED.mime_type, uploaded_files.mime_type)`,
    [docId, dataUrl, fileName ?? null, mimeType ?? null]
  );
}

export async function getUploadedFileFromDb(docId: string): Promise<string | null> {
  const activePool = await ensureInitialized();
  const result = await activePool.query<{ data_url: string }>(
    'SELECT data_url FROM uploaded_files WHERE doc_id = $1',
    [docId]
  );
  return result.rows[0]?.data_url ?? null;
}

export function getLastDbError(): string | null {
  return lastError;
}
