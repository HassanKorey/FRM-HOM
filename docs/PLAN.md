# FarmToHome — Next.js Frontend Plan (v2)

**Replaces** the earlier PHP restructuring plan.
**Audience:** Claude Code, working in the repo `kunmasin/FRM-HOM`.
**Scope:** The frontend, plus a dev-only mock API. A teammate builds the real backend. Everything the frontend needs from the backend is defined in `docs/API_CONTRACT.md`. Read it before writing code.

---

## 1. Product context

FarmToHome is a digital marketplace for agricultural produce in Nigeria. It connects **verified farmers** to **verified buyers** (restaurants, bakeries, hotels, supermarkets, caterers and similar businesses).

- Produce: vegetables, fruits, grains, tubers, poultry, livestock, seafood.
- Two account types, **Farmer** and **Buyer**. Each signs up, completes a profile, uploads verification documents, waits for review, and then uses their own dashboard.
- Pre-MVP. The goal is a credible, working product that supports real farmers and buyers and a grant application. Speed matters, so keep scope tight.
- Theme: **leaf green and off-white** (trust, agriculture, health). **No logo yet**: use a text wordmark.

## 2. Key decisions

| # | Decision | Why |
|---|----------|-----|
| D1 | **Next.js (App Router) + TypeScript (strict)** frontend, talking to a separate API backend over HTTP/JSON | The frontend and backend are built by two people. A contract lets them work independently. |
| D2 | The old PHP site moves to `legacy-php/` and is **not** extended. *(Removed from `master` on 2026-12-24; archived on the fork's `legacy-php` branch.)* | It has no roles, verification or structure worth keeping. |
| D3 | **No seeded or placeholder products. Ever.** Listings exist only when a farmer creates them. | "Keep it real." Fake products damage trust and mislead grant reviewers. |
| D4 | Build against a **mock API** that follows the contract exactly and starts empty | Frontend is not blocked by the backend. |
| D5 | The browser calls `/api/...`; Next.js proxies to the backend | Cookies stay first-party. No CORS or cross-site cookie problems. |
| D6 | Buying means **"Send inquiry"**, not checkout | There is no payment or delivery system. Do not fake one. |
| D7 | Verification is a status the frontend displays and guides. Approval happens in the backend (admin). | Keeps scope clear. |
| D8 | Backend logic never goes into Next.js API routes or server actions | It would blur the split with the backend developer. |

Flag any assumption you make that is not covered here, note it in the commit message and `docs/DECISIONS.md`, and continue.

## 3. "Keep it real" rules

- Zero hard-coded products, farmers, buyers, prices, counts, testimonials, ratings or statistics anywhere in the UI.
- Landing and catalog pages must look good with **no data**: clear empty states with calls to action (for example "Be among the first verified farmers to list produce").
- "Latest listings" on the landing page renders only if real listings exist.
- Do not copy any images or product data from the old PHP site.
- Product photos come only from farmer uploads. Verified-badge, counts and locations come only from API data.
- The only seed data allowed is **dev-only test users** in the mock API (section 9).

## 4. Architecture

```
Browser ──> Next.js (frontend/) ──/api/*──> Backend API (real: colleague, dev: mock-api/)
                │                                     │
                └──/files/*  (product images) <───────┘
```

**Environment variables** (`frontend/.env.example`)

```
API_BASE_URL=http://localhost:4000        # server-side only; where /api and /files are proxied
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_ENABLE_DEV_TOOLS=true         # local only; never in production
NEXT_PUBLIC_CONTACT_EMAIL=                # optional; footer shows contact only if set
NEXT_PUBLIC_CONTACT_PHONE=                # optional
```

**`next.config`**: rewrites `/api/:path*` → `${API_BASE_URL}/:path*` and `/files/:path*` → `${API_BASE_URL}/files/:path*`. Backend routes live under `/v1`, so the browser calls `/api/v1/...`.

**Data fetching**
- Public pages (landing, catalog, product detail) are **server components** that fetch from `API_BASE_URL` directly, with a short revalidation (about 30 s).
- Logged-in areas use **client components** with a typed API client and TanStack Query.
- One typed API layer in `src/lib/api/`. Pages never call `fetch` directly.
- Types in `src/types/api.ts` mirror the contract exactly. Keep them in sync.

**Auth**
- Session cookie is set by the backend (`HttpOnly`). The frontend never reads or stores tokens (no localStorage).
- `middleware.ts` redirects to `/login?next=...` when the session cookie is absent on protected routes.
- Role layouts call `GET /v1/auth/me` and redirect to the correct area if the role does not match.
- Surface contract errors consistently: `401` → login, `403 NOT_VERIFIED` → verification page with a clear message, `422` → map `error.fields` to form fields.

## 5. Routes and access

| Route | Access | Purpose |
|-------|--------|---------|
| `/` | Public | Landing |
| `/products` | Public | Catalog: search, category and state filters, sort, pagination |
| `/products/[id]` | Public | Product detail and inquiry |
| `/verification-info` | Public | What verification checks, for each side |
| `/login`, `/register`, `/register/farmer`, `/register/buyer`, `/forgot-password` | Public (redirect away if logged in) | Auth |
| `/verification` | Any logged in | Verification wizard and status |
| `/farmer/dashboard` | Farmer | Status banner, listings summary, new inquiries |
| `/farmer/profile` | Farmer | View and edit farm profile |
| `/farmer/listings` | Farmer | My listings with status filter |
| `/farmer/listings/new`, `/farmer/listings/[id]/edit` | Farmer (verified) | Create and edit a listing, with image upload |
| `/farmer/inquiries` | Farmer | Inquiries received, accept and decline |
| `/buyer/dashboard` | Buyer | Status banner, my inquiries |
| `/buyer/profile` | Buyer | View and edit business profile |
| `/buyer/inquiries` | Buyer | Inquiries sent and their status |
| `/dev` | Dev tools flag only | Mock-mode helper to change a user's verification status |
| `not-found`, `error`, `loading` | – | Global states |

## 6. Key flows

### 6.1 Register and verify

1. `/register` shows two large cards: **I'm a Farmer** and **I'm a Buyer**.
2. **Step 1, Account:** full name, email, phone, password (min 8, show/hide toggle), terms consent. Calls `POST /auth/register`, which also logs the user in.
3. **Step 2, Profile:** farmer fields or buyer fields (6.4). Calls `PUT /me/profile`.
4. **Step 3, Documents:** upload each required document with preview and remove. Calls the verification document endpoints.
5. **Step 4, Review and submit:** summary, then `POST /me/verification/submit`. Status becomes `pending`.
6. Users can leave and come back. `/verification` resumes at the first incomplete step.

**Verification states**

| Status | Badge | What the user can do |
|--------|-------|----------------------|
| `unverified` | Grey "Not verified" | Complete profile, upload documents, submit |
| `pending` | Amber "Under review" | Browse the catalog. Cannot list or send inquiries. Profile read-only. |
| `verified` | Green "Verified" with check | Farmers list products. Buyers send inquiries. |
| `rejected` | Red "Action needed" | Read the reviewer's `note`, fix, re-upload, resubmit |

Show the status in the dashboard banner and on profile pages. Public cards show the farmer's Verified badge (all public farmers are verified by definition).

### 6.2 Farmer lists a product (the core "real" flow)

1. Verified farmer opens `/farmer/listings/new`.
2. **Photos first:** add up to 6 photos from camera or gallery. Resize and compress in the browser (max 1600 px on the long side, WebP or JPEG at about 80% quality) before upload. Show per-image progress, remove, and reorder. The first image is the cover.
3. **Details:** name, category, description, price, unit (filtered by category), quantity available, minimum order, location (state and town), available-from date, and category-specific extras (livestock: breed, age, average weight; seafood: form and average weight).
4. **Save as draft** → `POST /products`, then upload images. **Publish** → `PATCH /products/{id}/status` with `active`. Publish is disabled until at least 1 photo and all required fields are valid.
5. Handle partial failure: if one image fails to upload, keep the draft, show which image failed, and allow retry.
6. After publishing, the listing is visible on `/products` and `/products/[id]`. The farmer can pause, mark sold out, edit or archive.

### 6.3 Buyer sends an inquiry

On `/products/[id]` the call-to-action depends on who is looking:

| Viewer | CTA |
|--------|-----|
| Logged out | "Sign in as a buyer to send an inquiry" |
| Farmer | Disabled: "Inquiries are for buyers" |
| Buyer, not verified | "Complete verification to send inquiries" (links to `/verification`) |
| Verified buyer | "Send inquiry" opens a modal: quantity, delivery location, needed-by date, note |

Farmers see inquiries in `/farmer/inquiries` and accept or decline. When accepted, both sides see each other's contact (`counterpartContact`). Do not show contact details before acceptance.

### 6.4 Form fields

**Farmer profile:** farm name, state (dropdown), town, address, produce categories (multi-select chips), years of experience (optional), about (optional, 500 chars).
**Buyer profile:** business name, business type (dropdown), contact person name, contact role (optional), address, state, town, CAC number (optional), weekly needs note (optional).
**Documents:** per the contract (farmer: government ID and farm photo required; buyer: business proof required).

Validation uses zod schemas mirroring contract rules, shown inline and on blur. Never lose a user's input on a failed submit. Nigerian phone input accepts `0803...` or `+234803...` and normalizes to E.164.

## 7. Design system

### 7.1 Principles
Calm, clean, trustworthy. Plenty of off-white space, green used with purpose, a clear hierarchy, large tap targets. **Mobile-first**: most users will be on phones with limited data.

### 7.2 Tokens (`src/styles/globals.css`; wire into Tailwind's theme)

```css
:root {
  --leaf-50:  #F1F8EC;
  --leaf-100: #E3F1D9;
  --leaf-200: #C8E3B4;
  --leaf-500: #4CAF50;  /* decorative only; not for text on light backgrounds */
  --leaf-600: #2E7D32;  /* primary: buttons, links, badges (white text: 5.1:1) */
  --leaf-700: #256B2A;  /* hover */
  --leaf-900: #17401C;  /* headings on light, footer */

  --bg:          #FAF8F2;  /* page background (off-white) */
  --surface:     #FFFFFF;
  --surface-alt: #F3F1E8;
  --line:        #E5E2D6;

  --ink:   #1F2A22;
  --muted: #5A665D;

  --warning: #B26A00;
  --danger:  #B3261E;

  --radius: 14px;
  --shadow: 0 10px 30px rgba(23, 64, 28, .08);
}
```

No orange. Verify WCAG AA (4.5:1 body text, 3:1 large text and UI). Adjust values if needed but keep the roles.

### 7.3 Typography
Manrope (headings) + DM Sans (body) via `next/font`, with `display: swap` and system fallbacks. Fluid sizes with `clamp()`.

### 7.4 Brand
Text wordmark "FarmToHome" with a small inline-SVG leaf, in one component (`Brand`) so a logo can replace it later. Simple `favicon.svg` (leaf) and `theme-color` meta.

### 7.5 Imagery rules
- Product photos are **farmer uploads only**.
- **Do not use AI-generated images or video of people or animals.** Do not use stock photos of people either unless the owner supplies them.
- Decoration comes from CSS/SVG: soft leaf shapes, patterns, gradients.
- Category tiles use text with simple plant-based or abstract icons. For poultry, livestock and seafood use text-only tiles. Do not draw animal illustrations.
- Every uploaded image gets alt text derived from the product name. Keep a consistent 4:3 crop on cards via `object-fit: cover`.

### 7.6 Components
Button (primary, secondary, ghost, danger; sizes; loading), Input, Select, MultiSelect chips, Textarea, PasswordInput, PhoneInput, FormField (label, hint, error), FileUpload and ImageUploader (preview, progress, reorder, remove), Stepper, RoleCard, StatusBadge, VerifiedBadge, Alert, Toast, Modal, Tabs, Pagination, ProductCard, ProductGrid, Filters (collapsible drawer on mobile), FarmerCard, InquiryCard, DataList (stacked cards on mobile), EmptyState, Skeleton, Header (with mobile menu), Footer, DashboardShell.

## 8. Project structure

```
FRM-HOM/
├── frontend/                     # Next.js app
│   ├── src/
│   │   ├── app/
│   │   │   ├── (public)/         # page.tsx, products/, products/[id]/, verification-info/
│   │   │   ├── (auth)/           # login/, register/, register/farmer/, register/buyer/, forgot-password/
│   │   │   ├── (app)/            # verification/, farmer/..., buyer/..., dev/
│   │   │   ├── layout.tsx, not-found.tsx, error.tsx, loading.tsx
│   │   ├── components/
│   │   │   ├── ui/               # button, input, select, badge, modal, stepper, toast, empty-state ...
│   │   │   ├── layout/           # header, footer, brand, dashboard-shell
│   │   │   ├── product/          # product-card, product-grid, filters, product-form, image-uploader
│   │   │   ├── verification/     # status-banner, document-upload, wizard steps
│   │   │   └── inquiry/          # inquiry-modal, inquiry-card
│   │   ├── lib/
│   │   │   ├── api/              # client.ts, errors.ts, auth.ts, profile.ts, verification.ts, products.ts, inquiries.ts
│   │   │   ├── validation/       # zod schemas
│   │   │   ├── constants.ts      # categories, units per category, states, business types, document types
│   │   │   ├── format.ts         # naira, dates, phone
│   │   │   └── image.ts          # client-side resize and compress
│   │   ├── types/api.ts          # types mirroring the contract
│   │   └── styles/globals.css
│   ├── middleware.ts
│   ├── next.config.ts
│   ├── .env.example
│   └── package.json
├── mock-api/                     # dev-only mock server (section 9)
├── backend/                      # owned by the backend developer; DO NOT TOUCH
├── docs/
│   ├── API_CONTRACT.md
│   ├── PLAN.md                   # this file
│   ├── DECISIONS.md              # assumptions and changes
│   └── DESIGN_SYSTEM.md          # tokens, components, usage
└── README.md                     # setup for both devs
```

Stack: Next.js (current stable, App Router), React, TypeScript strict, Tailwind CSS, `react-hook-form` + `zod`, TanStack Query, `lucide-react` icons (use only the icons needed). Avoid other dependencies unless clearly justified in `docs/DECISIONS.md`.

## 9. Mock API (`mock-api/`)

A small Node server (for example Express with `multer` and `cookie-parser`) that implements **every endpoint, validation rule, permission and business rule** in `docs/API_CONTRACT.md`.

- Port 4000. Persists to `mock-api/data/db.json` and `mock-api/uploads/` (both git-ignored). Serves images at `/files/...`.
- **Starts empty: zero products, zero inquiries.**
- `npm run mock:seed-users` creates four dev-only test accounts (password `ChangeMe123!`): a verified farmer, a pending farmer, a verified buyer, an unverified buyer. This script never creates products.
- Dev route `POST /dev/users/{id}/verification` to set a status (used by the `/dev` page when `NEXT_PUBLIC_ENABLE_DEV_TOOLS=true`).
- Same error format and status codes as the contract. Enforce upload size and type limits.
- If the contract is missing something, propose the change in `docs/DECISIONS.md` and in your summary. Do not quietly invent behaviour.

## 10. Phases

Work in order. Commit after each phase. After each phase, run typecheck, lint and build, and manually test the new screens at 375 px and 1280 px.

**Phase 0: Prep.** Create branch `nextjs-frontend`. `git mv` all PHP files and `images/` into `legacy-php/`. Do not touch `backend/` if it exists. Add root `.gitignore`.

**Phase 1: Scaffold.** Create `frontend/` with Next.js, TypeScript strict, Tailwind, ESLint, Prettier. Set up `next/font`, tokens, env handling, rewrites, and a base layout with Header and Footer.

**Phase 2: Mock API and API layer.** Build `mock-api/` per the contract. Write `src/types/api.ts` and the typed client with consistent error handling.

**Phase 3: Design system.** Build the components in 7.6 that the next phases need. Add `docs/DESIGN_SYSTEM.md`.

**Phase 4: Auth and verification.** Role chooser, farmer and buyer registration wizards, login, logout, forgot-password UI, `/verification` with all four states, profile pages, route guards and the post-login redirect by role.

**Phase 5: Farmer listings.** Listing form with the image uploader, client-side compression, draft and publish, my listings with status filter, pause, sold out, archive.

**Phase 6: Public catalog.** `/products` (search, filters, sort, pagination, empty state), `/products/[id]` (gallery, details, farmer card, CTA by viewer), landing page, verification-info page, SEO metadata (`generateMetadata`, Open Graph).

**Phase 7: Inquiries.** Inquiry modal, buyer and farmer inquiry lists, accept, decline, close, contact reveal on acceptance.

**Phase 8: Quality pass.** Accessibility, performance, responsive checks, README, final summary.

## 11. Quality requirements

**Accessibility:** full keyboard use, visible focus, labels on every input, `aria-*` on menus and modals, focus trap in modals, AA contrast, respect `prefers-reduced-motion`.
**Performance** (data costs matter): `next/image` with width/height, lazy loading below the fold, minimal client JS, dynamic import for heavy components, landing page under about 1 MB on first load. Targets on mobile Lighthouse: Performance 85+, Accessibility 95+.
**Security:** no tokens in browser storage; never render raw HTML from user input; validate on the client but trust the server; never log or display verification documents; no secrets in `NEXT_PUBLIC_*` variables.
**Testing:** unit tests (Vitest) for `format.ts`, phone normalization, image-resize helper and zod schemas. If time allows, one Playwright smoke test for: register farmer → submit verification → dev-approve → create and publish listing → listing appears in `/products`.

## 12. Copy rules

- Lead with trust: **"Verified farmers. Verified buyers."**
- Speak to both sides: farmers (reach real, verified business buyers) and buyers (reliable, traceable supply direct from farms).
- **Do not claim** delivery speed, secure payments, tracking, ratings or anything not built. Say "Send an inquiry to a verified farmer."
- Plain, warm English. Short sentences. Prices as `₦25,000`.
- Footer contact details come from env variables and are hidden if not set.

## 13. Acceptance checklist

- [x] The old PHP site is out of the new app (archived on the fork's `legacy-php` branch). Nothing from it appears in the new UI.
- [ ] A fresh mock database shows **no products** anywhere; all pages have clean empty states
- [ ] A new farmer can register, complete the profile, upload documents and submit
- [ ] All four verification states render correctly for both roles; rejected shows the reviewer note
- [ ] A verified farmer can upload photos, create, publish, edit, pause and archive a listing
- [ ] The published listing appears on `/products` and `/products/[id]` with price, unit, quantity, location and farmer badge
- [ ] Unverified or pending users cannot list or send inquiries, and see why
- [ ] A verified buyer can send an inquiry; the farmer can accept or decline; contact appears only after acceptance
- [ ] Switching `API_BASE_URL` to the real backend needs no code changes
- [ ] Types match `docs/API_CONTRACT.md`; contract gaps are listed in `docs/DECISIONS.md`
- [ ] Typecheck, lint, build and unit tests pass
- [ ] Usable on a 360 px phone; keyboard accessible; AA contrast; no layout shifts from fonts or images
- [ ] README explains how to run the frontend, mock API and seed users
