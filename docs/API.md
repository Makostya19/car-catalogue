# API reference

Base URL: `http://localhost:4000/api`. All bodies are JSON unless noted. Send the token as `Authorization: Bearer <JWT>`.

Success: `{ "success": true, "data": ... }`.
Error: `{ "success": false, "message": "...", "errors": [{ "field": "email", "message": "..." }] }`.
Codes: 400 validation, 401 missing/invalid token or bad login, 403 wrong role or blocked account, 404 not found, 409 conflict (duplicate email/VIN/favorite, invalid status transition), 500 unexpected.

Paginated responses use `data: { items, page, limit, total, totalPages }`. `limit` is 1 to 50.

## Auth

### POST /auth/register (public)
Request: `{ "name": "Kim Min", "email": "kim@example.com", "password": "password123" }`
Response 201: `{ "data": { "id": 3, "name": "Kim Min", "email": "kim@example.com", "role": "user", "isActive": true, "token": "eyJ..." } }`
Errors: 400 (name 2-80 chars, valid email, password 8+), 409 email already registered.

### POST /auth/login (public)
Request: `{ "email": "kim@example.com", "password": "password123" }`
Response 200: same shape as register. 401 `Invalid email or password` for any wrong credential, 403 if the account is blocked.

### GET /auth/me (authenticated)
Response 200: `{ "data": { "id": 3, "name": "Kim Min", "email": "...", "role": "user", "isActive": true, "createdAt": "..." } }`

## Public catalogue

### GET /cars (public)
Only `available` and `reserved` cars are returned.
Query: `page`, `limit`, `search` (every word must match brand, model, generation, VIN or description), `brand`, `model`, `yearMin`, `yearMax`, `priceMin`, `priceMax`, `mileageMin`, `mileageMax`, `fuelType` (petrol|diesel|hybrid|electric|lpg), `transmission` (automatic|manual), `bodyType`, `status` (available|reserved), `sort` (newest|price_asc|price_desc|year_desc|mileage_asc|status).
Example: `GET /cars?brand=Kia&priceMax=30000&sort=price_asc&page=1&limit=12`
Response 200: `{ "data": { "items": [{ "id": 2, "brand": "Kia", "model": "K5", "year": 2022, "priceUsd": 19800, "mileageKm": 31000, "fuelType": "petrol", "transmission": "automatic", "status": "available", "mainImage": "/uploads/seed-2.svg", "...": "..." }], "page": 1, "limit": 12, "total": 7, "totalPages": 1 } }`
Errors: 400 for `page=0`, `limit=500`, unknown `sort`, `priceMin > priceMax`, non-public `status`.

### GET /cars/meta/filters (public, extra)
Brands and models of publicly visible cars, used to fill the filter dropdowns.
Response 200: `{ "data": { "brands": [{ "brand": "Kia", "count": 6, "models": ["K5", "Sorento"] }] } }`

### GET /cars/:id (public)
Response 200: full car with `images: [{ id, imageUrl, isMain, sortOrder }]`. 404 for draft, sold, archived or unknown ids.

## Favorites (User, Admin)

### GET /favorites
Query: `page`, `limit`. Response: paginated cars plus `favoritedAt` and `unavailable` (true when the car is no longer public, so the UI can offer removal).

### GET /favorites/ids (extra)
Response: `{ "data": [1, 3, 4] }` used to show the heart state on cards.

### POST /favorites/:carId
Response 201: `{ "data": { "id": 7, "carId": 3, "createdAt": "..." } }`. 404 if the car is not available or reserved, 409 if already saved.

### DELETE /favorites/:carId
Response 200: `{ "success": true, "message": "Removed from favorites" }`. 404 if not saved.

## Dashboards

### GET /dashboard/me (User, Admin)
Response 200: `{ "data": { "favoritesCount": 5, "availableCount": 5, "averagePriceUsd": 33600, "latestFavorites": [ ...up to 6 cars ] } }`

### GET /admin/dashboard (Admin)
Response 200: `{ "data": { "cars": { "total": 24, "byStatus": { "draft": 1, "available": 18, "reserved": 2, "sold": 1, "archived": 1 } }, "users": { "total": 2, "active": 2, "admins": 1 }, "favorites": { "total": 5 }, "topFavorited": [ { "id": 1, "brand": "Hyundai", "model": "Sonata", "favoritesCount": 1 } ], "recentStatusChanges": [ ... ] } }`

## Admin: cars (Admin only)

### GET /admin/cars (extra)
Same query as `GET /cars`, but every status is visible and `status` accepts all five values.

### GET /admin/cars/:id (extra), GET /admin/cars/:id/history (extra)
Car with images in any status; status history `[{ id, oldStatus, newStatus, comment, changedBy, createdAt }]`, newest first.

### POST /admin/cars
`multipart/form-data`. Fields: `brand`*, `model`*, `year`* (1980 to next year), `priceUsd`* (> 0), `mileageKm`* (>= 0), `fuelType`*, `transmission`*, `generation`, `vin` (11-17 alphanumeric, unique), `bodyType`, `engineVolume`, `driveType` (fwd|rwd|awd|4wd), `color`, `locationCountry` (default South Korea), `locationCity`, `description`, `exportNotes`, `status` (`draft` default, or `available`), `images` (up to 10 files, jpg/png/webp, 5 MB each; first one becomes the main image).
Response 201: the created car with images. Errors: 400 validation or bad file type/size, 409 duplicate VIN.

### PUT /admin/cars/:id
`multipart/form-data` with the same car fields (status is not changed here). Extra fields: `images` (new files), `removeImageIds` (comma-separated image ids), `mainImageId`.
Response 200: updated car. 404 unknown car.

### PATCH /admin/cars/:id/status
Request: `{ "status": "reserved", "comment": "Buyer deposit received" }`
Response 200: updated car. Every change writes a `car_status_history` row.
Valid transitions: draft to available/archived; available to reserved/sold/archived; reserved to available/sold/archived; sold to archived; archived to draft.
Errors: 400 unknown status, 409 invalid transition (message lists the allowed ones).

### DELETE /admin/cars/:id
Archives the car (soft delete, history kept). Response 200: `{ "success": true, "message": "Car archived" }`. 409 if already archived.

## Admin: users (Admin only)

### GET /admin/users
Query: `page`, `limit`, `search` (name or email), `role` (user|admin). Items: `{ id, name, email, role, isActive, createdAt, favoritesCount }`.

### PATCH /admin/users/:id/role
Request: `{ "role": "admin" }`. Response 200: updated user. 400 when an admin tries to remove their own admin role.

### PATCH /admin/users/:id/status (extra)
Request: `{ "isActive": false }`. Blocked users get 403 on every authenticated request and cannot log in. 400 when blocking yourself.
