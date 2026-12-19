# INTELLIMED — Secure Digital Healthcare Ecosystem

Full-stack React + Vite + Express prototype for patients, physicians, and laboratories with optional PostgreSQL persistence.

## Prerequisites

- Node.js (v20+ recommended)
- PostgreSQL (optional — local or hosted such as Neon, Supabase, Render, or AWS RDS). When not configured, the app automatically falls back to browser `localStorage` and IndexedDB.

## Getting Started in VS Code

1. Install dependencies:
   ```bash
   npm install
   ```
2. Open `.env` (already created from `.env.example`) and configure:
   - `GEMINI_API_KEY` (required only for AI document scanning)
   - **PostgreSQL** — set **either** `DATABASE_URL`:
     ```env
     DATABASE_URL="postgresql://postgres:your_password@localhost:5432/intellimed"
     ```
     (for cloud databases add `?sslmode=require`, or set `DATABASE_SSL=true`)
     **or** the individual `PG*` variables (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGSSLMODE`).
3. Start the development server:
   ```bash
   npm run dev
   ```
   Or press `F5` in VS Code using the configured launch setup, then open `http://localhost:3000`.

Tables are created automatically on first connection:
`accounts`, `medications`, `prescriptions`, `appointments`, `lab_requests`, `documents`, `notifications`, `audit_logs`, `health_metrics`, and `uploaded_files`.

## Database & API Endpoints

- `GET /api/health` — Server and PostgreSQL connection status
- `GET /api/db/status` — Detailed connection status and row counts per table
- `GET /api/state` — Load persisted records from PostgreSQL
- `PUT /api/state` — Sync updated records to PostgreSQL
- `POST /api/files/:docId` / `GET /api/files/:docId` — Save/load uploaded document files

## Scripts

- `npm run dev` — Run Express + Vite dev server on `http://localhost:3000`
- `npm run build` — Build frontend bundle into `dist/`
- `npm run lint` — Run TypeScript type check (`tsc --noEmit`)
- `npm run clean` — Remove `dist/`
