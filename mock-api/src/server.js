// FarmToHome mock API. DEV ONLY. Implements docs/API_CONTRACT.md v0.2.
// Starts empty: no products, no inquiries. See README for seeding test users.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';

import * as store from './db.js';
import {
  DOCUMENT_MIME,
  IMAGE_MIME,
  INQUIRY_STATUSES,
  LIMITS,
  NIGERIAN_STATES,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  SETTABLE_PRODUCT_STATUSES,
  VERIFICATION_STATUSES,
  accountTypeOf,
  documentsFor,
  ninRequired,
} from './constants.js';
import {
  EXT_BY_MIME,
  sniffMime,
  validateBuyerProfile,
  validateFarmerProfile,
  validateInquiryInput,
  validateProductInput,
  validateRegister,
} from './validate.js';
import { hashPassword, verifyPassword } from './password.js';

const PORT = Number(process.env.PORT ?? 4000);
const SESSION_COOKIE = 'ftn_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const RESET_TTL_MS = 1000 * 60 * 60; // password reset links last 1 hour
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const DEV_ROUTES = process.env.MOCK_DEV_ROUTES !== 'false';
// Where reset links point. The mock sends no email; it logs the link and the
// /dev page can show it.
const FRONTEND_URL = (process.env.FRONTEND_URL ?? ALLOWED_ORIGINS[0] ?? 'http://localhost:3000').replace(/\/+$/, '');

let db = store.load();
const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
const newId = () => crypto.randomUUID();

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------
class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}
const E = {
  unauth: () => new ApiError(401, 'UNAUTHENTICATED', 'Please sign in to continue.'),
  forbidden: (m = 'You do not have permission to do this.') => new ApiError(403, 'FORBIDDEN', m),
  notVerified: (m = 'Your account must be verified to do this.') =>
    new ApiError(403, 'NOT_VERIFIED', m),
  notFound: (m = 'Not found.') => new ApiError(404, 'NOT_FOUND', m),
  conflict: (m) => new ApiError(409, 'CONFLICT', m),
  tooLarge: (m) => new ApiError(413, 'FILE_TOO_LARGE', m),
  badType: (m) => new ApiError(415, 'UNSUPPORTED_FILE_TYPE', m),
  invalid: (fields, m = 'Please correct the highlighted fields.') =>
    new ApiError(422, 'VALIDATION_ERROR', m, fields),
  rateLimited: () => new ApiError(429, 'RATE_LIMITED', 'Too many attempts. Please wait a minute.'),
};
const assertValid = (fields) => {
  if (Object.keys(fields).length) throw E.invalid(fields);
};

// ---------------------------------------------------------------------------
// App + middleware
// ---------------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
// Re-read the JSON file if the seed/reset scripts changed it while running.
app.use((_req, _res, next) => {
  db = store.load();
  next();
});
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

// CSRF: validate Origin on state-changing requests. Requests with no Origin
// header (curl, server-to-server) are allowed in the mock; see docs/DECISIONS.md.
app.use((req, _res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.get('origin');
    if (origin && !ALLOWED_ORIGINS.includes(origin)) {
      return next(E.forbidden('Request origin not allowed.'));
    }
  }
  next();
});

// Simple fixed-window rate limiter for auth endpoints.
const buckets = new Map();
function rateLimit(max, windowMs) {
  return (req, _res, next) => {
    const key = `${req.path}|${req.ip}`;
    const t = Date.now();
    const b = buckets.get(key);
    if (!b || t - b.start > windowMs) {
      buckets.set(key, { start: t, count: 1 });
      return next();
    }
    b.count += 1;
    if (b.count > max) return next(E.rateLimited());
    next();
  };
}

// Session lookup.
app.use((req, _res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  const s = token ? db.sessions[token] : null;
  if (s && s.expiresAt > Date.now()) {
    req.user = db.users.find((u) => u.id === s.userId) ?? null;
    req.sessionToken = token;
  } else if (s) {
    delete db.sessions[token];
  }
  next();
});

const requireAuth = (req, _res, next) => (req.user ? next() : next(E.unauth()));
const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(E.unauth());
    if (!roles.includes(req.user.role)) return next(E.forbidden());
    next();
  };
