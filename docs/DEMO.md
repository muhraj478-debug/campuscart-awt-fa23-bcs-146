# Demonstration walkthrough

## Start

Run `npm ci`, `npm run setup`, and `npm run dev`. Wait for the database, API, and Next.js to report ready. Open http://localhost:3100.

## 1. Marketplace and React

Browse the product cards. Select Books, search for “wireless headphones,” try price sorting, then open Filters and set a maximum price. Toggle dark mode and reload to demonstrate browser storage. Open a product to show a dynamic Next.js route.

Explain: product cards receive props; state changes after click/change events; effects fetch the matching API data; loading, empty, and error states render conditionally.

## 2. Student account and shopping

Sign in with the student demo account. Add headphones to the cart, increase quantity, choose Library pickup, and place an order. Open My orders and point out the order reference, snapshot prices, total, pickup location, and status.

Explain: users and carts persist in MongoDB. The backend reads current product prices and checks quantities. A transaction creates the order, adjusts inventory, and clears the cart together. An idempotency key prevents a repeated checkout request from creating another order.

## 3. Private notes and hooks

Create a note, edit it, complete it, and filter completed notes. Search notes and export the text file. Delete only the note you created during the demonstration.

Explain: useRef focuses the title; useMemo derives filtered notes; useCallback keeps shared handlers stable; useContext shares account/cart/theme state. Effects clean up timers and aborted catalog fetches.

## 4. Admin workflow

Sign out and sign in as administrator. Open Manage inventory. Add a product, edit its quantity/price, and export CSV. Open campus orders, mark the student order Ready, then Complete pickup. A completed order cannot be cancelled. Remove only the sample product you created for the demonstration.

Explain: the API checks the logged-in user's database role. Hiding the menu alone is not authorization. Orders populate buyer records and products populate seller records.

## 5. Angular companion

Open Angular catalog. Search for the keyboard, add it twice, and show that the shared cart count updates in both components. Toggle “Take a break” to reveal the last-seen display. Clear the learning cart.

Explain: the parent passes each product through Input, the child emits Output events, the cart service shares state, ngFor renders lists, ngIf handles conditions, and ngClass/ngStyle change the status display. This learning cart does not create pickup orders; return to Next.js for real checkout.

## 6. Core Node and TypeScript

In another terminal run:

```powershell
npm run basic-server
```

Open http://localhost:4200/greet?name=Muhammad and http://localhost:4200/math?a=5&b=10. This server uses only core HTTP and URL modules.

```powershell
npm run notes -- create demo "First revision note"
npm run notes -- view demo
npm run notes -- append demo "Review middleware order"
npm run notes -- delete demo
npm run inventory-demo
```

Show the TypeScript interfaces, enum, union type, generic inventory class, and type guard in `packages/shared/src/index.ts`.

## 7. Verification

Show `npm test`, `npm run typecheck`, and the lab concepts page. For browser checks, first build, install Playwright Chromium, and run `npm run test:e2e` with the ordinary development server stopped so ports 3100/4100 are free. The browser test creates its own isolated database.
