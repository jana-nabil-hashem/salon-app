# Salon Jana

Salon booking app. Three independent apps, each with its own packages.

| Folder | What it is | Address |
|---|---|---|
| `backend/` | API (Express + TypeScript) and database scripts | http://localhost:4000 |
| `frontend/website/` | Public website (Next.js, English and Arabic) | http://localhost:3001 |
| `frontend/dashboard/` | Admin dashboard (React, preview) | http://localhost:5173 |

The website and dashboard read services and team from the backend.

Booking goes website -> backend -> Supabase. The backend rechecks the chosen
time, saves it with `create_booking` and emails the customer and owner.

| API route (under `/api/v1`) | Purpose |
|---|---|
| `GET /catalog` | Services and team |
| `GET /services/:serviceId/staff` | Stylists for a service |
| `GET /availability?serviceId&staffId&date` | Free times |
| `POST /bookings` | Create a booking (10 per hour per address) |

## Run

Open one terminal per app. Run `npm install` in each folder the first time.

```bash
cd backend && npm run dev
```

```bash
cd frontend/website && npm run dev
```

```bash
cd frontend/dashboard && npm run dev
```

Settings are in `backend/.env` (see `backend/.env.example`). Never commit it.

## Check

Run inside each folder: `npm run typecheck` and `npm run lint`.
Backend also has `npm run test`; website and dashboard have `npm run build`.

## Shared code

The website and dashboard each keep a copy in `src/shared/`. Change both
together. `catalog.ts` and `booking.ts` must also match the files in `backend/src/shared/`,
and the website copies of `schemas.ts` and `format.ts` must match too.