const requireVerified = (msg) => (req, _res, next) =>
  req.user.verificationStatus === 'verified' ? next() : next(E.notVerified(msg));

function startSession(res, user) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.sessions[token] = { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS };
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

// Uploads: buffer in memory, sniff the real type, then write to disk.
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.imageMaxBytes, files: LIMITS.maxImagesPerProduct },
});
const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.imageMaxBytes, files: 1 },
});
const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.documentMaxBytes, files: 1 },
});

// Product images and profile pictures are public. Verification documents are never served.
app.use(
  '/files/products',
  express.static(store.PRODUCT_UPLOAD_DIR, { maxAge: '7d', immutable: true, fallthrough: true }),
);
app.use(
  '/files/avatars',
  express.static(store.AVATAR_UPLOAD_DIR, { maxAge: '7d', immutable: true, fallthrough: true }),
);

// ---------------------------------------------------------------------------
// DTO mappers
// ---------------------------------------------------------------------------
/** The NIN itself is never returned: only its last four digits. */
function profileDto(u) {
  if (!u.profile) return null;
  return { ...u.profile, ninLast4: u.nin ? u.nin.slice(-4) : null };
}

function userDto(u) {
  return {
    id: u.id,
    role: u.role,
    accountType: accountTypeOf(u),
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    verificationStatus: u.verificationStatus,
    profileComplete: u.profile != null,
    profile: profileDto(u),
    avatarUrl: u.avatarUrl ?? null,
    createdAt: u.createdAt,
  };
}

function documentDto(d) {
  return { id: d.id, type: d.type, fileName: d.fileName, status: d.status, uploadedAt: d.uploadedAt };
}

