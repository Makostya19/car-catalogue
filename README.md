# Harbor Motors: used car export catalogue

**Live demo:** https://car-catalogue-teal.vercel.app
**API:** https://car-catalogue-5oet.onrender.com/api/health

> The API runs on a free Render instance, so the first request after a pause can take up to a minute.

| Role  | Email                | Password   |
| ----- | -------------------- | ---------- |
| Admin | admin@carexport.test | Admin12345 |
| User  | user@carexport.test  | User12345  |

## What it does

- Public catalogue of cars for export with search, filters (brand, model, year, price, mileage, fuel, transmission, body type), sorting and pagination. Filters are kept in the URL.
- Car details page with image gallery, specifications and export information.
- Registration and login with JWT, roles: visitor, user, admin.
- **Favorites:** users save cars and see them on their favorites page. Cars that stop being listed stay marked as no longer available.
- **Dashboards:** users see saved cars and basic stats; admins see cars by status, users, favorites and recent status changes.
- **Admin panel:** create, edit and archive cars, upload several images, change statuses along valid transitions with a history log, manage user roles and block users.
- **Mobile adaptive layout:** filter drawer, mobile menu, tables that turn into cards on small screens.

## Tech stack

React (Vite), React Router, Node.js, Express, PostgreSQL (Neon), Zod, JWT, bcrypt, multer.
Deployed: frontend on Vercel, API on Render, database on Neon.

## Demo limitations

- Uploaded car photos are stored on the server disk, which Render clears on every deploy. The seeded demo cars keep their images because those files are part of the repository.
- The demo admin account is public, so data may be changed by other visitors. The seed script (`npm run db:seed` in `backend`) restores the original data.

---
