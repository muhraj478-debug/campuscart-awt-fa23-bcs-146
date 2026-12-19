# Architecture and data design

## Request path

```mermaid
flowchart TD
  Browser["Browser"] --> Web["Next.js UI and API gateway"]
  Web --> API["Express REST API"]
  Angular["Angular companion"] --> Web
  API --> DB["MongoDB replica set"]
  API --> Files["Private logs and note exports"]
```

The main frontend is Next.js App Router with typed React client components. Server-rendered layouts/pages provide the route structure; client components handle interactive forms and API state. The gateway at `app/api/[...path]/route.ts` keeps browser requests same-origin, forwards a bounded body, preserves Origin and cookies, and streams API responses. The gateway destination is a server-controlled setting. No database secrets are included in client bundles.

Express validates inputs with Zod, authenticates sessions, enforces roles/ownership, and calls Mongoose. The API uses a real Node HTTP server and modular routers. Helmet supplies API security headers. JSON and URL-encoded parsers are size-limited. Request logs contain timestamp, method, path, status, and duration, without cookies, passwords, authorization headers, request bodies, or raw query strings.

## Database relationships

| Collection | Important fields                                                                 | Relationships / rules                                                                                     |
| ---------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| User       | name, email, password hash, role, timestamps                                     | Email unique; password excluded by default; registration always student                                   |
| Session    | jti, user, expiresAt                                                             | References User; unique session identifier; TTL index; checked on each protected request                  |
| Product    | name, description, price, category, quantity, image, featured, archived, seedKey | References seller User; nonnegative integer stock; category enum; inStock virtual; stable hidden seed key |
| Cart       | user, items(product, quantity), timestamps                                       | One cart per User; Product refs; quantities 1–20; concurrent edits use a transaction                      |
| Order      | reference, user, checkoutKey, items, total, status, pickup, timestamps           | References buyer User; item snapshots preserve original name/price; unique user + checkoutKey             |
| Note       | user, title, content, completed, timestamps                                      | Only its owner can list/edit/delete/export it                                                             |

Product seller and order buyer references use `populate` to return readable related data. Products are archived when removed so old order references and cancellation stock restoration remain valid. Archived products already in a cart remain visible as unavailable so their owner can remove them.

## Authentication and authorization

Passwords are hashed with bcrypt (12 rounds). Login creates an expiring JWT and a matching server session record. The cookie is HttpOnly, SameSite=Lax, restricted to `/api`, and Secure when configured for HTTPS. The API verifies JWT issuer/audience/algorithm/expiry, checks the active session in MongoDB, and loads the current user role from the database. Logout deletes that session, so reusing its old cookie is refused.

Cookie-based mutations require the configured exact browser Origin; mismatched origins are rejected even on unauthenticated form routes. The gateway preserves that browser Origin. A bearer session token can be used by trusted API clients. Administrator middleware protects inventory mutation and inventory export. Query filters are constructed from validated primitives rather than accepted directly from request objects.

## Checkout

```mermaid
flowchart TD
  Request["Validated checkout request"] --> Existing{"Same key already used?"}
  Existing -->|Yes| Return["Return the existing order"]
  Existing -->|No| Transaction["Read cart in transaction"]
  Transaction --> Available{"All quantities available?"}
  Available -->|No| Abort["Roll back and return conflict"]
  Available -->|Yes| Commit["Adjust stock, save order, clear cart"]
  Commit --> Return
```

A request sends a pickup point and UUID idempotency key. The API loads the cart and current product prices. Conditional stock updates and order/cart writes happen in a single MongoDB transaction. Failure leaves every stock value and the cart unchanged. A unique `(user, checkoutKey)` index handles repeated requests. Monetary totals are calculated in integer cents before formatting as PKR.

## Order status

```mermaid
stateDiagram-v2
  [*] --> placed
  placed --> ready: Admin prepares pickup
  placed --> cancelled: Student or admin cancels
  ready --> completed: Admin confirms pickup
  ready --> cancelled: Admin cancels
```

Completed and cancelled orders have no further transitions. Cancellation returns quantities in a transaction; concurrent status changes cannot restore stock twice. Students can only cancel their own placed orders.

## Angular companion

The Angular application is a genuine standalone-component application built into static JavaScript with esbuild and the Angular JIT compiler. `CatalogService` fetches the public Express catalog through the same Next.js gateway. `CartService` is injected into the root, cart, and count components. Product cards accept Input and emit Output events; ngModel, ngFor, ngIf, ngClass, and ngStyle demonstrate the manual's Angular concepts. The independent learning cart does not persist or checkout; the Next.js cart handles actual orders.

## Local persistence and deployment

The local database helper downloads a real MongoDB executable and launches a single-node replica set with WiredTiger at `.data/mongo`. Shutdown skips data cleanup. Tests use fresh temporary databases, never the normal application database. Compose uses named MongoDB/API-file volumes. A single replica node demonstrates transactions; it is not high-availability infrastructure.

Public deployment needs managed operational configuration, actual administrator provisioning, and HTTPS. No production host was provisioned and no paid service was enabled. See the troubleshooting document for environment settings.

## Practical boundaries

The demo inventory view loads up to 100 catalog records; order history loads the most recent 200 visible orders. The public catalog supports server pagination up to 100 records per page. These bounded lists are suitable for the included coursework dataset. Currency is PKR, fulfillment is campus pickup, and payment is recorded outside the application at pickup. There is no payment gateway or payment-status claim.