function productImages(productId) {
  return db.images
    .filter((i) => i.productId === productId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((i) => ({ id: i.id, url: i.url, sortOrder: i.sortOrder }));
}

/** The name buyers see: the farm name, or the seller's own name for individuals. */
const sellerName = (f) => f?.profile?.farmName || f?.fullName || '';
const buyerName = (b) => b?.profile?.businessName || b?.fullName || '';

function farmerSummary(farmerId) {
  const f = db.users.find((u) => u.id === farmerId);
  return {
    id: farmerId,
    farmName: sellerName(f),
    accountType: f ? accountTypeOf(f) : 'business',
    avatarUrl: f?.avatarUrl ?? null,
    state: f?.profile?.state ?? '',
    town: f?.profile?.town ?? '',
    verified: f?.verificationStatus === 'verified',
  };
}

function productDto(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    description: p.description,
    price: p.price,
    unit: p.unit,
    quantityAvailable: p.quantityAvailable,
    minimumOrder: p.minimumOrder,
    location: p.location,
    availableFrom: p.availableFrom,
    attributes: p.attributes ?? {},
    images: productImages(p.id),
    status: p.status,
    farmer: farmerSummary(p.farmerId),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function inquiryDto(q, viewer) {
  const product = db.products.find((p) => p.id === q.productId);
  const buyer = db.users.find((u) => u.id === q.buyerId);
  const farmer = db.users.find((u) => u.id === q.farmerId);
  const cover = productImages(q.productId)[0];
  let counterpartContact = null;
  if (q.status === 'accepted') {
    counterpartContact =
      viewer.id === q.buyerId
        ? { name: farmer?.fullName ?? '', phone: farmer?.phone ?? '' }
        : { name: buyer?.profile?.contactPersonName || buyer?.fullName || '', phone: buyer?.phone ?? '' };
  }
  return {
    id: q.id,
    product: {
      id: q.productId,
      name: product?.name ?? '',
      unit: product?.unit ?? '',
      price: product?.price ?? 0,
      imageUrl: cover?.url ?? null,
    },
    buyer: {
      id: q.buyerId,
      businessName: buyerName(buyer),
      businessType: buyer && accountTypeOf(buyer) === 'individual' ? null : (buyer?.profile?.businessType ?? 'other'),
      accountType: buyer ? accountTypeOf(buyer) : 'business',
      state: buyer?.profile?.state ?? '',
      verified: buyer?.verificationStatus === 'verified',
    },
    farmer: { id: q.farmerId, farmName: sellerName(farmer) },
    quantity: q.quantity,
    deliveryLocation: q.deliveryLocation,
    neededBy: q.neededBy,
    note: q.note,
    status: q.status,
    counterpartContact,
    createdAt: q.createdAt,
  };
}

function isPublic(p) {
  if (p.status !== 'active') return false;
  const f = db.users.find((u) => u.id === p.farmerId);
  if (f?.verificationStatus !== 'verified') return false;
  return db.images.some((i) => i.productId === p.id);
}

function paginate(req, list) {
  let page = Number.parseInt(String(req.query.page ?? '1'), 10);
  let pageSize = Number.parseInt(String(req.query.pageSize ?? LIMITS.defaultPageSize), 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = LIMITS.defaultPageSize;
  pageSize = Math.min(pageSize, LIMITS.maxPageSize);
  const start = (page - 1) * pageSize;
  return { items: list.slice(start, start + pageSize), page, pageSize, total: list.length };
}

const byNewest = (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);

// ---------------------------------------------------------------------------
// Router (/v1)
// ---------------------------------------------------------------------------
const v1 = express.Router();

// 4.1 Auth -------------------------------------------------------------------
v1.post('/auth/register', rateLimit(20, 60_000), (req, res) => {
  const { value, fields } = validateRegister(req.body);
  if (!fields.email && db.users.some((u) => u.email === value.email)) {
    fields.email = 'This email is already registered.';
  }
  assertValid(fields);
  const user = {
    id: newId(),
    role: value.role,
    accountType: value.accountType,
    fullName: value.fullName,
    email: value.email,
    phone: value.phone,
    passwordHash: hashPassword(value.password),
    acceptedTermsAt: now(),
    verificationStatus: 'unverified',
    verificationNote: null,
    submittedAt: null,
    profile: null,
    nin: null,
    avatarUrl: null,
    createdAt: now(),
  };
  db.users.push(user);
  startSession(res, user);
  store.save();
  res.status(201).json({ user: userDto(user) });
});

v1.post('/auth/login', rateLimit(10, 60_000), (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const fields = {};
  if (!email) fields.email = 'Enter your email address.';
  if (!password) fields.password = 'Enter your password.';
  assertValid(fields);
  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Email or password is incorrect.');
  }
  startSession(res, user);
  store.save();
  res.json({ user: userDto(user) });
});

v1.post('/auth/logout', requireAuth, (req, res) => {
  delete db.sessions[req.sessionToken];
  store.save();
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.status(204).end();
});

v1.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: userDto(req.user) });
});

// Password reset (docs/DECISIONS.md, C20). Tokens are random, single-use,
// valid for 1 hour, and stored only as a SHA-256 hash.
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
// Dev only: the latest plain reset link per user, kept in memory so the /dev
// page and the e2e test can follow it. A real backend emails it instead.
const devResetLinks = new Map();

v1.post('/auth/forgot-password', rateLimit(5, 60_000), (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email) throw E.invalid({ email: 'Enter your email address.' });
  const user = db.users.find((u) => u.email === email);
  if (user) {
    const token = crypto.randomBytes(32).toString('base64url');
    // A new link replaces any earlier unused one.
    db.passwordResets = db.passwordResets.filter((r) => r.userId !== user.id);
    db.passwordResets.push({
      tokenHash: sha256(token),
      userId: user.id,
      expiresAt: Date.now() + RESET_TTL_MS,
    });
    store.save();
    const url = `${FRONTEND_URL}/reset-password?token=${token}`;
    devResetLinks.set(user.id, { url, expiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString() });
    console.log(`[mock-api] password reset link for ${user.email}: ${url}`);
  }
  // Same response whether or not the email exists.
  res.status(202).end();
});

