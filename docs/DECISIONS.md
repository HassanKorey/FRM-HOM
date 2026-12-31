# Decisions and contract notes

Assumptions made while building the frontend and mock API, and proposed changes
to `docs/API_CONTRACT.md`. **Nothing here silently changes the contract.** Items
marked **Proposal** need the backend developer's agreement; until then the
frontend works with both the current contract and the proposal.

## Contract gaps and proposals

| # | Topic | What the contract says | What we did | Status |
|---|-------|------------------------|-------------|--------|
| C1 | Owner fetching one of their own products | `GET /v1/products/{id}` returns 404 unless public; "the owner may always see their own via `/v1/me/products`". There is no `GET /v1/me/products/{id}`. | The edit page finds the product by paging through `GET /v1/me/products` (pageSize 50, then `status=archived`). | **Proposal:** add `GET /v1/me/products/{id}` (owner only, any status). Frontend would switch to it with a one-line change in `src/lib/api/products.ts`. |
| C2 | `POST /v1/products/{id}/images` response | `201 { images }`, "appended in order". Unclear whether `images` is the new images or the full list. | Mock returns the **full ordered list**. The frontend merges the response by `id`, so it works with either. It uploads **one file per request** for per-photo progress and partial-failure retry. | **Question** for backend: confirm which. |
| C3 | Nested field names in `error.fields` | "keys match request field names". Nested fields not covered. | Dot paths: `location.state`, `location.town`, `attributes.breed`, `attributes.ageMonths`, `attributes.averageWeightKg`, `attributes.form`. The frontend maps these straight onto form fields. | **Proposal:** add this rule to the contract. |
| C4 | `POST /v1/me/verification/submit` 422 field keys | "the error `fields` object names what is missing". | Keys: `profile` (profile incomplete) and the document type (`government_id`, `farm_photo`, `business_proof`). The frontend shows all messages in a list. | **Proposal:** document these keys. |
| C5 | Editing profile while `pending` or `verified` | Only says editing is allowed when `rejected`. | Mock: `PUT /v1/me/profile` returns `403 FORBIDDEN` when `pending` (locked during review) or `verified` (changing verified details should need re-review). The UI shows the profile read-only in those states with an explanation. | **Proposal.** Alternative: allow edits when verified but move the user back to `pending`. |
| C6 | Document upload/delete outside `unverified`/`rejected` | "Allowed when status is unverified or rejected"; no error code given. | `403 FORBIDDEN` with a message. | **Proposal.** |
| C7 | Submit when already `pending` or `verified` | Not covered. | `409 CONFLICT`. | **Proposal.** |
| C8 | Archived products | `DELETE` sets `archived`; `PATCH status` cannot set `archived`. No way back defined. | Archived is terminal: `PUT`, `PATCH status` and image endpoints on an archived product return `409 CONFLICT`. Archived listings are shown read-only under the "Archived" tab. | **Proposal.** |
| C9 | Inquiry `neededBy` and `deliveryLocation` | Listed in the body; only `note` is called optional. | `neededBy` required, valid `YYYY-MM-DD`, not in the past. `deliveryLocation` required, 3–200 chars. `quantity` is not capped at `quantityAvailable` (a buyer may ask for more). | **Proposal.** |
| C10 | Inquiry status errors | Lists allowed transitions only. | Disallowed transition → `422` with `fields.status`. A party trying the other side's transition (e.g. buyer accepting) → `403 FORBIDDEN`. | **Proposal.** |
| C11 | Buyer contact shown to farmer | "farmers see the buyer's contact person". `BuyerProfile` has no phone. | `counterpartContact` for farmers = `{ name: buyer.profile.contactPersonName, phone: buyer.user.phone }`. For buyers = `{ name: farmer.user.fullName, phone: farmer.user.phone }`. | **Question** for backend: confirm. |
| C12 | Login failure | "Same error for wrong email or password." No code. | `401 UNAUTHENTICATED`, message "Email or password is incorrect." The client does not redirect on this 401. | **Proposal.** |
| C13 | `reset-password` / `forgot-password` not implemented | "May return 501 until implemented." No `code` for 501. | Mock: both endpoints are implemented (see C20). The forgot-password and reset-password pages still handle `501` with code `NOT_IMPLEMENTED`, so the backend can ship them later. | **Proposal:** add `501 NOT_IMPLEMENTED` to the error table. |
| C14 | CSRF `Origin` check with no `Origin` header | "validates the Origin header on every state-changing request". | Mock: rejects a mismatched `Origin` with `403 FORBIDDEN`; allows requests **without** an `Origin` header (curl, server-to-server). Allowed origins come from `ALLOWED_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`). Next.js rewrites forward the browser's `Origin`. | **Question:** how should the real backend treat a missing `Origin`? |
| C15 | Field lengths not in the contract | Only product name/description, `about` and `note` limits are given. | fullName 2–80; farmName/businessName 2–100; town 2–60; address 5–200; contactPersonName 2–80; contactPersonRole ≤ 60; cacNumber ≤ 20; weeklyNeedsNote ≤ 500; experienceYears 0–80; password 8–128; breed ≤ 60; ageMonths 0–600; averageWeightKg > 0 and ≤ 5000. | **Proposal:** add to contract. |
| C16 | Phone format | E.164. | Nigerian mobile only: `^\+234[789][01]\d{8}$`. | **Proposal.** |
| C17 | `pageSize` over 50 | "Max pageSize is 50." | Clamped to 50 (not a 422). | **Proposal.** |
| C18 | Public product needs an image | Rule 4: active, ≥ 1 image, farmer verified. | `GET /v1/products` and `GET /v1/products/{id}` apply all three. | Matches contract. |
| C19 | `profileComplete` | "Sets profileComplete when required fields are present." | `PUT /me/profile` validates all required fields, so `profileComplete` = a profile has been saved. | Matches contract. |
| C20 | Password reset rules | `POST /auth/reset-password` `{ token, newPassword }` → `204`. Nothing about the link, expiry or errors. | Mock: `forgot-password` creates a random token (32 bytes, base64url), stored only as a SHA-256 hash, valid for **1 hour**, **single use**; a new request replaces the old link. The email links to `{SITE_URL}/reset-password?token=…`. `reset-password` → `422` with `fields.token` when the token is unknown, expired or used, and `fields.newPassword` for 8–128 chars. On success it **signs out every session** of that user. Rate limits: 5/min on forgot, 10/min on reset. | **Proposal.** The frontend page is `/reset-password`. |
| C21 | Individual accounts (contract v0.2) | v0.1 was business-only (CAC-style proof for buyers). | Every user picks `accountType` at sign-up: `individual` or `business`, fixed afterwards. Individuals give no CAC or business details. NIN (11 digits) is required for all sellers and individual buyers; it is write-only and only `ninLast4` is returned. Individual sellers need ID + produce photo; individual buyers need no documents (ID optional). Users stored before v0.2 count as `business`. | **Proposal.** Keeps sign-up short (one extra choice), puts the identity check on the NIN. |
| C22 | Profile pictures | Not in v0.1. | `POST /v1/me/avatar` (multipart `file`, JPEG/PNG/WebP ≤ 5 MB, sniffed) and `DELETE /v1/me/avatar`, both `200 { user }`, in any verification status. Public at `/files/avatars/…`. Shown on the profile page, dashboard sidebar and a listing's "Sold by" card (`product.farmer.avatarUrl`). | **Proposal.** |

