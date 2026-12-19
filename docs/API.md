# REST API reference

Base URL: **http://localhost:4100/api**, or the same-origin gateway **http://localhost:3100/api**.

Success responses use `{ "data": ... }`. Paginated catalog responses add `meta: { total, page, pages }`. Errors use `{ "error": { "message": "...", "status": 400 } }`.

Authentication uses the `campuscart_session` HttpOnly cookie issued by login/registration. REST clients can maintain a cookie jar. Send `Origin: http://localhost:3100` with cookie-authenticated mutations. The API also accepts `Authorization: Bearer <existing-session-JWT>`; tokens are not returned in JSON. Use local demonstration accounts only for coursework.

| Method      | Path                       | Access               | Purpose                                                          |
| ----------- | -------------------------- | -------------------- | ---------------------------------------------------------------- |
| GET         | `/health`                  | Public               | Database-aware liveness                                          |
| GET         | `/openapi.json`            | Public               | Importable OpenAPI description                                   |
| POST        | `/auth/register`           | Public, rate-limited | Create student account and session                               |
| POST        | `/auth/login`              | Public, rate-limited | Create session                                                   |
| GET         | `/auth/me`                 | Signed in            | Current user without password                                    |
| POST        | `/auth/logout`             | Signed in            | Revoke session and clear cookie                                  |
| GET         | `/products`                | Public               | Search/filter/sort/paginate catalog                              |
| GET         | `/products/:id`            | Public               | Product with populated seller and inStock virtual                |
| POST        | `/products`                | Admin                | Create inventory product                                         |
| PATCH / PUT | `/products/:id`            | Admin                | Update allowed product fields                                    |
| DELETE      | `/products/:id`            | Admin                | Archive product from catalog                                     |
| GET         | `/cart`                    | Signed in            | Own cart with populated products                                 |
| PUT         | `/cart`                    | Signed in            | Set quantity for one product; create line if missing             |
| DELETE      | `/cart/:productId`         | Signed in            | Remove own cart line                                             |
| GET         | `/orders`                  | Signed in            | Own orders; admin sees all; most recent 200                      |
| POST        | `/orders`                  | Signed in            | Transactional checkout; UUID Idempotency-Key required            |
| PATCH       | `/orders/:id`              | Owner/admin          | Valid status transition                                          |
| GET         | `/notes`                   | Signed in            | Own private notes                                                |
| POST        | `/notes`                   | Signed in            | Create note                                                      |
| PATCH       | `/notes/:id`               | Owner                | Edit note or completion state                                    |
| DELETE      | `/notes/:id`               | Owner                | Permanently delete own note                                      |
| GET         | `/notes/export`            | Signed in            | Text attachment of own notes                                     |
| GET         | `/dashboard`               | Signed in            | Role-aware counts, category stock, order value and recent orders |
| GET         | `/dashboard/inventory.csv` | Admin                | Inventory CSV attachment                                         |

## Payloads

Registration: `{ "name": "A Student", "email": "student@example.com", "password": "AStudentPassword!2026" }`. Names require 2–80 characters; passwords require at least 10 characters and at most 72 UTF-8 bytes. A supplied role field is rejected.

Login: `{ "email": "student@campuscart.local", "password": "CampusStudent!2026" }`.

Create product:

```json
{
  "name": "Campus notebook",
  "description": "An A5 notebook for lecture notes and revision.",
  "price": 550,
  "category": "Stationery",
  "quantity": 20,
  "image": "/products/notebook.svg",
  "featured": false
}
```

Categories: Electronics, Books, Stationery, Clothing, Food. Image values are restricted to the nine bundled SVG paths, selectable in the admin form. Prices are positive, at most PKR 1,000,000, with at most two decimal places. Quantities are integers from 0 to 10,000. PATCH and PUT accept any subset of these allowed fields; unknown fields are rejected. Product removal is archival.

Catalog query parameters:

| Parameter           | Values                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------- |
| q                   | Up to 100 characters; multiple whitespace-separated keywords all match name/description |
| category            | One of the five categories                                                              |
| minPrice / maxPrice | Nonnegative numbers                                                                     |
| inStock / featured  | `true` or `false`                                                                       |
| sort                | `newest`, `price-asc`, `price-desc`, `name`                                             |
| page                | Positive integer, default 1                                                             |
| limit               | 1–100, default 12                                                                       |

Set cart line: `{ "productId": "24-character MongoDB object ID", "quantity": 2 }`. Quantity range is 1–20 and may not exceed current stock.

Checkout: `{ "pickup": "Library · Ground floor" }` with `Idempotency-Key: <UUID>`. Other pickup options are `Main campus · Student Center` and `Hostel · Reception`. Client-supplied prices and totals are not accepted. Reusing the key returns the existing order. On stock conflict, the transaction rolls back and returns 409.

Order update: `{ "status": "ready" }`, `{ "status": "completed" }`, or `{ "status": "cancelled" }`. Students may only cancel their own placed orders. Admin transitions are placed→ready/cancelled and ready→completed/cancelled.

Note create: `{ "title": "Revision plan", "content": "Review React hooks.", "completed": false }`. Title is required (1–120), content up to 10,000, completed defaults false. PATCH accepts a subset; each mutation is scoped to its owner.

## HTTP statuses

200 success, 201 created, 400 invalid input, 401 unauthenticated/expired/revoked session, 403 role/origin denied, 404 unknown or inaccessible resource, 409 duplicate/stock/status conflict, 413 oversized body, 429 rate limit, 500 internal API error, and 502 API gateway unavailable.

## REST client examples

`docs/campuscart.http` works with the VS Code REST Client extension. The OpenAPI JSON can be imported into Postman. Cookie jars must retain `Set-Cookie` values; the body contains no token. Cookie-authenticated mutations also need the Origin header.

```powershell
curl.exe -c cookies.txt -H "Content-Type: application/json" -d '{"email":"student@campuscart.local","password":"CampusStudent!2026"}' http://localhost:4100/api/auth/login
curl.exe -b cookies.txt http://localhost:4100/api/auth/me
```

For convenient Windows quoting, the included `.http` file and UI demo are usually easier than typing JSON at a shell prompt.