v1.post('/auth/reset-password', rateLimit(10, 60_000), (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  const fields = {};
  if (newPassword.length < 8) fields.newPassword = 'Password must be at least 8 characters.';
  else if (newPassword.length > 128) fields.newPassword = 'Password must be at most 128 characters.';
  const reset = token ? db.passwordResets.find((r) => r.tokenHash === sha256(token)) : null;
  if (!reset || reset.expiresAt <= Date.now()) {
    fields.token = 'This reset link is invalid or has expired. Request a new one.';
  }
  assertValid(fields);
  const user = db.users.find((u) => u.id === reset.userId);
  if (!user) throw E.invalid({ token: 'This reset link is invalid or has expired. Request a new one.' });
  user.passwordHash = hashPassword(newPassword);
  // Single use, and every existing session of this user is signed out.
  db.passwordResets = db.passwordResets.filter((r) => r !== reset);
  for (const [t, s] of Object.entries(db.sessions)) if (s.userId === user.id) delete db.sessions[t];
  devResetLinks.delete(user.id);
  store.save();
  res.status(204).end();
});

// 4.2 Profile ----------------------------------------------------------------
v1.get('/me/profile', requireRole('farmer', 'buyer'), (req, res) => {
  res.json({ profile: profileDto(req.user) });
});

v1.put('/me/profile', requireRole('farmer', 'buyer'), (req, res) => {
  const u = req.user;
  if (u.verificationStatus === 'pending') {
    throw E.forbidden('Your profile is under review and cannot be changed right now.');
  }
  if (u.verificationStatus === 'verified') {
    throw E.forbidden('Your profile is verified. Contact support to change verified details.');
  }
  const ctx = { accountType: accountTypeOf(u), hasNin: !!u.nin, fullName: u.fullName };
  const { value, nin, fields } =
    u.role === 'farmer' ? validateFarmerProfile(req.body, ctx) : validateBuyerProfile(req.body, ctx);
  assertValid(fields);
  u.profile = value;
  // A real backend must encrypt the NIN at rest and may check it with NIMC.
  if (nin) u.nin = nin;
  store.save();
  res.json({ user: userDto(u) });
});

// Profile picture (contract 4.2). Allowed in any verification status.
v1.post('/me/avatar', requireRole('farmer', 'buyer'), avatarUpload.single('file'), (req, res) => {
  const u = req.user;
  if (!req.file) throw E.invalid({ file: 'Choose a photo to upload.' });
  const mime = sniffMime(req.file.buffer);
  if (!mime || !IMAGE_MIME.includes(mime)) throw E.badType('Profile pictures must be JPEG, PNG or WebP.');
  removeAvatarFile(u);
  const name = `${newId()}.${EXT_BY_MIME[mime]}`;
  fs.writeFileSync(path.join(store.AVATAR_UPLOAD_DIR, name), req.file.buffer);
  u.avatarUrl = `/files/avatars/${name}`;
  store.save();
  res.json({ user: userDto(u) });
});

v1.delete('/me/avatar', requireRole('farmer', 'buyer'), (req, res) => {
  removeAvatarFile(req.user);
  req.user.avatarUrl = null;
  store.save();
  res.json({ user: userDto(req.user) });
});

function removeAvatarFile(u) {
  if (!u.avatarUrl) return;
  const name = path.basename(u.avatarUrl);
  fs.rmSync(path.join(store.AVATAR_UPLOAD_DIR, name), { force: true });
}

// 4.3 Verification -------------------------------------------------------------
function verificationDto(u) {
  return {
    status: u.verificationStatus,
    note: u.verificationStatus === 'rejected' ? (u.verificationNote ?? null) : null,
    submittedAt: u.submittedAt ?? null,
    requiredDocuments: documentsFor(u).map((d) => {
      const doc = db.documents.find((x) => x.userId === u.id && x.type === d.type);
      return { ...d, document: doc ? documentDto(doc) : null };
    }),
  };
}

const canEditVerification = (req, _res, next) =>
  ['unverified', 'rejected'].includes(req.user.verificationStatus)
    ? next()
    : next(
        E.forbidden(
          req.user.verificationStatus === 'pending'
            ? 'Your documents are under review and cannot be changed right now.'
            : 'Your account is already verified.',
        ),
      );

v1.get('/me/verification', requireRole('farmer', 'buyer'), (req, res) => {
  res.json(verificationDto(req.user));
});

