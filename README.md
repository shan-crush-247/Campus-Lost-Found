# Valluvar Campus Lost & Found

Progressive web application for reporting, searching, matching, claiming, and administering lost and found items for Valluvar College.

**Live demo:** https://shan-crush-247.github.io/Campus-Lost-Found/ (runs in demo mode; see the demo accounts below)

## Features

- **Registration and sign-in**: only `@valluvar.ac.in` email addresses can register. Accounts listed in `ADMIN_EMAILS` get the staff (admin) role.
- **Lost and found reports**: item name, category, description, photo, date and location.
- **Search**: free-text search plus type, category and status filters.
- **Smart matching**: each report is compared with open reports of the opposite type, using category, description keywords, location and date. Each match gets a score and the reasons behind it.
- **Notifications**: users are alerted to possible matches, new claims (staff), claim decisions and status changes.
- **Ownership verification**: owners submit proof on a found item, and staff approve or reject it.
- **Admin dashboard**: review claims, verify found reports, and update any item's status (Open → Ready for collection → Returned / Closed).
- **Student profiles**: photo, register number, mobile, department, programme, year, batch, section and residence, which staff use to verify claimants.
- **Recovery history**: a timeline of every status change on each item.

## Item lifecycle

| Status | Meaning |
|---|---|
| Pending review | A found report waiting for staff verification |
| Open | A lost report, or a found item verified by staff; open to matching and claims |
| Ready for collection | Staff approved an ownership claim |
| Returned | Handed over to the owner |
| Closed | Withdrawn or rejected |

## Run locally

1. Copy `.env.example` to `.env`, then set `DATABASE_URL`, `JWT_SECRET` and `ADMIN_EMAILS`.
2. Run `npm install`.
3. Run `npm run prisma:generate`.
4. Run `npm run prisma:migrate` to create the tables.
5. Run `npm run server` for the API on port 4000.
6. Run `npm run dev` for the frontend. Vite proxies `/api` and `/uploads` to the API.
7. Register with an address from `ADMIN_EMAILS` to get the staff dashboard.

The PWA production build is available through `npm run build` and `npm run preview`. To point the built frontend at a different API host, set `VITE_API_URL`.

## Deploy to GitHub Pages

Run `npm run deploy:pages`. It builds the app for the `/Campus-Lost-Found/` sub-path and publishes the output to the `gh-pages` branch, which GitHub Pages serves. Pages hosts the frontend only, so the live site always runs in demo mode.

## Demo mode

If the API server can't be reached, the app switches to demo mode: the same workflow runs in the browser with sample data stored in `localStorage`. A banner shows when demo mode is active. Demo accounts:

- Student: `arun.kumar@valluvar.ac.in` / `student123`
- Staff admin: `admin@valluvar.ac.in` / `admin1234`
