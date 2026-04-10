# Vibe Editor

AI-powered video editing assistant. Paste a transcript, 
type a command in plain English, get a professional edit plan.

## Stack
- Backend: FastAPI + PostgreSQL + Claude API
- Frontend: Next.js + Tailwind CSS
- Deploy: Railway + Vercel

## Setup

### Backend
cd backend
uv venv && source .venv/bin/activate
uv add fastapi uvicorn anthropic python-dotenv sqlmodel psycopg2-binary
cp .env.example .env  # add your keys
uvicorn main:app --reload

### Frontend
cd frontend
npm install
npm run dev