v1.post(
  '/me/verification/documents',
  requireRole('farmer', 'buyer'),
  canEditVerification,
  documentUpload.single('file'),
  (req, res) => {
    const u = req.user;
    const allowed = documentsFor(u).map((d) => d.type);
    const type = req.body?.type;
    const fields = {};
    if (!allowed.includes(type)) fields.type = 'Choose a valid document type.';
    if (!req.file) fields.file = 'Choose a file to upload.';
    assertValid(fields);
    const mime = sniffMime(req.file.buffer);
    if (!mime || !DOCUMENT_MIME.includes(mime)) {
      throw E.badType('Documents must be JPEG, PNG, WebP or PDF.');
    }
    // Replace an existing document of the same type.
    const existing = db.documents.find((d) => d.userId === u.id && d.type === type);
    if (existing) removeDocumentFile(existing);
    db.documents = db.documents.filter((d) => d !== existing);

    const id = newId();
    const storedName = `${id}.${EXT_BY_MIME[mime]}`;
    fs.writeFileSync(path.join(store.DOCUMENT_UPLOAD_DIR, storedName), req.file.buffer);
    const doc = {
      id,
      userId: u.id,
      type,
      fileName: sanitizeFileName(req.file.originalname),
      storedName,
      status: 'uploaded',
      uploadedAt: now(),
    };
    db.documents.push(doc);
    store.save();
    res.status(201).json({ document: documentDto(doc) });
  },
);

v1.delete(
  '/me/verification/documents/:id',
  requireRole('farmer', 'buyer'),
  canEditVerification,
  (req, res) => {
    const doc = db.documents.find((d) => d.id === req.params.id && d.userId === req.user.id);
    if (!doc) throw E.notFound('Document not found.');
    removeDocumentFile(doc);
    db.documents = db.documents.filter((d) => d !== doc);
    store.save();
    res.status(204).end();
  },
);

v1.post('/me/verification/submit', requireRole('farmer', 'buyer'), (req, res) => {
  const u = req.user;
  if (u.verificationStatus === 'pending') throw E.conflict('Your verification is already under review.');
  if (u.verificationStatus === 'verified') throw E.conflict('Your account is already verified.');
  const fields = {};
  if (!u.profile) fields.profile = 'Complete your profile first.';
  else if (ninRequired(u.role, accountTypeOf(u))) {
    if (!u.nin) fields.nin = 'Add your NIN to your profile.';
  }
  for (const d of documentsFor(u)) {
    if (d.required && !db.documents.some((x) => x.userId === u.id && x.type === d.type)) {
      fields[d.type] = `${d.label} is required.`;
    }
  }
  if (Object.keys(fields).length) {
    throw E.invalid(fields, 'Some required information is missing.');
  }
  u.verificationStatus = 'pending';
  u.verificationNote = null;
  u.submittedAt = now();
  store.save();
  res.status(202).json({ status: 'pending' });
});

function removeDocumentFile(doc) {
  if (!doc.storedName) return;
  fs.rmSync(path.join(store.DOCUMENT_UPLOAD_DIR, doc.storedName), { force: true });
}

function sanitizeFileName(name) {
  const base = String(name ?? 'file').split(/[\\/]/).pop() ?? 'file';
  return base.replace(/[^\w.\- ()]/g, '_').slice(0, 120) || 'file';
}

// 4.4 Products -----------------------------------------------------------------
v1.get('/products', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const category = req.query.category;
  const state = req.query.state;
  const sort = req.query.sort ?? 'newest';
  const fields = {};
  if (category && !PRODUCT_CATEGORIES.includes(category)) fields.category = 'Unknown category.';
  if (state && !NIGERIAN_STATES.includes(state)) fields.state = 'Unknown state.';
  if (!['newest', 'price_asc', 'price_desc'].includes(sort)) fields.sort = 'Unknown sort.';
  assertValid(fields);

  let list = db.products.filter(isPublic);
  if (q) {
    list = list.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q),
    );
  }
  if (category) list = list.filter((p) => p.category === category);
  if (state) list = list.filter((p) => p.location.state === state);
  if (sort === 'price_asc') list.sort((a, b) => a.price - b.price || byNewest(a, b));
  else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price || byNewest(a, b));
  else list.sort(byNewest);

  const page = paginate(req, list);
  res.json({ ...page, items: page.items.map(productDto) });
});

