# Harbor Motors: used car export catalogue

Full-stack platform for browsing and managing a used car export catalogue.
React (Vite) + Node.js/Express + PostgreSQL. Features: car catalogue with search, filters, sorting and pagination, car details with image gallery, JWT auth with roles (visitor, user, admin), favorites, user and admin dashboards, admin car and user management, car status flow with history, image upload, mobile adaptive layout.

```
backend/    Express API (routes, services, middleware, schema.sql, seed, tests)
frontend/   React app (pages, components, auth and favorites context)
docs/API.md Endpoint reference with request and response examples
```

## Quick start

Requirements: Node.js 18+ and PostgreSQL 14+ (local, or a hosted database such as Neon).

```bash
# 1. database
createdb car_catalogue

# 2. backend
cd backend
cp .env.example .env          # edit DATABASE_URL and JWT_SECRET
npm install
npm run db:migrate            # creates the tables from schema.sql
npm run db:seed               # demo data: 24 cars, 2 users (wipes existing data)
npm run dev                   # http://localhost:4000

# 3. frontend (second terminal)
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:4000
npm install
npm run dev                   # http://localhost:5173
```

### Test credentials (after `npm run db:seed`)

| Role  | Email                | Password   |
|-------|----------------------|------------|
| Admin | admin@carexport.test | Admin12345 |
| User  | user@carexport.test  | User12345  |

### Environment variables

Backend (`backend/.env`):

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | API port | 4000 |
| `DATABASE_URL` | PostgreSQL connection string | local `car_catalogue` |
| `DB_SSL` | `true` for hosted databases that need SSL (Neon) | false |
| `JWT_SECRET` | Token signing secret (required in production) | dev value |
| `JWT_EXPIRES_IN` | Token lifetime | 7d |
| `CLIENT_ORIGIN` | Allowed frontend origins, comma-separated | http://localhost:5173 |
| `MAX_FILE_MB` | Max size per uploaded image | 5 |

Frontend (`frontend/.env`): `VITE_API_URL`, the backend base URL without `/api`.

### Tests

`cd backend && npm test` runs 16 integration tests against a migrated and seeded database (auth, roles, catalogue filters/sorting/validation, car CRUD with image upload, status transitions and history, favorites, dashboards, user management, blocked users).

## Design decisions

- **Status changes** go only through `PATCH /admin/cars/:id/status`, so every change is validated against the transition table and logged in `car_status_history`. `PUT` edits car data only.
- **Delete is archive.** `DELETE /admin/cars/:id` moves the car to `archived`; it can be restored to `draft` later.
- **Public visibility:** only `available` and `reserved` cars are public. If a favorited car stops being public, it stays in the user's favorites marked "No longer listed" with a Remove button, and its link returns 404.
- **Blocked users** are checked on every request (the token alone is not enough), and an admin cannot remove their own admin role or block themselves.
- **Validation:** Zod on body, query and params; errors come back as `{ field, message }` and are shown next to the form fields.
- **Security basics:** bcrypt, JWT, helmet, rate limit on `/api/auth`, upload type and size limits, parameterized SQL.
- **Known limits:** the JWT is kept in localStorage (simple, but readable by injected scripts), and images are stored on the server disk. On hosts with an ephemeral disk (Render free plan) uploaded images disappear on redeploy; use persistent storage or an object store for production.

## Deployment notes

- Backend on Render: root directory `backend`, build `npm install`, start `npm start`, set the env vars above, run `npm run db:migrate` once. Set `CLIENT_ORIGIN` to the Vercel URL.
- Frontend on Vercel: root directory `frontend`, set `VITE_API_URL` to the backend URL. Add a rewrite of all paths to `/index.html` so React Router deep links work.

## Manual testing checklist

Covered by `npm test` are marked (auto).

Authentication
- [ ] Register with valid data (auto)
- [ ] Duplicate email rejected (auto), invalid email and short password rejected (auto)
- [ ] Login works (auto); wrong password shows a generic error (auto)
- [ ] Protected page without login redirects to the login page, and returns afterwards
- [ ] Expired or malformed token logs the user out (auto for API 401)

Roles
- [ ] Visitor cannot open favorites or dashboard (auto for API)
- [ ] User sees the Access denied page on `/admin`
- [ ] Admin can open the admin dashboard; user cannot change statuses (auto)

Cars and catalogue
- [ ] Admin creates, edits, archives a car; images upload, main image can be changed, images can be removed
- [ ] Non-image upload rejected (auto)
- [ ] Draft, archived and sold cars are hidden from the public catalogue (auto)
- [ ] Search, brand/model, price, year, mileage, fuel, transmission, body type filters work (auto for API)
- [ ] Sorting by price and year works (auto for price); pagination shows page, total and next/previous
- [ ] Filters and page are kept in the URL after reload
- [ ] Empty search result shows the empty state

Status flow
- [ ] Valid transitions succeed and invalid ones are rejected (auto); history shows on the edit page (auto for API)

Favorites and dashboards
- [ ] Heart on a card as a visitor sends you to login
- [ ] Add, duplicate prevented, remove (auto); favorites survive logout and login
- [ ] Favorite whose car was archived shows "No longer listed" (auto for API)
- [ ] User dashboard shows the right count; admin dashboard counts match the catalogue (auto)

Users
- [ ] Admin changes a role; own role is locked (auto); blocked user cannot log in or use the API (auto)

Mobile (check at 360, 768 and 1024 px)
- [ ] No horizontal scroll on public pages
- [ ] Filters open as a drawer; cards switch to one column
- [ ] Menu opens with the hamburger button
- [ ] Admin tables turn into stacked cards on small screens
