# MindCare — Full-Stack Student Emotional Wellbeing Platform

MindCare is a full-stack emotional reflection and wellbeing application built with **React + TypeScript + Vite** on the frontend and **FastAPI + PostgreSQL 19 + SQLAlchemy 2.x + Alembic + Argon2id** on the backend.

> **Honest Scope & Clinical Boundaries:** MindCare is a reflective self-care and emotional awareness platform—not a licensed therapist, medical doctor, diagnostic tool, or emergency crisis service. Inner Space presents contemplative/yogic traditions alongside a transparent Science Lens and explicitly distinguishes spiritual concepts from clinical anatomy.

---

## Architecture & Key Features
- **Authentication & Privacy:** Standalone `/login`, `/register`, `/forgot-password`, and `/onboarding` routes backed by Argon2id password hashing, PostgreSQL `user_sessions` via HTTP-only cookies, double-submit CSRF protection (`X-CSRF-Token`), sliding-window rate limiting, under-13 registration blocking, under-18 guardian consent validation, profile/password management, JSON data export, and permanent account deletion.
- **Five-Theme System:** **Ember**, **Lavender Dusk**, **Midnight Blue**, **Rose Therapy**, and **Soft Paper** (plus **Match system appearance**), persisted to user profile and cached locally for zero-flash hydration.
- **Emotion Studio:** Database-backed check-ins (8 moods, 1–5 intensity, optional reflection, create/edit/delete, per-user ownership).
- **Private Journal:** Create, edit, delete, search, mood-filter, and JSON export, isolated per authenticated user and never logged.
- **AI Companion:** Server-side AI proxy (`OpenAI`, `Gemini`, or OpenAI-compatible) with persistent threads, conversation deletion, rate limiting, crisis escalation (`112`), and honest setup state when `AI_API_KEY` is absent.
- **Emotional Echo:** Real analytics derived strictly from the authenticated user's stored check-ins (7d/30d intensity rhythms, mood distribution, non-diagnostic recurring note words when `>= 3` notes exist, consent toggle).
- **Inner Space — Seven Inner Worlds:** Cosmic deep-midnight contemplative experience featuring an interactive silhouette with 7 luminous points, historical context, **Science Lens**, Yoga Studio, Pranayama, Meditation Sanctuary, Wisdom Library, Gratitude & Purpose, Science Behind Stillness, optional 7-minute daily practice (no guilt/streaks), user-controlled Web Audio soundscapes (never autoplays), and **My Inner Atlas**.
- **Recovery Room & Human Support:** Interactive breathing timers, 5-4-3-2-1 grounding, guided body unclench with session logging, and honest human support pathways without fabricated counsellor schedules.

---

## Prerequisites
- **Node.js** 20+ (tested on `v24.11.0`)
- **Python** 3.12.5
- **PostgreSQL 19** running locally with database `mindcare_db`

---

## 1. Database & Backend Setup
1. Ensure PostgreSQL is running and create the database if needed:
   ```sql
   CREATE DATABASE mindcare_db;
   ```
2. Configure `MindCare-2/backend/.env` from `backend/.env.example`:
   ```env
   DATABASE_URL=postgresql+psycopg://postgres:<YOUR_PASSWORD>@localhost:5432/mindcare_db
   ```
   Optional: configure `AI_PROVIDER` + `AI_API_KEY` for live AI Companion replies, and `SMTP_*` variables for live password-reset email delivery.
3. Activate the backend virtual environment, apply Alembic migrations, and run the API:
   ```powershell
   cd MindCare-2/backend
   .\.venv\Scripts\python.exe -m alembic upgrade head
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   API docs are available at `http://127.0.0.1:8000/docs` and health check at `http://127.0.0.1:8000/api/health`.

---

## 2. Frontend Setup
From `MindCare-2/`:
```powershell
npm install
npm run dev
```
Open `http://localhost:5173/`. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## 3. Running Tests & Production Build
- **Backend tests (`pytest`):**
  ```powershell
  cd MindCare-2/backend
  .\.venv\Scripts\python.exe -m pytest -v
  ```
- **Frontend tests, strict TypeScript & build:**
  ```powershell
  cd MindCare-2
  npx tsc --noEmit
  npm test
  npm run build
  ```

---

## API Overview
- **Health:** `GET /api/health`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- **Users & Privacy:** `GET/PATCH /api/users/me`, `POST /api/users/me/onboarding`, `POST /api/users/me/change-password`, `GET /api/users/me/export`, `DELETE /api/users/me`
- **Emotion Studio:** `GET/POST /api/checkins`, `PATCH/DELETE /api/checkins/{id}`
- **Journal:** `GET/POST /api/journal`, `GET /api/journal/export`, `PATCH/DELETE /api/journal/{id}`
- **Emotional Echo:** `GET /api/insights?range=7d|30d`
- **AI Companion:** `GET /api/companion/status`, `GET/POST /api/companion/conversations`, `GET/DELETE /api/companion/conversations/{id}`, `POST /api/companion/conversations/{id}/messages`
- **Recovery & Support:** `GET/POST /api/recovery/sessions`, `GET /api/support/resources`
- **Inner Space:** `GET/PATCH /api/inner-space`, `POST/DELETE /api/inner-space/reflections`

---

## 4. Production Deployment (Neon + Render + Vercel)

### Live Service URLs (Replace Placeholders After Deploying)
- **Live Frontend URL (Vercel):** `https://<your-vercel-app>.vercel.app`
- **Backend API URL (Render):** `https://<your-render-service>.onrender.com`
- **API Documentation URL (Swagger):** `https://<your-render-service>.onrender.com/docs`

### Step A — Neon PostgreSQL
1. Create a Neon project and database (e.g., `mindcare_db`).
2. Copy the pooled or direct PostgreSQL connection string (`postgresql://...?sslmode=require`). MindCare automatically normalizes `postgresql://` / `postgres://` to `postgresql+psycopg://` for `psycopg` 3.
3. Run Alembic migrations against your Neon database from `MindCare-2/backend` (or Render Shell):
   ```powershell
   $env:DATABASE_URL="postgresql+psycopg://<user>:<password>@<neon-host>/<db>?sslmode=require"
   .\.venv\Scripts\python.exe -m alembic upgrade head
   ```

### Step B — Backend on Render (`render.yaml`)
- **Root Directory:** `backend`
- **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/health`
- **Required Render Environment Variables:**
  - `APP_ENV=production`
  - `DEBUG=false`
  - `DATABASE_URL` *(Neon connection string with `?sslmode=require`)*
  - `FRONTEND_URL=https://<your-vercel-app>.vercel.app`
  - `CORS_ORIGINS=["https://<your-vercel-app>.vercel.app"]`
  - `TRUSTED_HOSTS=["<your-render-service>.onrender.com"]`
  - `COOKIE_SECURE=true`
  - `COOKIE_SAMESITE=none` *(required for cross-origin HTTPS cookies between Vercel and Render)*
  - `CSRF_ENABLED=true`
- **Optional Render Environment Variables:**
  - `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` — Leave `AI_API_KEY` empty to run Companion in transparent **Local reflection mode** (rule-based prompts, never advertised as live AI).
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_USE_TLS` — Password-reset email delivery is unavailable until SMTP is configured.

### Step C — Frontend on Vercel (`vercel.json`)
- **Root Directory:** `.`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Required Vercel Environment Variable:**
  - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