v1.get('/products/:id', (req, res) => {
  const p = db.products.find((x) => x.id === req.params.id);
  if (!p || !isPublic(p)) throw E.notFound('This listing is not available.');
  res.json({ product: productDto(p) });
});

v1.get('/me/products', requireRole('farmer'), (req, res) => {
  const status = req.query.status;
  if (status && !PRODUCT_STATUSES.includes(status)) throw E.invalid({ status: 'Unknown status.' });
  let list = db.products.filter((p) => p.farmerId === req.user.id);
  list = status ? list.filter((p) => p.status === status) : list.filter((p) => p.status !== 'archived');
  list.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  const page = paginate(req, list);
  res.json({ ...page, items: page.items.map(productDto) });
});

v1.post(
  '/products',
  requireRole('farmer'),
  requireVerified('Only verified farmers can create listings.'),
  (req, res) => {
    const { value, fields } = validateProductInput(req.body);
    assertValid(fields);
    const p = {
      id: newId(),
      farmerId: req.user.id,
      ...value,
      status: 'draft',
      createdAt: now(),
      updatedAt: now(),
    };
    db.products.push(p);
    store.save();
    res.status(201).json({ product: productDto(p) });
  },
);

/** Find a product owned by the current farmer, or 404 (never 403, per rule 8). */
function ownProduct(req, { allowArchived = false } = {}) {
  const p = db.products.find((x) => x.id === req.params.id && x.farmerId === req.user.id);
  if (!p) throw E.notFound('Listing not found.');
  if (p.status === 'archived' && !allowArchived) throw E.conflict('This listing is archived.');
  return p;
}

v1.put('/products/:id', requireRole('farmer'), (req, res) => {
  const p = ownProduct(req);
  const { value, fields } = validateProductInput(req.body);
  assertValid(fields);
  Object.assign(p, value, { updatedAt: now() });
  store.save();
  res.json({ product: productDto(p) });
});

v1.patch('/products/:id/status', requireRole('farmer'), (req, res) => {
  const p = ownProduct(req);
  const status = req.body?.status;
  if (!SETTABLE_PRODUCT_STATUSES.includes(status)) {
    throw E.invalid({ status: 'Status must be draft, active, paused or sold_out.' });
  }
  if (status === 'active') {
    const fields = {};
    if (!db.images.some((i) => i.productId === p.id)) fields.images = 'Add at least one photo.';
    // Stored products were validated on create/update; re-check in case rules changed.
    const { fields: inputFields } = validateProductInput({ ...p, attributes: p.attributes ?? {} });
    Object.assign(fields, inputFields);
    assertValid(fields);
  }
  p.status = status;
  p.updatedAt = now();
  store.save();
  res.json({ product: productDto(p) });
});

v1.delete('/products/:id', requireRole('farmer'), (req, res) => {
  const p = ownProduct(req, { allowArchived: true });
  p.status = 'archived';
  p.updatedAt = now();
  store.save();
  res.status(204).end();
});

v1.post('/products/:id/images', requireRole('farmer'), (req, res, next) => {
  const p = ownProduct(req);
  imageUpload.array('files', LIMITS.maxImagesPerProduct)(req, res, (err) => {
    if (err) return next(err);
    try {
      const files = req.files ?? [];
      if (files.length === 0) throw E.invalid({ files: 'Choose at least one photo.' });
      const existing = db.images.filter((i) => i.productId === p.id);
      if (existing.length + files.length > LIMITS.maxImagesPerProduct) {
        throw E.invalid({ files: `A listing can have at most ${LIMITS.maxImagesPerProduct} photos.` });
      }
      const mimes = files.map((f) => sniffMime(f.buffer));
      if (mimes.some((m) => !m || !IMAGE_MIME.includes(m))) {
        throw E.badType('Photos must be JPEG, PNG or WebP.');
      }
      let order = existing.reduce((max, i) => Math.max(max, i.sortOrder), -1);
      files.forEach((f, idx) => {
        const id = newId();
        const name = `${id}.${EXT_BY_MIME[mimes[idx]]}`;
        fs.writeFileSync(path.join(store.PRODUCT_UPLOAD_DIR, name), f.buffer);
        order += 1;
        db.images.push({ id, productId: p.id, url: `/files/products/${name}`, storedName: name, sortOrder: order });
      });
      p.updatedAt = now();
      store.save();
      // Returns the full, ordered image list after the append (see docs/DECISIONS.md).
      res.status(201).json({ images: productImages(p.id) });
    } catch (e) {
      next(e);
    }
  });
});

