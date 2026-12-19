import dotenv from 'dotenv';
dotenv.config({ path: ['.env.local', '.env'] });
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  getDatabaseStatus,
  getUploadedFileFromDb,
  initDatabase,
  isDatabaseConfigured,
  loadAppData,
  saveUploadedFileToDb,
  syncAppData,
  type PersistedAppData,
} from './server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

// PostgreSQL health & status
app.get('/api/health', async (_req, res) => {
  const db = await getDatabaseStatus();
  res.json({
    ok: true,
    database: db,
  });
});

app.get('/api/db/status', async (_req, res) => {
  const status = await getDatabaseStatus();
  res.status(status.connected ? 200 : 503).json(status);
});

// Load all application data from PostgreSQL
app.get('/api/state', async (_req, res) => {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      configured: false,
      error: 'DATABASE_URL is not configured in .env. Using browser localStorage fallback.',
    });
    return;
  }

  try {
    const data = await loadAppData();
    res.json({ ok: true, data });
  } catch (err) {
    console.error('Error loading state from PostgreSQL:', err);
    const message = err instanceof Error ? err.message : 'Failed to load data from PostgreSQL.';
    res.status(500).json({ error: message });
  }
});

// Persist changed application collections to PostgreSQL
app.put('/api/state', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      configured: false,
      error: 'DATABASE_URL is not configured in .env.',
    });
    return;
  }

  try {
    const body = (req.body || {}) as Partial<PersistedAppData>;
    await syncAppData(body);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error syncing state to PostgreSQL:', err);
    const message = err instanceof Error ? err.message : 'Failed to save data to PostgreSQL.';
    res.status(500).json({ error: message });
  }
});

