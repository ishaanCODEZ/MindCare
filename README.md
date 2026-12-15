<div align="center">

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&height=230&color=0:17110e,55:3a2117,100:d96532&text=mindcare&fontColor=f8eee6&fontSize=58&fontAlignY=38&desc=FEEL%20UNDERSTOOD%20%E2%80%A2%20STUDENT%20EMOTIONAL%20WELLBEING%20PLATFORM&descSize=13&descColor=f2e9df&descAlignY=60&animation=fadeIn" alt="MindCare Banner" />

<p>
  <strong>A calm, browser-based emotional wellbeing demo built with React, TypeScript, and Vite.</strong>
</p>

<p>
  <img src="https://img.shields.io/badge/STATUS-PUBLIC_DEMO_(V1.0)-d96532?style=for-the-badge&labelColor=17110e" alt="Status: v1.0" />
  <img src="https://img.shields.io/badge/FRONTEND-REACT_18_%2B_TYPESCRIPT-f2e9df?style=for-the-badge&labelColor=211914" alt="React + TypeScript" />
  <img src="https://img.shields.io/badge/BACKEND-FASTAPI_%2B_PYTHON_3.12-d96532?style=for-the-badge&labelColor=17110e" alt="FastAPI" />
  <img src="https://img.shields.io/badge/MODE-PUBLIC_DEMO-d96532?style=for-the-badge&labelColor=17110e" alt="Public demo mode" />
</p>

<p>
  <img src="https://img.shields.io/badge/TypeScript-Strict_Mode-f2e9df?style=flat-square&labelColor=211914" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/Auth-Browser_Demo-f2e9df?style=flat-square&labelColor=211914" alt="Browser demo authentication" />
</p>

<br/>

| Surface | URL | Status |
|---|---|---|
| **Live Demo (Vercel)** | https://mind-care-psi.vercel.app | *Redeploy latest `main` branch to publish demo-login update* |

</div>

---

## Overview

**MindCare** is a public, frontend-only demonstration of a student emotional wellbeing experience, designed around an editorial espresso, burnt-orange, and warm-ivory visual identity.

### Public demo access
- Open the live demo and choose **Sign in** or **Create your space**.
- Enter any non-empty username and password.
- No email verification, PostgreSQL, Render backend, SMTP, or paid AI key is required to enter the demo.
- Demo session and sample activity are stored in the current browser using `localStorage`.
- Journal entries, mood check-ins, and demo reflections remain in that browser and are not synced across devices.

> **Demo privacy notice:** This is a portfolio/college-project demonstration, not a secure account service. Do not enter real passwords or sensitive personal/medical information. Browser storage is not a secure private vault. MindCare is not therapy, diagnosis, or an emergency service.

> **Honest Scope & Wellbeing Boundaries:** MindCare is a personal reflection and emotional awareness platform—**not** a licensed therapist, medical doctor, diagnostic tool, or emergency crisis service. When explicit crisis or self-harm language is detected, MindCare immediately surfaces human emergency support guidance (`112` in India and local emergency services).

---

## Key Features

### 1. Simple Demo Access
- Standalone `/login` and `/register` pages preserve the MindCare visual design.
- Any non-empty username and password opens a local demo session.
- Session state is stored in this browser; no password is stored.
- Password reset and email delivery are not part of public demo mode.

### 2. Five-Theme Editorial System
Switchable live without reload and persisted locally:
- **Ember** *(Signature espresso, burnt orange & warm ivory)*
- **Lavender Dusk** *(Violet, lavender & charcoal)*
- **Midnight Blue** *(Navy, muted blue & cool grey)*
- **Rose Therapy** *(Dusty rose, blush & cocoa)*
- **Soft Paper** *(Warm cream, terracotta & dark brown)*
- Plus **Match system appearance** (`prefers-color-scheme`).

### 3. Core Wellbeing Modules (Browser Demo Storage)
- **Emotion Studio:** Log 8 canonical moods, intensity (`1–5`), optional reflections, inline edit/delete, and personal history.
- **Private Journal:** Create, edit, delete, search (`?q=`), mood-filter, and export reflections as JSON. Private by default and never written to server logs.
- **Emotional Echo:** Descriptive 7-day and 30-day intensity charts, mood distribution, and recurring note words (only surfaced with `>= 3` notes, never framed as diagnoses or proven causes).
- **AI Companion:** Works out of the box in **Local reflection mode** (transparent rule-based prompts requiring zero API credits) or connects to server-side `OpenAI` / `Gemini` / OpenAI-compatible providers when `AI_API_KEY` is set—with persistent conversation threads and crisis escalation.
- **Inner Space — Seven Inner Worlds:** Cosmic deep-midnight contemplative experience featuring an interactive silhouette with 7 luminous points, historical/yogic context, a transparent **Science Lens** (explicitly clarifying chakras are traditional concepts rather than anatomical structures), Yoga Studio, Pranayama, Meditation Sanctuary, Wisdom Library, Gratitude & Purpose, an optional 7-minute daily practice (no guilt or streaks), non-autoplay Web Audio soundscapes, and **My Inner Atlas**.
- **Recovery Room & Human Support:** Selectable breathing timers (`4–6`, `4–4–4`, `4–7–8`), interactive `5-4-3-2-1` sensory grounding, guided body unclench with session logging, and honest support resources without fabricated counsellor schedules.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript (Strict), Vite 6, React Router, Tailwind CSS 3, Framer Motion, Recharts, Lucide Icons |
| **Demo data** | Browser `localStorage` with local mock API responses |
| **Testing** | Vitest + React Testing Library |

---

## System Architecture

```mermaid
flowchart LR
    U["Browser (React + Vite on Vercel)"] --> DEMO["Local demo session + localStorage data"]
    DEMO --> LOCAL["Rule-based local reflection demo"]
```

---

## Screenshots

> *Visual screenshots can be added after the public demo deployment is refreshed.*

| View | Preview Status |
|---|---|
| Landing & 5-Theme Switcher | *Pending live capture* |
| Emotion Studio & Emotional Echo | *Pending live capture* |
| Inner Space — Seven Inner Worlds | *Pending live capture* |

---

## Local Development Setup

### Prerequisites
- **Node.js** 20+

```powershell
npm install
npm run dev
```

Open `http://localhost:5173/`. The public demo does not require the backend or a database.

---

## Testing

The TypeScript project check passed in the preparation environment. A full Vite production build could not be completed here because the uploaded Windows `node_modules` archive does not include the Linux Rollup optional binary. Vercel will install dependencies for its own build. Verify the deployment status in Vercel after importing the updated repository.

---

## Deploy the public demo on Vercel

1. Push the updated project to the GitHub `main` branch.
2. In Vercel, import `ishaanCODEZ/MindCare`.
3. Keep **Root Directory** as the repository root.
4. Framework preset: **Vite**.
5. Build command: `npm run build`.
6. Output directory: `dist`.
7. No environment variables are required for the public demo.
8. Deploy. After the deployment succeeds, use the Vercel production URL above.

Vercel is configured with `vercel.json` to route direct page visits (such as `/login` and `/register`) back to the React application.

The legacy FastAPI backend folder is retained in the repository for reference, but the public demo frontend does not require it.