v1.delete('/products/:id/images/:imageId', requireRole('farmer'), (req, res) => {
  const p = ownProduct(req);
  const img = db.images.find((i) => i.id === req.params.imageId && i.productId === p.id);
  if (!img) throw E.notFound('Photo not found.');
  const count = db.images.filter((i) => i.productId === p.id).length;
  if (p.status === 'active' && count <= 1) {
    throw E.invalid({ images: 'A published listing needs at least one photo.' });
  }
  fs.rmSync(path.join(store.PRODUCT_UPLOAD_DIR, img.storedName), { force: true });
  db.images = db.images.filter((i) => i !== img);
  productImages(p.id).forEach((im, idx) => {
    const row = db.images.find((i) => i.id === im.id);
    row.sortOrder = idx;
  });
  p.updatedAt = now();
  store.save();
  res.status(204).end();
});

v1.put('/products/:id/images/order', requireRole('farmer'), (req, res) => {
  const p = ownProduct(req);
  const ids = req.body?.imageIds;
  const current = db.images.filter((i) => i.productId === p.id).map((i) => i.id);
  if (
    !Array.isArray(ids) ||
    ids.length !== current.length ||
    new Set(ids).size !== ids.length ||
    !ids.every((id) => current.includes(id))
  ) {
    throw E.invalid({ imageIds: 'Provide every photo id of this listing exactly once.' });
  }
  ids.forEach((id, idx) => {
    db.images.find((i) => i.id === id).sortOrder = idx;
  });
  p.updatedAt = now();
  store.save();
  res.json({ images: productImages(p.id) });
});

// 4.5 Inquiries --------------------------------------------------------------
v1.post('/products/:id/inquiries', requireRole('buyer'), (req, res) => {
  if (req.user.verificationStatus !== 'verified') {
    throw E.notVerified('Only verified buyers can send inquiries.');
  }
  const p = db.products.find((x) => x.id === req.params.id);
  if (!p || !isPublic(p)) throw E.notFound('This listing is not available.');
  if (
    db.inquiries.some((q) => q.productId === p.id && q.buyerId === req.user.id && q.status === 'new')
  ) {
    throw E.conflict('You already have an open inquiry on this listing.');
  }
  const { value, fields } = validateInquiryInput(req.body, p);
  assertValid(fields);
  const q = {
    id: newId(),
    productId: p.id,
    buyerId: req.user.id,
    farmerId: p.farmerId,
    ...value,
    status: 'new',
    createdAt: now(),
    updatedAt: now(),
  };
  db.inquiries.push(q);
  store.save();
  res.status(201).json({ inquiry: inquiryDto(q, req.user) });
});

v1.get('/me/inquiries', requireRole('farmer', 'buyer'), (req, res) => {
  const status = req.query.status;
  if (status && !INQUIRY_STATUSES.includes(status)) throw E.invalid({ status: 'Unknown status.' });
  const key = req.user.role === 'farmer' ? 'farmerId' : 'buyerId';
  let list = db.inquiries.filter((q) => q[key] === req.user.id);
  if (status) list = list.filter((q) => q.status === status);
  list.sort(byNewest);
  const page = paginate(req, list);
  res.json({ ...page, items: page.items.map((q) => inquiryDto(q, req.user)) });
});

function partyInquiry(req) {
  const q = db.inquiries.find(
    (x) => x.id === req.params.id && (x.buyerId === req.user.id || x.farmerId === req.user.id),
  );
  if (!q) throw E.notFound('Inquiry not found.');
  return q;
}

