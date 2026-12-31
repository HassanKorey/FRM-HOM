# FarmToHome API Contract — v0.2 (DRAFT)

**Status:** Proposed by the frontend developer. The backend developer reviews it, accepts or changes it, and from then on **both sides build to this document**.

## What this document is

An API contract is a written agreement between frontend and backend: *which URLs exist, what the frontend sends to each, what the backend sends back, and what the rules are.* It is the menu and order form between the two halves of the app.

- The **frontend** builds screens against it, using a mock server that follows it exactly.
- The **backend** builds real endpoints that follow it exactly.
- When either side needs a change, they change this file first and tell the other person. Nobody changes behaviour silently.
- When the contract changes in a way that breaks existing behaviour, bump the version (`/v1` → `/v2`).

---

## 1. Conventions

| Topic | Rule |
|-------|------|
| Base path | Backend serves everything under `/v1/...`. The browser calls `/api/v1/...`; Next.js proxies `/api/*` to the backend, so cookies stay first-party. |
| Format | JSON, `camelCase` keys. Uploads use `multipart/form-data`. |
| IDs | Strings (UUIDs). |
| Dates | ISO 8601 in UTC (`2027-01-12T09:30:00Z`). Date-only fields use `YYYY-MM-DD`. |
| Money | `price` is an integer in whole Naira (NGN). |
| Phone | E.164 (`+2348031234567`). The frontend converts `0803...` to `+234803...` before sending. |
| Auth | Session cookie `ftn_session`: `HttpOnly`, `Secure` (production), `SameSite=Lax`. The frontend never reads or stores a token. Requests from the browser use `credentials: "include"`. |
| CSRF | Backend validates the `Origin` header on every state-changing request (POST, PUT, PATCH, DELETE). |
| Pagination | `?page=1&pageSize=12` returns `{ "items": [...], "page": 1, "pageSize": 12, "total": 57 }`. Max `pageSize` is 50. |
| Files | Images: JPEG, PNG or WebP, max 5 MB each. Documents: JPEG, PNG, WebP or PDF, max 8 MB each. Max 6 images per product. |
| Public files | Product images are served publicly at the `url` returned. Verification documents are **never** public. |

