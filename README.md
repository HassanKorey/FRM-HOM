# FarmToHome

A marketplace for Nigerian produce that connects **verified farmers** with
**verified buyers** (restaurants, bakeries, hotels, supermarkets, caterers,
households and similar). Buyers send inquiries; there is no checkout, payment or
delivery in the app.

| Folder | What | Owner |
|--------|------|-------|
| `frontend/` | Next.js (App Router) + TypeScript frontend | frontend developer |
| `mock-api/` | **Dev-only** mock of the API contract (Express, JSON file storage). Never deploy. | frontend developer |
| `backend/` | The real API | backend developer (do not touch from the frontend) |
| `docs/` | `PLAN.md`, `API_CONTRACT.md` (source of truth), `DECISIONS.md`, `DESIGN_SYSTEM.md` | both |

## Requirements

- Node.js 20.9 or newer (developed on Node 24)
- npm

## First-time setup

```bash
npm run install:all                 # installs frontend/ and mock-api/
cp frontend/.env.example frontend/.env.local
```

`frontend/.env.local`:

```ini
API_BASE_URL=http://localhost:4000      # mock API; change to the real backend URL later
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_ENABLE_DEV_TOOLS=true       # local only: shows the /dev page
NEXT_PUBLIC_CONTACT_EMAIL=              # optional; footer hides contact when empty
NEXT_PUBLIC_CONTACT_PHONE=
```

## Run

Two terminals, from the repo root:

```bash
npm run mock          # mock API on http://localhost:4000 (starts EMPTY: no products)
npm run dev           # frontend on http://localhost:3000
```

Optional test accounts (never creates products):

```bash
npm run mock:seed-users
```

| Email | Role | Status |
|-------|------|--------|
| `farmer.verified@test.farmtohome.local` | farmer | verified |
| `farmer.pending@test.farmtohome.local` | farmer | pending |
| `buyer.verified@test.farmtohome.local` | buyer | verified |
| `buyer.unverified@test.farmtohome.local` | buyer | unverified |

Password for all: `ChangeMe123!`

Wipe the mock database and uploads: `npm run mock:reset`.

### Approving accounts in development

Open <http://localhost:3000/dev> (only when `NEXT_PUBLIC_ENABLE_DEV_TOOLS=true`).
It lists every user in the mock API and lets you approve, reject (with a note),
or reset a user's verification status. In production, review happens in the
backend's admin tool.

The mock sends no email. To test **password reset**, use "Forgot password?" on the
sign-in page, then open `/dev` and click **Show password reset link** on that user
(the mock API also prints the link in its terminal).

## Switching to the real backend

Set `API_BASE_URL` to the backend's base URL and restart the frontend. Nothing
else changes: the browser always calls `/api/v1/...` and `/files/...`, and
Next.js rewrites them to `API_BASE_URL`. Set `NEXT_PUBLIC_ENABLE_DEV_TOOLS=false`.

## Checks

```bash
cd frontend
npm run typecheck
npm run lint
npm run test        # Vitest: format, phone, image resize helpers, zod schemas
npm run build
```

Or all at once from the root: `npm run check`.

### End-to-end tests (Playwright)

Two browser tests in `frontend/e2e/`: a farmer registers, gets verified and
publishes a listing that appears in the catalog; and a user resets a forgotten
password from the reset link.

```bash
cd frontend
npx playwright install chromium   # first time only
npm run build                     # the tests use the production build
npm run e2e                       # starts its own mock API + app, then runs the tests
npm run e2e:report                # open the HTML report (traces on failure)
```

The tests start a mock API on port 4000 with a throwaway database (your dev data
is never touched) and the app on port 3100. Stop `npm run mock` first, because
port 4000 must be free.

## How the frontend talks to the backend

- Types mirroring the contract: `frontend/src/types/api.ts`.
- One typed API layer: `frontend/src/lib/api/` (pages never call `fetch` directly).
  - Browser: `client.ts` → `/api/v1/...` with `credentials: "include"`.
  - Server components (landing, catalog, product page): `server.ts` → `API_BASE_URL/v1/...`, revalidated every 30 s.
- Session: `ftn_session` HttpOnly cookie set by the backend. The frontend never reads or stores tokens.
- Errors follow the contract: `401` → login, `403 NOT_VERIFIED` → verification page, `422` → `error.fields` mapped onto form fields.

## End-to-end check (fresh, empty database)

1. `npm run mock:reset`, then `npm run mock` and `npm run dev`.
2. `/products` and `/` show empty states, no products.
3. Register a farmer at `/register/farmer`, complete the profile, upload an ID and a farm photo, submit. Status: "Under review".
4. Approve the farmer at `/dev`.
5. As the farmer, `/farmer/listings/new`: add photos, fill in details, publish.
6. The listing appears on `/products` and `/products/{id}` with the farmer's Verified badge.
7. Sign out. Register a buyer, verify at `/dev`, open the listing, send an inquiry.
8. Sign in as the farmer, `/farmer/inquiries`, accept. Both sides now see each other's name and phone number.