v1.get('/inquiries/:id', requireRole('farmer', 'buyer'), (req, res) => {
  res.json({ inquiry: inquiryDto(partyInquiry(req), req.user) });
});

v1.patch('/inquiries/:id/status', requireRole('farmer', 'buyer'), (req, res) => {
  const q = partyInquiry(req);
  const to = req.body?.status;
  if (!INQUIRY_STATUSES.includes(to)) throw E.invalid({ status: 'Unknown status.' });
  const isFarmer = req.user.id === q.farmerId;
  const from = q.status;
  const allowed =
    (isFarmer && from === 'new' && (to === 'accepted' || to === 'declined')) ||
    (from === 'accepted' && to === 'closed') ||
    (!isFarmer && from === 'new' && to === 'closed');
  if (!allowed) {
    const roleOnly =
      (!isFarmer && from === 'new' && (to === 'accepted' || to === 'declined')) ||
      (isFarmer && from === 'new' && to === 'closed');
    if (roleOnly) throw E.forbidden('You cannot make this change.');
    throw E.invalid({ status: `An inquiry cannot move from ${from} to ${to}.` });
  }
  q.status = to;
  q.updatedAt = now();
  store.save();
  res.json({ inquiry: inquiryDto(q, req.user) });
});

app.use('/v1', v1);

// ---------------------------------------------------------------------------
// Dev-only routes (NOT part of the real backend)
// ---------------------------------------------------------------------------
if (DEV_ROUTES) {
  const dev = express.Router();
  // Not in the contract: the /dev page needs to find users to act on.
  dev.get('/users', (_req, res) => {
    res.json({
      items: db.users.map((u) => ({
        id: u.id,
        role: u.role,
        accountType: accountTypeOf(u),
        fullName: u.fullName,
        email: u.email,
        verificationStatus: u.verificationStatus,
        submittedAt: u.submittedAt ?? null,
      })),
    });
  });
  dev.post('/users/:id/verification', (req, res) => {
    const u = db.users.find((x) => x.id === req.params.id);
    if (!u) throw E.notFound('User not found.');
    const status = req.body?.status;
    if (!VERIFICATION_STATUSES.includes(status)) throw E.invalid({ status: 'Unknown status.' });
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) : '';
    if (status === 'rejected' && !note) throw E.invalid({ note: 'A note is required when rejecting.' });
    u.verificationStatus = status;
    u.verificationNote = status === 'rejected' ? note : null;
    store.save();
    res.json({ user: userDto(u) });
  });
  // Not in the contract: the mock sends no email, so the /dev page shows the
  // latest password reset link for a user.
  dev.get('/users/:id/password-reset', (req, res) => {
    const link = devResetLinks.get(req.params.id);
    if (!link) throw E.notFound('No reset link requested for this user (or it was already used).');
    res.json(link);
  });
  app.use('/dev', dev);
}

// ---------------------------------------------------------------------------
// 404 + error handler
// ---------------------------------------------------------------------------
app.use((_req, _res, next) => next(E.notFound()));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  let e = err;
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') e = E.tooLarge('The file is larger than the allowed size.');
    else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE')
      e = E.invalid({ files: 'Too many files or an unexpected file field.' });
    else e = E.invalid({ file: err.message });
  } else if (err?.type === 'entity.parse.failed') {
    e = E.invalid({}, 'The request body is not valid JSON.');
  } else if (err?.type === 'entity.too.large') {
    e = E.tooLarge('The request body is too large.');
  } else if (!(err instanceof ApiError)) {
    console.error('[mock-api] unexpected error:', err?.message ?? err);
    e = new ApiError(500, 'SERVER_ERROR', 'Something went wrong. Please try again.');
  }
  const body = { error: { code: e.code, message: e.message } };
  if (e.fields && e.code === 'VALIDATION_ERROR') body.error.fields = e.fields;
  res.status(e.status).json(body);
});

app.listen(PORT, () => {
  const s = store.load();
  console.log(
    `[mock-api] listening on http://localhost:${PORT}  (users: ${s.users.length}, products: ${s.products.length})`,
  );
  if (DEV_ROUTES) console.log('[mock-api] dev routes enabled at /dev/*');
});
