# FarmToHome mock API (dev only)

Implements `docs/API_CONTRACT.md` v0.1 so the frontend can be built and tested
before the real backend exists. **Never deploy this.**

- Port `4000` (`PORT` to change). Routes under `/v1`, product images at `/files/products/...`.
- Storage: `data/db.json` and `uploads/` (both git-ignored). Verification documents are stored in `uploads/documents/` and are **never served**.
- Starts **empty**: no products, no inquiries.
- Session cookie `ftn_session` (HttpOnly, SameSite=Lax; Secure when `NODE_ENV=production`).
- CSRF: state-changing requests with an `Origin` header not in `ALLOWED_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`) get `403`.
- Upload limits: images JPEG/PNG/WebP ≤ 5 MB, max 6 per product; documents JPEG/PNG/WebP/PDF ≤ 8 MB. File types are checked by their bytes, not the client's MIME type.
- Simple rate limits on register, login and forgot-password (`429 RATE_LIMITED`).

## Scripts

```bash
npm start            # run the server
npm run dev          # run with --watch
npm run seed-users   # four dev-only test users (password ChangeMe123!), never products
npm run reset        # wipe data/ and uploads/
```

The seed and reset scripts can run while the server is running; it re-reads the
file when it changes.

## Dev-only routes (not in the real backend)

- `GET /dev/users`: list users for the `/dev` page.
- `POST /dev/users/{id}/verification` with `{ status, note? }` (`note` required for `rejected`).

Set `MOCK_DEV_ROUTES=false` to disable them.

Behaviour the contract does not spell out is listed in `docs/DECISIONS.md`.