### Error format (all non-2xx responses)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "fields": { "email": "This email is already registered." }
  }
}
```

`fields` appears only for validation errors; its keys match request field names.

| HTTP | `code` | When |
|------|--------|------|
| 401 | `UNAUTHENTICATED` | No valid session |
| 403 | `FORBIDDEN` | Wrong role, or not the owner |
| 403 | `NOT_VERIFIED` | Action needs a verified account |
| 404 | `NOT_FOUND` | Resource missing or not visible to this user |
| 409 | `CONFLICT` | Duplicate (for example an open inquiry already exists) |
| 413 | `FILE_TOO_LARGE` | Upload over the limit |
| 415 | `UNSUPPORTED_FILE_TYPE` | Wrong file type |
| 422 | `VALIDATION_ERROR` | Invalid input |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `SERVER_ERROR` | Unexpected failure |

**Changes in v0.2:** accounts are `individual` or `business` (`accountType`); NIN for sellers and individual buyers; profile pictures (`avatarUrl`, `POST/DELETE /v1/me/avatar`). Existing users without `accountType` are treated as `business`, so v0.1 clients keep working except that `register` now needs `accountType`.

---

## 2. Enumerations (shared by frontend and backend)

```
Role:                 farmer | buyer | admin
AccountType:          individual | business
VerificationStatus:   unverified | pending | verified | rejected
ProductCategory:      vegetables | fruits | grains | tubers | poultry | livestock | seafood
ProductStatus:        draft | active | paused | sold_out | archived
Unit:                 kg | bag | crate | basket | tray | piece | head | bunch | litre
BusinessType:         restaurant | bakery | hotel | supermarket | caterer | processor | other
InquiryStatus:        new | accepted | declined | closed
DocumentType:         government_id | farm_photo | association_proof | business_proof
```

**Allowed units per category** (backend validates, frontend filters the dropdown):

| Category | Units |
|----------|-------|
| vegetables | kg, bag, basket, crate, bunch |
| fruits | kg, basket, crate, piece |
| grains | kg, bag |
| tubers | kg, bag, piece |
| poultry | piece, tray, crate, kg |
| livestock | head, kg |
| seafood | kg, crate, piece |

**Required verification documents**

| Role | Account type | Required | Optional |
|------|------|----------|----------|
| farmer | business | `government_id`, `farm_photo` | `association_proof` |
| farmer | individual | `government_id`, `farm_photo` ("Photo of your produce or where you grow it") | none |
| buyer | business | `business_proof` (CAC certificate, storefront photo or similar) | `government_id` |
| buyer | individual | none | `government_id` |

**NIN** (National Identification Number, 11 digits) is required for every farmer and for individual buyers; business buyers do not give one. Submitting for verification without it returns `422` with `fields.nin`.

---

## 3. Data shapes

### User
```json
{
  "id": "u_123",
  "role": "farmer",
  "accountType": "business",
  "fullName": "Amina Yusuf",
  "email": "amina@example.com",
  "phone": "+2348031234567",
  "verificationStatus": "unverified",
  "profileComplete": false,
  "profile": null,
  "avatarUrl": null,
  "createdAt": "2027-01-12T09:30:00Z"
}
```
- `profile` is a `FarmerProfile` or `BuyerProfile` (by role), or `null` until saved.
- `avatarUrl` is the public URL of the profile picture (`/files/avatars/...`), or `null`.

**NIN in profiles.** Both profile shapes accept `nin` (11 digits; spaces are stripped) on `PUT /v1/me/profile`. It is **write-only**: responses never include it, only `"ninLast4": "8901"` (or `null`). Omitting `nin` keeps the stored one; it is required only when none is stored yet. The backend must encrypt it at rest and may check it with NIMC.

### FarmerProfile
```json
{
  "farmName": "Yusuf Farms",
  "state": "Kwara",
  "town": "Ilorin",
  "address": "Km 5, Ilorin-Jebba Road",
  "produceCategories": ["vegetables", "tubers"],
  "experienceYears": 6,
  "about": "Family farm growing vegetables and yams."
}
```
`experienceYears` and `about` (max 500 chars) are optional. `farmName` is required for business sellers and optional (`null`) for individuals, who are shown to buyers by their `fullName`.

### BuyerProfile
```json
{
  "businessName": "Green Plate Kitchen",
  "businessType": "restaurant",
  "contactPersonName": "Tunde Bello",
  "contactPersonRole": "Procurement lead",
  "address": "12 Allen Avenue",
  "state": "Lagos",
  "town": "Ikeja",
  "cacNumber": "RC1234567",
  "weeklyNeedsNote": "Tomatoes, peppers, chicken."
}
```
`contactPersonRole`, `cacNumber`, `weeklyNeedsNote` are optional.

**Individual buyers** send only `address`, `state`, `town`, optional `weeklyNeedsNote`, and `nin`. The server stores `businessName`, `businessType`, `contactPersonRole` and `cacNumber` as `null` and sets `contactPersonName` to the user's `fullName`; any business fields sent are ignored.

### Product
```json
{
  "id": "p_456",
  "name": "Fresh Tomatoes",
  "category": "vegetables",
  "description": "Firm, red tomatoes harvested this week.",
  "price": 25000,
  "unit": "basket",
  "quantityAvailable": 40,
  "minimumOrder": 2,
  "location": { "state": "Kwara", "town": "Ilorin" },
  "availableFrom": "2027-01-20",
  "attributes": { "breed": null, "ageMonths": null, "averageWeightKg": null, "form": null },
  "images": [ { "id": "img_1", "url": "/files/products/img_1.webp", "sortOrder": 0 } ],
  "status": "active",
  "farmer": { "id": "u_123", "farmName": "Yusuf Farms", "accountType": "business", "avatarUrl": null, "state": "Kwara", "town": "Ilorin", "verified": true },
  "createdAt": "2027-01-15T08:00:00Z",
  "updatedAt": "2027-01-15T08:10:00Z"
}
```
- `minimumOrder`, `availableFrom`, `attributes` are optional.
- `attributes` is for category-specific details: `breed` (livestock, poultry), `ageMonths` (livestock), `averageWeightKg` (livestock, seafood), `form` (`fresh | frozen | dried | smoked`, seafood). Unused keys may be omitted.
- `images[0]` (lowest `sortOrder`) is the cover image.
- `farmer.farmName` is the farm name, or the seller's `fullName` for individuals without one.

### Inquiry
```json
{
  "id": "q_789",
  "product": { "id": "p_456", "name": "Fresh Tomatoes", "unit": "basket", "price": 25000, "imageUrl": "/files/products/img_1.webp" },
  "buyer": { "id": "u_900", "businessName": "Green Plate Kitchen", "businessType": "restaurant", "accountType": "business", "state": "Lagos", "verified": true },
  "farmer": { "id": "u_123", "farmName": "Yusuf Farms" },
  "quantity": 10,
  "deliveryLocation": "Ikeja, Lagos",
  "neededBy": "2027-02-01",
  "note": "Please confirm freshness and packaging.",
  "status": "new",
  "counterpartContact": null,
  "createdAt": "2027-01-25T10:00:00Z"
}
```
`counterpartContact` is `{ "name": "...", "phone": "+234..." }` and appears **only when `status` is `accepted`**. It holds the *other* party's contact: buyers see the farmer's, farmers see the buyer's contact person.

For individual buyers, `buyer.businessName` is their `fullName` and `buyer.businessType` is `null`.

### VerificationDocument
```json
{ "id": "d_1", "type": "government_id", "fileName": "id-card.jpg", "status": "uploaded", "uploadedAt": "2027-01-12T10:00:00Z" }
```
There is no `url` field. Documents are not publicly viewable.

---

## 4. Endpoints

Legend: **Public** = no login needed. **Any** = any logged-in user. Role names mean that role only.

### 4.1 Auth

| Method and path | Access | Request | Success | Notes |
|---|---|---|---|---|
| `POST /v1/auth/register` | Public | `{ role, accountType, fullName, email, phone, password, acceptedTerms }` | `201 { user }` + sets cookie | `role` is `farmer` or `buyer`; `accountType` is `individual` or `business` and cannot be changed later. `acceptedTerms` must be `true`; backend stores the timestamp. Password min 8 chars. New user starts `unverified`. |
| `POST /v1/auth/login` | Public | `{ email, password }` | `200 { user }` + sets cookie | Same error for wrong email or password. |
| `POST /v1/auth/logout` | Any | none | `204` | Clears cookie. |
| `GET /v1/auth/me` | Any | none | `200 { user }` | `401` if no session. |
| `POST /v1/auth/forgot-password` | Public | `{ email }` | `202` | Always `202`, never reveals if the email exists. May return `501` until implemented; frontend handles both. |
| `POST /v1/auth/reset-password` | Public | `{ token, newPassword }` | `204` | Frontend UI for this comes later. |

### 4.2 Profile

| Method and path | Access | Request | Success | Notes |
|---|---|---|---|---|
| `GET /v1/me/profile` | farmer, buyer | none | `200 { profile }` | `profile` may be `null`. |
| `PUT /v1/me/profile` | farmer, buyer | `FarmerProfile` or `BuyerProfile`, plus `nin` | `200 { user }` | Full replace. Required fields depend on role and `accountType` (section 3). Sets `profileComplete` when required fields are present. If status is `rejected`, editing is allowed. |
| `POST /v1/me/avatar` | farmer, buyer | multipart: `file` | `200 { user }` | JPEG, PNG or WebP (checked by content), max 5 MB. Replaces any existing picture. Allowed in **any** verification status. `415` for other types. |
| `DELETE /v1/me/avatar` | farmer, buyer | none | `200 { user }` | Removes the picture; `avatarUrl` becomes `null`. |

### 4.3 Verification

| Method and path | Access | Request | Success | Notes |
|---|---|---|---|---|
| `GET /v1/me/verification` | farmer, buyer | none | `200` (below) | |
| `POST /v1/me/verification/documents` | farmer, buyer | multipart: `type`, `file` | `201 { document }` | Allowed when status is `unverified` or `rejected`. Uploading a type that already exists replaces it. |
| `DELETE /v1/me/verification/documents/{id}` | farmer, buyer | none | `204` | Same status rule. |
| `POST /v1/me/verification/submit` | farmer, buyer | none | `202 { status: "pending" }` | `422` if profile incomplete or a required document is missing; the error `fields` object names what is missing. |

`GET /v1/me/verification` response:
```json
{
  "status": "rejected",
  "note": "The ID photo was unreadable. Please upload a clearer image.",
  "submittedAt": "2027-01-13T09:00:00Z",
  "requiredDocuments": [
    { "type": "government_id", "label": "Government-issued ID", "required": true,  "document": { "id": "d_1", "type": "government_id", "fileName": "id.jpg", "status": "uploaded", "uploadedAt": "2027-01-12T10:00:00Z" } },
    { "type": "farm_photo", "label": "Photo of your farm or produce", "required": true, "document": null },
    { "type": "association_proof", "label": "Cooperative or association proof", "required": false, "document": null }
  ]
}
```
`note` is only set when `status` is `rejected` (the reviewer's reason).

### 4.4 Products

| Method and path | Access | Request | Success | Notes |
|---|---|---|---|---|
| `GET /v1/products` | Public | Query: `q`, `category`, `state`, `sort`, `page`, `pageSize` | `200` page of `Product` | Returns only `active` products from **verified** farmers. `sort` is `newest` (default), `price_asc`, `price_desc`. `q` matches name and description. |
| `GET /v1/products/{id}` | Public | none | `200 { product }` | `404` unless `active` and owner verified. The owner may always see their own via `/v1/me/products`. |
| `GET /v1/me/products` | farmer | Query: `status`, `page`, `pageSize` | `200` page of `Product` | The farmer's own products, any status except `archived` unless `status=archived`. |
| `POST /v1/products` | farmer (verified) | `ProductInput` | `201 { product }` | Always created as `draft`. `403 NOT_VERIFIED` if not verified. |
| `PUT /v1/products/{id}` | farmer (owner) | `ProductInput` | `200 { product }` | Full replace of editable fields. |
| `PATCH /v1/products/{id}/status` | farmer (owner) | `{ status }` | `200 { product }` | To set `active` the product needs at least 1 image and all required fields; else `422`. Allowed: `draft`, `active`, `paused`, `sold_out`. |
| `DELETE /v1/products/{id}` | farmer (owner) | none | `204` | Soft delete: sets status `archived`. |
| `POST /v1/products/{id}/images` | farmer (owner) | multipart: one or more `files` | `201 { images }` | Appended in order. `422` if total would exceed 6. |
| `DELETE /v1/products/{id}/images/{imageId}` | farmer (owner) | none | `204` | An `active` product cannot drop to 0 images (`422`). |
| `PUT /v1/products/{id}/images/order` | farmer (owner) | `{ imageIds: [...] }` | `200 { images }` | First id becomes the cover. |

`ProductInput`:
```json
{
  "name": "Fresh Tomatoes",
  "category": "vegetables",
  "description": "Firm, red tomatoes harvested this week.",
  "price": 25000,
  "unit": "basket",
  "quantityAvailable": 40,
  "minimumOrder": 2,
  "location": { "state": "Kwara", "town": "Ilorin" },
  "availableFrom": "2027-01-20",
  "attributes": {}
}
```
Validation: `name` 3–80 chars, `description` 10–1000 chars, `price` ≥ 1, `quantityAvailable` ≥ 1, `minimumOrder` ≥ 1 and ≤ `quantityAvailable`, `unit` must be allowed for `category`, `state` from the Nigerian states list (36 states plus FCT).

### 4.5 Inquiries

| Method and path | Access | Request | Success | Notes |
|---|---|---|---|---|
| `POST /v1/products/{id}/inquiries` | buyer (verified) | `{ quantity, deliveryLocation, neededBy, note }` | `201 { inquiry }` | `403 NOT_VERIFIED` if not verified. `409 CONFLICT` if this buyer already has a `new` inquiry on the product. `quantity` ≥ product `minimumOrder`. `note` optional, max 500 chars. |
| `GET /v1/me/inquiries` | farmer, buyer | Query: `status`, `page`, `pageSize` | `200` page of `Inquiry` | Farmers get inquiries received on their products. Buyers get inquiries they sent. |
| `GET /v1/inquiries/{id}` | farmer, buyer (party) | none | `200 { inquiry }` | |
| `PATCH /v1/inquiries/{id}/status` | farmer (owner of product), buyer (sender) | `{ status }` | `200 { inquiry }` | Farmer: `new` → `accepted` or `declined`. Either party: `accepted` → `closed`. Buyer: `new` → `closed` (withdraw). Accepting reveals `counterpartContact` to both parties. |

---

## 5. Business rules summary

1. New accounts are `unverified`. A user moves to `pending` by calling submit with a complete profile, a NIN if one is required, and all required documents (which depend on role and account type).
2. Admin review moves a user to `verified` or `rejected` (with a `note`). A rejected user can edit, re-upload, and submit again.
3. Only `verified` farmers can create products. Only `verified` buyers can send inquiries.
4. A product goes public only when it is `active`, has at least one image, and its farmer is `verified`. If a farmer loses verification, their products stop appearing publicly.
5. There are **no seeded or placeholder products**. Every listing comes from a farmer using the app.
6. Phone numbers are shared between buyer and farmer only after the farmer accepts an inquiry.
7. Verification documents and NINs are private. Only the owner and admins can access documents; a NIN is never returned in full to anyone through the API. Profile pictures are public.
8. Endpoints must return `404` (not `403`) for resources the user has no right to know exist.

---

## 6. Not used by the frontend in v1 (backend to implement as needed)

Admin review, for the backend developer's own admin tool or database for now:

- `GET /v1/admin/verifications?status=pending`: list of users waiting for review, with document access
- `POST /v1/admin/verifications/{userId}/decision`: body `{ decision: "approve" | "reject", note? }`

---

## 7. Dev-only mock server (frontend side)

The frontend ships a mock server (`mock-api/`) implementing this contract, including all rules above. It starts **empty**. It adds one extra route that does **not** exist in the real backend:

- `POST /dev/users/{id}/verification` with `{ status, note? }`: lets a developer approve or reject an account to test the full flow.

Switching to the real backend means changing one environment variable (`API_BASE_URL`).

---

## 8. Open questions for the backend developer

1. Are you happy with cookie sessions, or do you prefer another approach? (Frontend impact is small either way.)
2. Where will uploaded files be stored in production, and how are private verification documents protected?
3. Will you add an email or SMS step for verification outcomes and inquiries? (The contract has no notification endpoints, since notifications are server-side.)
4. NIN is now collected (v0.2). Will you verify it with NIMC, and how will you encrypt it at rest? Is BVN needed too?
5. Is a 5 MB image limit and 6 images per product acceptable on the hosting you plan to use?
