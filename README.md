# Salon Jana

Salon booking app. A rebuild is in progress: `frontend/legacy/` still handles real bookings.

```
backend/            API (Express + TypeScript)        http://localhost:4000
  src/              code, including src/shared (validation, formatting)
  supabase/         database scripts
frontend/
  website/          public website (Next.js, EN + AR)  http://localhost:3001
  dashboard/        admin dashboard (React, preview)   http://localhost:5173
  shared/           design colours and API types used by both
  legacy/           original app with booking          http://localhost:3000
```

The website and dashboard read services and team from the backend.
Booking still runs in the legacy app.

## Run

Use Node 22 or later (the Supabase library in the legacy app requires it).
Open two terminals:

```bash
cd backend
npm install      # first time
npm run dev
```

```bash
cd frontend
npm install      # first time
npm run dev      # legacy app, website and dashboard
```

Settings: `backend/.env` (see `backend/.env.example`) and
`frontend/legacy/.env.local`. Never commit either.

## Check

```bash
cd backend  && npm run typecheck && npm run test && npm run lint
cd frontend && npm run typecheck && npm run lint && npm run build && npm run build:legacy
```