// Persist & retrieve uploaded original document files in PostgreSQL
app.post('/api/files/:docId', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.status(503).json({ configured: false, error: 'DATABASE_URL is not configured in .env.' });
    return;
  }

  try {
    const { docId } = req.params;
    const { dataUrl, fileName, mimeType } = req.body as {
      dataUrl?: string;
      fileName?: string;
      mimeType?: string;
    };
    if (!docId || !dataUrl) {
      res.status(400).json({ error: 'docId and dataUrl are required.' });
      return;
    }
    await saveUploadedFileToDb(docId, dataUrl, fileName, mimeType);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error saving file to PostgreSQL:', err);
    const message = err instanceof Error ? err.message : 'Failed to save file to PostgreSQL.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/files/:docId', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.status(503).json({ configured: false, error: 'DATABASE_URL is not configured in .env.' });
    return;
  }

  try {
    const dataUrl = await getUploadedFileFromDb(req.params.docId);
    if (!dataUrl) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.json({ ok: true, dataUrl });
  } catch (err) {
    console.error('Error reading file from PostgreSQL:', err);
    const message = err instanceof Error ? err.message : 'Failed to load file from PostgreSQL.';
    res.status(500).json({ error: message });
  }
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.post('/api/scan-document', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Set it in .env (or .env.local) to enable automatic document scanning.',
      });
      return;
    }

    const { documentType, mimeType, base64Data, fileName } = req.body as {
      documentType?: 'prescription' | 'report';
      mimeType?: string;
      base64Data?: string;
      fileName?: string;
    };

    if (!documentType || (documentType !== 'prescription' && documentType !== 'report')) {
      res.status(400).json({ error: 'documentType must be either "prescription" or "report".' });
      return;
    }

    if (!mimeType || !base64Data) {
      res.status(400).json({ error: 'Uploaded file mimeType and base64Data are required.' });
      return;
    }

    const isPdf = mimeType === 'application/pdf';
    const isImage = mimeType.startsWith('image/');
    if (!isPdf && !isImage) {
      res.status(400).json({ error: 'Only PDF and image files (PNG, JPG, WEBP) are supported for scanning.' });
      return;
    }

    const mediaBlock = isPdf
      ? {
          type: 'document' as const,
          mime_type: 'application/pdf',
          data: base64Data,
        }
      : {
          type: 'image' as const,
          mime_type: mimeType,
          data: base64Data,
        };

    const todayStr = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    if (documentType === 'prescription') {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.8-flash',
        store: false,
        system_instruction:
          'You are a clinical document digitization parser. Extract only what is visibly written on the uploaded prescription document. Do not invent medications or doctors not present in the document. If a field such as duration or instructions is not explicitly printed, provide a clear concise fallback like "As directed" or "Not specified".',
        input: [
          mediaBlock,
          {
            type: 'text',
            text: `Analyze this uploaded medical prescription file ("${fileName || 'prescription'}"). Derive all prescribed medicines, dosages, frequencies, durations, intake instructions, prescribing doctor/clinic name, date (default to "${todayStr}" if not legible), and clinical notes/diagnosis. Return strict JSON matching the schema.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Short descriptive title for the prescription.' },
              prescribedBy: { type: 'string', description: 'Prescribing physician or clinic name.' },
              prescribedDate: { type: 'string', description: 'Date printed on the prescription.' },
              diagnosisOrNotes: { type: 'string', description: 'Diagnosis, symptoms, or doctor remarks.' },
              medications: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', description: 'Medicine name and form.' },
                    dosage: { type: 'string', description: 'Strength or dose e.g. 500 mg.' },
                    frequency: { type: 'string', description: 'Dosing schedule e.g. Twice daily.' },
                    duration: { type: 'string', description: 'Course length e.g. 5 days.' },
                    instructions: { type: 'string', description: 'Meal or administration instructions.' },
                  },
                  required: ['name', 'dosage', 'frequency', 'duration', 'instructions'],
                },
              },
            },
            required: ['title', 'prescribedBy', 'prescribedDate', 'diagnosisOrNotes', 'medications'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      res.json({ success: true, documentType: 'prescription', data: parsed });
      return;
    }

    // documentType === 'report'
    const interaction = await ai.interactions.create({
      model: 'gemini-3.8-flash',
      store: false,
      system_instruction:
        'You are a diagnostic laboratory report parser. Extract only the actual test parameters, measured values, units, biological reference intervals, laboratory name, report date, and any vital signs visibly printed in the uploaded report. Do not fabricate values.',
      input: [
        mediaBlock,
        {
          type: 'text',
          text: `Analyze this uploaded diagnostic/laboratory report file ("${fileName || 'lab_report'}"). Extract the report title, laboratory name, report date (default to "${todayStr}" if not legible), concise factual summary, pathologist/report notes, all test result rows, and numeric extractedVitals (only populate numeric fields inside extractedVitals if those specific tests appear in the document). Return strict JSON matching the schema.`,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Descriptive report title e.g. Complete Blood Count & HbA1c.' },
            labName: { type: 'string', description: 'Diagnostic center or laboratory name.' },
            reportDate: { type: 'string', description: 'Date printed on the lab report.' },
            summary: { type: 'string', description: 'Concise factual summary of findings.' },
            notes: { type: 'string', description: 'Pathologist comments or specimen remarks if present.' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string', description: 'Test or parameter name.' },
                  value: { type: 'string', description: 'Measured result value.' },
                  unit: { type: 'string', description: 'Measurement unit e.g. g/dL, %, /uL.' },
                  referenceRange: { type: 'string', description: 'Reference interval printed on report.' },
                  status: {
                    type: 'string',
                    enum: ['Normal', 'Borderline', 'Abnormal'],
                    description: 'Flag compared to reference range.',
                  },
                },
                required: ['name', 'value', 'unit', 'referenceRange', 'status'],
              },
            },
            extractedVitals: {
              type: 'object',
              properties: {
                bpSystolic: { type: 'number' },
                bpDiastolic: { type: 'number' },
                hba1c: { type: 'number' },
                hemoglobin: { type: 'number' },
                wbc: { type: 'number' },
                platelets: { type: 'number' },
                fastingGlucose: { type: 'number' },
              },
            },
          },
          required: ['title', 'labName', 'reportDate', 'summary', 'notes', 'items'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText);
    res.json({ success: true, documentType: 'report', data: parsed });
  } catch (err) {
    console.error('Error scanning document:', err);
    const message = err instanceof Error ? err.message : 'Failed to scan uploaded document.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const dbStatus = await initDatabase();
  if (dbStatus.connected) {
    console.log(
      `PostgreSQL connected (${dbStatus.database || 'database'} @ ${dbStatus.host || 'host'}, ssl=${dbStatus.ssl})`
    );
  } else if (dbStatus.configured) {
    console.warn(`PostgreSQL connection failed: ${dbStatus.error}`);
    console.warn('Falling back to browser localStorage until PostgreSQL is reachable.');
  } else {
    console.log('PostgreSQL not configured (set DATABASE_URL in .env). Using browser localStorage fallback.');
  }

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`INTELLIMED server running on http://localhost:${PORT}`);
  });
}

startServer();
