// Tiny JSON-file store. Dev only: one process, synchronous writes, no locking.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// MOCK_STORAGE_DIR lets the smoke test use a throwaway folder instead of the dev data.
export const ROOT = process.env.MOCK_STORAGE_DIR
  ? path.resolve(process.env.MOCK_STORAGE_DIR)
  : path.resolve(here, '..');
export const DATA_DIR = path.join(ROOT, 'data');
export const UPLOAD_DIR = path.join(ROOT, 'uploads');
export const PRODUCT_UPLOAD_DIR = path.join(UPLOAD_DIR, 'products');
// Profile pictures are public, like product images.
export const AVATAR_UPLOAD_DIR = path.join(UPLOAD_DIR, 'avatars');
// Verification documents are stored here and are NEVER served over HTTP.
export const DOCUMENT_UPLOAD_DIR = path.join(UPLOAD_DIR, 'documents');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const empty = () => ({
  users: [],
  sessions: {},
  passwordResets: [],
  documents: [],
  products: [],
  images: [],
  inquiries: [],
});

export function ensureDirs() {
  for (const dir of [DATA_DIR, PRODUCT_UPLOAD_DIR, AVATAR_UPLOAD_DIR, DOCUMENT_UPLOAD_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

let cache = null;
let cacheMtime = 0;

const mtime = () => {
  try {
    return fs.statSync(DB_FILE).mtimeMs;
  } catch {
    return 0;
  }
};

/** Returns the database, re-reading it if another process (seed/reset) changed the file. */
export function load() {
  const m = mtime();
  if (cache && m === cacheMtime) return cache;
  ensureDirs();
  if (m) {
    cache = { ...empty(), ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) };
    cacheMtime = m;
  } else {
    cache = empty();
    save();
  }
  return cache;
}

export function save() {
  ensureDirs();
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache ?? empty(), null, 2));
  fs.renameSync(tmp, DB_FILE);
  cacheMtime = mtime();
}

export function reset() {
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
  fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
  cache = null;
  load();
}
