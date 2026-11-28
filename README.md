# Salon Jana

Salon booking app with MongoDB. Three independent apps, each with its own packages.

| Folder | What it is | Address |
|---|---|---|
| `backend/` | API (Express, TypeScript, MongoDB) | http://localhost:4000 |
| `frontend/website/` | Public website (Next.js, English and Arabic) | http://localhost:3001 |
| `frontend/dashboard/` | CMS (React): read-only preview for now | http://localhost:5173 |

## First run with MongoDB Atlas

1. In Atlas, open **Network Access** and add your current IP address.
2. Put `MONGODB_URI` in `backend/.env` (see `backend/.env.example`). Never commit it.
3. Import services, team and hours (safe to run again; it only adds what is missing):

```bash
cd backend
npm install
npm run db:seed
npm run dev
```

Then, in two more terminals: `cd frontend/website && npm run dev` and
`cd frontend/dashboard && npm run dev`.

## Without Atlas

`npm run dev:local` in `backend/` uses a MongoDB stored in `backend/.local-db`.
It imports the salon data and keeps emails off. These bookings are not in Atlas.

## Booking

Free times come from salon hours, holidays, stylist hours, time off and existing
bookings (Asia/Beirut). A booking and its 5-minute time locks are saved in one
transaction; a unique index prevents double booking.

| API route (under `/api/v1`) | Purpose |
|---|---|
| `GET /catalog?lang=en` | Services and team |
| `GET /services/:serviceId/staff` | Stylists for a service |
| `GET /availability?serviceId&staffId&date` | Free times |
| `POST /bookings` | Create a booking (10 per hour per address) |

## Check

Run in each folder: `npm run typecheck` and `npm run lint`. Backend:
`npm run test` (downloads a temporary MongoDB the first time). Website and
dashboard: `npm run build`.

## Shared code

The website and dashboard each keep a copy in `src/shared/`. Change both
together. `catalog.ts` and `booking.ts` must also match `backend/src/shared/`,
as must the website copies of `schemas.ts` and `format.ts`.
