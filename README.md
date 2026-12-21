# Salon Jana

Salon booking app with MongoDB. Three independent apps, each with its own packages.

| Folder | What it is | Address |
|---|---|---|
| `backend/` | API (Express, TypeScript, MongoDB) | http://localhost:4000 |
| `frontend/website/` | Public website (Next.js, English and Arabic) | http://localhost:3001 |
| `frontend/dashboard/` | CMS (React): bookings, services, team, hours, pages and images | http://localhost:5173 |

## Online

| App | Address | Host |
|---|---|---|
| Website | https://salon-app-rouge-phi.vercel.app | Vercel (`frontend/website`) |
| Dashboard | https://salon-jana-dashboard.vercel.app | Vercel (`frontend/dashboard`) |
| API | https://salon-jana-api.onrender.com | Render (`backend`) |

Vercel publishes both apps again after each push to `main`.

## First run with MongoDB Atlas

1. In Atlas, open **Network Access** and add your current IP address.
2. Put `MONGODB_URI` in `backend/.env` (see `backend/.env.example`). Never commit it.
3. Seed services, team, hours, pages, photos, gallery, FAQs and the first admin
   (safe to run again; it only adds what is missing):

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

## Sign in

`npm run db:seed` creates a super admin from `ADMIN_EMAIL` (or `OWNER_EMAIL`).
If `ADMIN_PASSWORD` is empty it generates one and writes both into
`backend/.env`. Open http://localhost:5173/login and use them. After saving the
password in a password manager you can delete the `ADMIN_PASSWORD` line.

The website home and About pages come from the CMS pages `home` and `about`.
Edit them under **Website pages** and manage pictures under **Images**. The
 website refreshes about every 30 seconds (reload twice).

The CMS also has Overview, Bookings (filter, add walk-in, resend email,
complete, no-show, cancel), Services, Team (services, working hours, time off)
and Hours (opening hours, closed dates, start-time interval, minimum notice).
Cancelling does **not** email the customer. Time off and closed dates do not
cancel existing bookings.
Starter photos are stock images (see `backend/seed/images/CREDITS.md`).

## CMS backend

Create the first admin yourself. The generated password is shown only once:

```bash
cd backend
npm run admin:create -- you@example.com First Last
```

Add `--reset-password` to replace a forgotten password.

All routes are under `/api/v1`.

| Routes | Purpose |
|---|---|
| `POST /admin/auth/login`, `refresh`, `logout`, `GET me` | Sign-in (15-minute token, rotating cookie) |
| `/admin/services`, `staff`, `pages`, `gallery`, `testimonials`, `faqs` | List, read, create, update, delete |
| `/admin/media` | Upload (field `image`: JPG, PNG, WebP, 5 MB) and manage images |
| `/admin/bookings`, `messages`, `settings`, `forms/:key` | Salon management |
| `/admin/admins`, `roles` (super admin only), `activity` | Access |
| `GET /site`, `pages`, `pages/:slug`, `services`, `team`, `gallery`, `testimonials`, `faqs`, `forms/:key` | Public content (`?lang=en` or `ar`) |
| `POST /contact` | Contact form |

Uploaded images are stored in `backend/public/uploads`. Git ignores them: back
them up together with the database.

Until the website renders extra form fields, do not make a new booking field
required: website bookings would be rejected.

## Check

Run in each folder: `npm run typecheck` and `npm run lint`. Backend:
`npm run test` (downloads a temporary MongoDB the first time). Website and
dashboard: `npm run build`.

## Shared code

The website and dashboard each keep a copy in `src/shared/`. Change both
together. `catalog.ts` and `booking.ts` must also match `backend/src/shared/`,
as must the website copies of `schemas.ts` and `format.ts`.