## Dev-only additions (mock API, not the real backend)

- `GET /dev/users`: lists users (id, role, name, email, status) so the `/dev` page can pick one. The contract only defines `POST /dev/users/{id}/verification`.
- `POST /dev/users/{id}/verification` requires a `note` when `status` is `rejected`.
- `GET /dev/users/{id}/password-reset`: the latest reset link for a user, because the mock sends no email (it also logs the link to its console). Kept in memory only.
- `npm run mock:reset` wipes the mock database and uploads.
- Two more seeded users, `seller.individual@` and `buyer.individual@test.farmtohome.local`, are verified individual accounts.
- The four seeded users get verification **document records without files** (enough for status screens). They never get products.

## Frontend decisions

- **Docs renamed.** `docs/PLAN` → `docs/PLAN.md`, `docs/API_Contract` → `docs/API_CONTRACT.md`, to match the names the plan uses.
- **Next.js 16 `proxy.ts`.** The plan says `middleware.ts`; Next.js 16 renamed it to `proxy`. The guard is in `frontend/src/proxy.ts` (with a `src/` directory it must sit inside `src/`). Same behaviour: redirect to `/login?next=…` when the `ftn_session` cookie is absent on `/verification`, `/farmer/*`, `/buyer/*`.
- **Auth-page redirect is client-side.** "Redirect away if logged in" uses `GET /auth/me` in the browser. Doing it in the proxy from cookie presence alone could loop on an expired cookie.
- **Form values are strings.** Number inputs are kept as strings in forms and converted to contract types in one mapper per form (`toProductInput`, `toFarmerProfile`, …). This avoids zod coercion typing issues and never loses user input.
- **Catalog filters are a plain GET form** (no client JS). On phones they collapse inside `<details>`.
- **Product gallery uses CSS scroll-snap** and anchor thumbnails (no client JS).
- **Inquiry modal is lazy-loaded** only for verified buyers.
- **Modal uses native `<dialog>`** with `showModal()` for the focus trap, Escape and backdrop.
- **Warning colour darkened** from `#B26A00` (3.9:1 on white, fails AA) to `#8A5300` on `#FDF3DC` (≈ 5.7:1). Role unchanged.
- **New listing URL.** After the first save on `/farmer/listings/new`, the URL is replaced with `/farmer/listings/{id}/edit` via `history.replaceState`, so a reload edits the draft instead of creating a second one.
- **Photos before the draft exists** are compressed immediately and held in the browser; they upload (one by one) right after the draft is created. If any fail, the draft is kept, the failed photo is marked, and it can be retried or removed.
- **Verification document photos** over 1 MB are resized to max 2000 px at 85% quality before upload (readable, but lighter on data). PDFs are sent as is.
- **Verified users cannot edit their profile** in the UI (see C5); the page says to contact support.

## Dependencies beyond the agreed list

- `@hookform/resolvers`: the official bridge between react-hook-form and zod. Needed to use zod schemas as form resolvers.
- Mock API: no extra dependencies. Passwords use `scrypt` from `node:crypto`.
