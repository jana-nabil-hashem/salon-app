# Salon Jana

Salon booking app. A rebuild is in progress: the original app in `src/` still handles real bookings.

## Folders

| Folder | What it is | Local address |
|---|---|---|
| `src/` | Original app, kept until the rebuild replaces it | http://localhost:3000 |
| `frontend/web/` | New public website (Next.js, English and Arabic) | http://localhost:3001 |
| `frontend/dashboard/` | New admin dashboard (React, preview only) | http://localhost:5173 |
| `backend/` | New API (Express) | http://localhost:4000/api/v1/health |
| `shared/` | Code and design tokens used by the new apps | |
| `supabase/` | Database scripts | |

## Run

Requires Node 22 or later (required by the Supabase library).

```bash
npm install
cp backend/.env.example backend/.env   # first time only
npm run dev:all                        # everything
```

Or one at a time: `npm run dev` (original app), `npm run dev:web`, `npm run dev:dashboard`, `npm run dev:api`.

## Check

```bash
npm run typecheck
npm run test
npm run lint:new
npm run build:new   # website and dashboard
npm run build       # original app
```
