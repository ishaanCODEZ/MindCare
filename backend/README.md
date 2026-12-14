# MindCare Backend (FastAPI + PostgreSQL 19)

Modular FastAPI backend for MindCare using Python 3.12.5, SQLAlchemy 2.x, `psycopg` 3, Alembic, Pydantic Settings, and Argon2id password hashing.

## Environment Variables (`backend/.env`)
Copy `.env.example` to `.env` and configure:
- `DATABASE_URL`: `postgresql+psycopg://<username>:<password>@localhost:5432/mindcare_db`
- `CORS_ORIGINS`: `["http://localhost:5173"]`
- `FRONTEND_URL`: `http://localhost:5173`
- `COOKIE_SECURE`: `false` for local HTTP dev, `true` in HTTPS production
- `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`: optional server-side LLM configuration
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_USE_TLS`: optional SMTP delivery for password resets

## Database Migrations (Alembic)
```powershell
cd MindCare-2/backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

## Run Server
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## Run Tests
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```
