// End-to-end smoke test of the mock API against the contract.
// Starts its own server on a spare port with a THROWAWAY storage folder, so it
// never touches the dev database (and never leaves products behind).
// Usage: npm run smoke
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 4100 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PORT}`;
const ORIGIN = 'http://localhost:3000';
const storage = fs.mkdtempSync(path.join(os.tmpdir(), 'ftn-mock-'));

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

let passed = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) passed += 1;
  else failures.push(`${name}${extra !== undefined ? ` -> ${JSON.stringify(extra)}` : ''}`);
}

class Client {
  cookie = '';
  async req(method, p, body, { form, origin = ORIGIN } = {}) {
    const headers = {};
    if (this.cookie) headers.cookie = this.cookie;
    if (origin) headers.origin = origin;
    let payload;
    if (form) payload = form;
    else if (body !== undefined) {
      headers['content-type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(`${BASE}${p}`, { method, headers, body: payload });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    const text = await res.text();
    let json;
    try {
      json = text ? JSON.parse(text) : undefined;
    } catch {
      json = text;
    }
    return { status: res.status, body: json };
  }
}

const file = (buf, name, type) => new Blob([buf], { type });

async function main() {
  const server = spawn(process.execPath, [path.join(here, '..', 'src', 'server.js')], {
    env: { ...process.env, PORT: String(PORT), MOCK_STORAGE_DIR: storage },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server did not start')), 60000);
    server.stdout.on('data', (d) => {
      if (String(d).includes('listening')) {
        clearTimeout(t);
        resolve();
      }
    });
    server.on('exit', (c) => reject(new Error(`server exited ${c}`)));
  });

  try {
    await run();
  } finally {
    server.kill();
    fs.rmSync(storage, { recursive: true, force: true });
  }
  console.log(`\n${passed} checks passed, ${failures.length} failed`);
  if (failures.length) {
    for (const f of failures) console.log(`  FAIL ${f}`);
    process.exitCode = 1;
  }
}

async function run() {
  const anon = new Client();
  const farmer = new Client();
  const buyer = new Client();
  const other = new Client();

  // Empty catalog
  let r = await anon.req('GET', '/v1/products');
  check('catalog starts empty', r.status === 200 && r.body.total === 0 && r.body.items.length === 0, r.body);

  // Auth
  r = await anon.req('GET', '/v1/auth/me');
  check('me 401 when signed out', r.status === 401 && r.body.error.code === 'UNAUTHENTICATED');
  r = await farmer.req('POST', '/v1/auth/register', { role: 'farmer', fullName: 'A', email: 'bad', phone: '123', password: 'x', acceptedTerms: false });
  check('register validation 422', r.status === 422 && ['accountType', 'fullName', 'email', 'phone', 'password', 'acceptedTerms'].every((k) => r.body.error.fields[k]), r.body);
  r = await farmer.req('POST', '/v1/auth/register', { role: 'farmer', accountType: 'business', fullName: 'Amina Yusuf', email: 'Amina@Example.com', phone: '+2348031234567', password: 'longenough', acceptedTerms: true });
  check('register farmer 201', r.status === 201 && r.body.user.accountType === 'business' && r.body.user.avatarUrl === null && r.body.user.verificationStatus === 'unverified' && r.body.user.profileComplete === false && r.body.user.profile === null, r.body);
  check('session cookie set', farmer.cookie.startsWith('ftn_session='));
  const farmerId = r.body.user.id;
  r = await other.req('POST', '/v1/auth/register', { role: 'buyer', accountType: 'business', fullName: 'Dup', email: 'amina@example.com', phone: '+2348031234568', password: 'longenough', acceptedTerms: true });
  check('duplicate email 422', r.status === 422 && r.body.error.fields.email, r.body);
  r = await farmer.req('POST', '/v1/auth/register', { role: 'farmer', accountType: 'business', fullName: 'Evil', email: 'evil@example.com', phone: '+2348031234569', password: 'longenough', acceptedTerms: true }, { origin: 'https://evil.example' });
  check('bad Origin rejected 403', r.status === 403, r.body);
  r = await anon.req('POST', '/v1/auth/login', { email: 'amina@example.com', password: 'wrong-password' });
  check('wrong password 401', r.status === 401, r.body);

  // Verification: farmer cannot create products yet
  const productInput = {
    name: 'Fresh Tomatoes',
    category: 'vegetables',
    description: 'Firm, red tomatoes harvested this week.',
    price: 25000,
    unit: 'basket',
    quantityAvailable: 40,
    minimumOrder: 2,
    location: { state: 'Kwara', town: 'Ilorin' },
    availableFrom: '2027-01-20',
    attributes: {},
  };
  r = await farmer.req('POST', '/v1/products', productInput);
  check('unverified farmer cannot create product (403 NOT_VERIFIED)', r.status === 403 && r.body.error.code === 'NOT_VERIFIED', r.body);

  r = await farmer.req('POST', '/v1/me/verification/submit');
  check('submit without profile/docs 422', r.status === 422 && r.body.error.fields.profile && r.body.error.fields.government_id && r.body.error.fields.farm_photo, r.body);

  const farmProfile = { farmName: 'Yusuf Farms', state: 'Kwara', town: 'Ilorin', address: 'Km 5, Ilorin-Jebba Road', produceCategories: ['vegetables', 'tubers'], experienceYears: 6, about: 'Family farm.' };
  r = await farmer.req('PUT', '/v1/me/profile', farmProfile);
  check('seller profile needs a NIN 422', r.status === 422 && r.body.error.fields.nin, r.body);
  r = await farmer.req('PUT', '/v1/me/profile', { ...farmProfile, nin: '1234' });
  check('NIN must be 11 digits 422', r.status === 422 && /11 digits/.test(r.body.error.fields.nin), r.body);
  r = await farmer.req('PUT', '/v1/me/profile', { ...farmProfile, nin: '123 4567 8901' });
  check('save profile 200', r.status === 200 && r.body.user.profileComplete === true, r.body);
  check('NIN never returned, only last 4', r.body.user.profile.ninLast4 === '8901' && !('nin' in r.body.user.profile) && !JSON.stringify(r.body).includes('12345678901'), r.body);
  r = await farmer.req('PUT', '/v1/me/profile', { ...farmProfile, about: 'Family farm, since 2019.' });
  check('omitting NIN keeps the stored one', r.status === 200 && r.body.user.profile.ninLast4 === '8901', r.body);
  r = await farmer.req('PUT', '/v1/me/profile', { farmName: 'Y', state: 'Atlantis', town: '', address: '', produceCategories: [] });
  check('invalid profile 422', r.status === 422 && r.body.error.fields.state, r.body);

  r = await farmer.req('GET', '/v1/me/verification');
  check('verification shape', r.status === 200 && r.body.status === 'unverified' && r.body.requiredDocuments.length === 3 && r.body.note === null, r.body);

  let form = new FormData();
  form.append('type', 'government_id');
  form.append('file', file(Buffer.from('not an image at all, just text'), 'id.txt', 'image/png'));
  r = await farmer.req('POST', '/v1/me/verification/documents', undefined, { form });
  check('document wrong type 415', r.status === 415 && r.body.error.code === 'UNSUPPORTED_FILE_TYPE', r.body);

  form = new FormData();
  form.append('type', 'government_id');
  form.append('file', file(Buffer.alloc(8 * 1024 * 1024 + 10, 0x25), 'big.pdf', 'application/pdf'));
  r = await farmer.req('POST', '/v1/me/verification/documents', undefined, { form });
  check('document too large 413', r.status === 413 && r.body.error.code === 'FILE_TOO_LARGE', r.body);

  form = new FormData();
  form.append('type', 'business_proof');
  form.append('file', file(PDF, 'cac.pdf', 'application/pdf'));
  r = await farmer.req('POST', '/v1/me/verification/documents', undefined, { form });
  check('farmer cannot upload business_proof 422', r.status === 422 && r.body.error.fields.type, r.body);

  for (const [type, buf, name, mime] of [['government_id', PDF, 'id.pdf', 'application/pdf'], ['farm_photo', PNG, 'farm.png', 'image/png']]) {
    form = new FormData();
    form.append('type', type);
    form.append('file', file(buf, name, mime));
    r = await farmer.req('POST', '/v1/me/verification/documents', undefined, { form });
    check(`upload ${type} 201`, r.status === 201 && r.body.document.type === type && !('url' in r.body.document), r.body);
  }
  r = await farmer.req('GET', '/v1/me/verification');
  const docId = r.body.requiredDocuments.find((d) => d.type === 'farm_photo').document.id;
  check('no document file served publicly', (await anon.req('GET', `/files/documents/${docId}.png`)).status === 404);

  r = await farmer.req('POST', '/v1/me/verification/submit');
  check('submit 202 pending', r.status === 202 && r.body.status === 'pending', r.body);
  r = await farmer.req('PUT', '/v1/me/profile', { farmName: 'Changed Farm', state: 'Kwara', town: 'Ilorin', address: 'Km 5, Ilorin-Jebba Road', produceCategories: ['vegetables'] });
  check('profile locked while pending', r.status === 403, r.body);
  r = await farmer.req('DELETE', `/v1/me/verification/documents/${docId}`);
  check('documents locked while pending', r.status === 403, r.body);

  // Reject, then resubmit, then approve
  r = await anon.req('POST', `/dev/users/${farmerId}/verification`, { status: 'rejected', note: 'ID unreadable.' });
  check('dev reject', r.status === 200 && r.body.user.verificationStatus === 'rejected');
  r = await farmer.req('GET', '/v1/me/verification');
  check('rejected shows note', r.body.status === 'rejected' && r.body.note === 'ID unreadable.', r.body);
  r = await farmer.req('POST', '/v1/me/verification/submit');
  check('resubmit after rejection', r.status === 202, r.body);
  r = await anon.req('POST', `/dev/users/${farmerId}/verification`, { status: 'verified' });
  check('dev approve', r.status === 200 && r.body.user.verificationStatus === 'verified');

  // Products
  r = await farmer.req('POST', '/v1/products', { ...productInput, unit: 'head', minimumOrder: 100, location: { state: 'Nowhere', town: 'X' } });
  check('product validation 422 with nested keys', r.status === 422 && r.body.error.fields.unit && r.body.error.fields.minimumOrder && r.body.error.fields['location.state'], r.body);
  r = await farmer.req('POST', '/v1/products', productInput);
  check('create product draft 201', r.status === 201 && r.body.product.status === 'draft' && r.body.product.farmer.verified === true, r.body);
  const pid = r.body.product.id;
  r = await farmer.req('PATCH', `/v1/products/${pid}/status`, { status: 'active' });
  check('publish without image 422', r.status === 422 && r.body.error.fields.images, r.body);

  form = new FormData();
  form.append('files', file(PNG, 'a.png', 'image/png'));
  form.append('files', file(PNG, 'b.png', 'image/png'));
  r = await farmer.req('POST', `/v1/products/${pid}/images`, undefined, { form });
  check('upload 2 images 201', r.status === 201 && r.body.images.length === 2, r.body);
  const [img1, img2] = r.body.images;
  form = new FormData();
  for (let i = 0; i < 5; i++) form.append('files', file(PNG, `x${i}.png`, 'image/png'));
  r = await farmer.req('POST', `/v1/products/${pid}/images`, undefined, { form });
  check('more than 6 images 422', r.status === 422, r.body);
  form = new FormData();
  form.append('files', file(Buffer.alloc(5 * 1024 * 1024 + 10, 0xff), 'huge.jpg', 'image/jpeg'));
  r = await farmer.req('POST', `/v1/products/${pid}/images`, undefined, { form });
  check('image too large 413', r.status === 413, r.body);
  form = new FormData();
  form.append('files', file(PDF, 'doc.pdf', 'image/jpeg'));
  r = await farmer.req('POST', `/v1/products/${pid}/images`, undefined, { form });
  check('pdf as product image 415', r.status === 415, r.body);

  r = await farmer.req('PUT', `/v1/products/${pid}/images/order`, { imageIds: [img2.id, img1.id] });
  check('reorder images', r.status === 200 && r.body.images[0].id === img2.id && r.body.images[0].sortOrder === 0, r.body);
  r = await anon.req('GET', img2.url);
  check('product image served publicly', r.status === 200);

  r = await anon.req('GET', `/v1/products/${pid}`);
  check('draft not public (404)', r.status === 404, r.body);
  r = await farmer.req('PATCH', `/v1/products/${pid}/status`, { status: 'active' });
  check('publish 200', r.status === 200 && r.body.product.status === 'active', r.body);
  r = await anon.req('GET', '/v1/products?q=tomato&category=vegetables&state=Kwara&sort=price_asc');
  check('public catalog lists it', r.status === 200 && r.body.total === 1 && r.body.items[0].id === pid, r.body);
  r = await anon.req('GET', '/v1/products?category=fruits');
  check('category filter excludes it', r.body.total === 0);
  r = await anon.req('GET', `/v1/products/${pid}`);
  check('public detail 200', r.status === 200 && r.body.product.images[0].id === img2.id, r.body);
  r = await farmer.req('DELETE', `/v1/products/${pid}/images/${img1.id}`);
  check('delete one image of active product 204', r.status === 204);
  r = await farmer.req('DELETE', `/v1/products/${pid}/images/${img2.id}`);
  check('active product cannot drop to 0 images 422', r.status === 422, r.body);
  r = await farmer.req('GET', '/v1/me/products');
  check('me/products lists own', r.status === 200 && r.body.total === 1, r.body);

  // Inquiries
  r = await buyer.req('POST', '/v1/auth/register', { role: 'buyer', accountType: 'business', fullName: 'Tunde Bello', email: 'tunde@example.com', phone: '08031234560'.replace(/^0/, '+234'), password: 'longenough', acceptedTerms: true });
  check('register buyer', r.status === 201, r.body);
  const buyerId = r.body.user.id;
  const inquiry = { quantity: 5, deliveryLocation: 'Ikeja, Lagos', neededBy: '2099-02-01', note: 'Please confirm freshness.' };
  r = await buyer.req('POST', `/v1/products/${pid}/inquiries`, inquiry);
  check('unverified buyer 403 NOT_VERIFIED', r.status === 403 && r.body.error.code === 'NOT_VERIFIED', r.body);
  r = await farmer.req('POST', `/v1/products/${pid}/inquiries`, inquiry);
  check('farmer cannot send inquiry 403 FORBIDDEN', r.status === 403 && r.body.error.code === 'FORBIDDEN', r.body);
  await buyer.req('PUT', '/v1/me/profile', { businessName: 'Green Plate Kitchen', businessType: 'restaurant', contactPersonName: 'Tunde Bello', address: '12 Allen Avenue', state: 'Lagos', town: 'Ikeja' });
  await anon.req('POST', `/dev/users/${buyerId}/verification`, { status: 'verified' });
  r = await buyer.req('POST', `/v1/products/${pid}/inquiries`, { ...inquiry, quantity: 1 });
  check('quantity below minimum 422', r.status === 422 && r.body.error.fields.quantity, r.body);
  r = await buyer.req('POST', `/v1/products/${pid}/inquiries`, inquiry);
  check('send inquiry 201, no contact yet', r.status === 201 && r.body.inquiry.status === 'new' && r.body.inquiry.counterpartContact === null, r.body);
  const qid = r.body.inquiry.id;
  r = await buyer.req('POST', `/v1/products/${pid}/inquiries`, inquiry);
  check('duplicate open inquiry 409', r.status === 409 && r.body.error.code === 'CONFLICT', r.body);
  r = await buyer.req('PATCH', `/v1/inquiries/${qid}/status`, { status: 'accepted' });
  check('buyer cannot accept 403', r.status === 403, r.body);
  r = await other.req('POST', '/v1/auth/register', { role: 'farmer', accountType: 'business', fullName: 'Other Farmer', email: 'other@example.com', phone: '+2348031234570', password: 'longenough', acceptedTerms: true });
  r = await other.req('GET', `/v1/inquiries/${qid}`);
  check('non-party gets 404', r.status === 404, r.body);
  r = await farmer.req('GET', '/v1/me/inquiries?status=new');
  check('farmer sees new inquiry without contact', r.body.total === 1 && r.body.items[0].counterpartContact === null, r.body);
  r = await farmer.req('PATCH', `/v1/inquiries/${qid}/status`, { status: 'accepted' });
  check('farmer accepts, sees buyer contact', r.status === 200 && r.body.inquiry.counterpartContact?.name === 'Tunde Bello' && r.body.inquiry.counterpartContact?.phone === '+2348031234560', r.body);
  r = await buyer.req('GET', `/v1/inquiries/${qid}`);
  check('buyer sees farmer contact', r.body.inquiry.counterpartContact?.name === 'Amina Yusuf' && r.body.inquiry.counterpartContact?.phone === '+2348031234567', r.body);
  r = await buyer.req('PATCH', `/v1/inquiries/${qid}/status`, { status: 'declined' });
  check('invalid transition 422', r.status === 422, r.body);
  r = await buyer.req('PATCH', `/v1/inquiries/${qid}/status`, { status: 'closed' });
  check('either party closes accepted', r.status === 200 && r.body.inquiry.status === 'closed' && r.body.inquiry.counterpartContact === null, r.body);

  // Individual accounts (contract v0.2): no business details, NIN instead.
  const person = new Client();
  r = await person.req('POST', '/v1/auth/register', { role: 'buyer', accountType: 'individual', fullName: 'Ngozi Okafor', email: 'ngozi@example.com', phone: '+2348031234571', password: 'longenough', acceptedTerms: true });
  check('register individual buyer 201', r.status === 201 && r.body.user.accountType === 'individual', r.body);
  const personId = r.body.user.id;
  r = await person.req('GET', '/v1/me/verification');
  check('individual buyer needs no documents', r.body.requiredDocuments.every((d) => !d.required), r.body);
  const home = { address: '4 Herbert Macaulay Way', state: 'Lagos', town: 'Yaba' };
  r = await person.req('PUT', '/v1/me/profile', home);
  check('individual buyer needs a NIN, not business details', r.status === 422 && Object.keys(r.body.error.fields).join() === 'nin', r.body);
  r = await person.req('PUT', '/v1/me/profile', { ...home, nin: '22233344455', businessName: 'Ignored' });
  check('individual buyer profile saved', r.status === 200 && r.body.user.profile.businessName === null && r.body.user.profile.contactPersonName === 'Ngozi Okafor', r.body);
  r = await person.req('POST', '/v1/me/verification/submit');
  check('individual buyer submits with no documents', r.status === 202, r.body);
  await anon.req('POST', `/dev/users/${personId}/verification`, { status: 'verified' });
  r = await person.req('POST', `/v1/products/${pid}/inquiries`, inquiry);
  check('individual buyer inquiry shows their name', r.status === 201 && r.body.inquiry.buyer.businessName === 'Ngozi Okafor' && r.body.inquiry.buyer.businessType === null && r.body.inquiry.buyer.accountType === 'individual', r.body);
  r = await farmer.req('PATCH', `/v1/inquiries/${r.body.inquiry.id}/status`, { status: 'accepted' });
  check('farmer sees individual buyer contact', r.body.inquiry.counterpartContact?.name === 'Ngozi Okafor', r.body);

  const seller = new Client();
  r = await seller.req('POST', '/v1/auth/register', { role: 'farmer', accountType: 'individual', fullName: 'Musa Bala', email: 'musa@example.com', phone: '+2348031234572', password: 'longenough', acceptedTerms: true });
  const sellerId = r.body.user.id;
  r = await seller.req('GET', '/v1/me/verification');
  check('individual seller documents', r.body.requiredDocuments.map((d) => `${d.type}:${d.required}`).join() === 'government_id:true,farm_photo:true', r.body);
  r = await seller.req('PUT', '/v1/me/profile', { state: 'Kano', town: 'Kano', address: '12 Zoo Road, Kano', produceCategories: ['grains'], nin: '33344455566' });
  check('individual seller needs no farm name', r.status === 200 && r.body.user.profileComplete, r.body);
  r = await farmer.req('PUT', '/v1/me/profile', { farmName: '', state: 'Kwara', town: 'Ilorin', address: 'Km 5, Ilorin-Jebba Road', produceCategories: ['vegetables'] });
  check('business seller still needs a farm name', r.status === 403 || (r.status === 422 && r.body.error.fields.farmName), r.body);
  await anon.req('POST', `/dev/users/${sellerId}/verification`, { status: 'verified' });
  r = await seller.req('POST', '/v1/products', { ...productInput, name: 'Millet' , category: 'grains', unit: 'bag' });
  check('individual seller listing shows their name', r.status === 201 && r.body.product.farmer.farmName === 'Musa Bala' && r.body.product.farmer.accountType === 'individual', r.body);

  // Profile pictures
  form = new FormData();
  form.append('file', file(PDF, 'me.pdf', 'application/pdf'));
  r = await seller.req('POST', '/v1/me/avatar', undefined, { form });
  check('avatar must be an image 415', r.status === 415, r.body);
  form = new FormData();
  form.append('file', file(PNG, 'me.png', 'image/png'));
  r = await seller.req('POST', '/v1/me/avatar', undefined, { form });
  const avatarUrl = r.body?.user?.avatarUrl;
  check('upload avatar 200', r.status === 200 && /^\/files\/avatars\/.+\.png$/.test(avatarUrl ?? ''), r.body);
  check('avatar served publicly', (await anon.req('GET', avatarUrl)).status === 200);
  r = await seller.req('GET', '/v1/me/products');
  check('listing carries the seller avatar', r.body.items[0].farmer.avatarUrl === avatarUrl, r.body);
  r = await seller.req('DELETE', '/v1/me/avatar');
  check('remove avatar', r.status === 200 && r.body.user.avatarUrl === null, r.body);
  check('removed avatar no longer served', (await anon.req('GET', avatarUrl)).status === 404);
  r = await anon.req('POST', '/v1/me/avatar');
  check('avatar needs sign-in 401', r.status === 401, r.body);

  // Loss of verification hides products; archive
  await anon.req('POST', `/dev/users/${farmerId}/verification`, { status: 'unverified' });
  r = await anon.req('GET', '/v1/products');
  check('unverified farmer products hidden', r.body.total === 0, r.body);
  await anon.req('POST', `/dev/users/${farmerId}/verification`, { status: 'verified' });
  r = await farmer.req('DELETE', `/v1/products/${pid}`);
  check('archive 204', r.status === 204);
  r = await farmer.req('GET', '/v1/me/products');
  check('archived hidden from default list', r.body.total === 0, r.body);
  r = await farmer.req('GET', '/v1/me/products?status=archived');
  check('archived listed with status=archived', r.body.total === 1, r.body);
  r = await anon.req('GET', '/v1/products');
  check('archived not public', r.body.total === 0);

  r = await farmer.req('POST', '/v1/auth/logout');
  check('logout 204', r.status === 204);
  r = await farmer.req('GET', '/v1/auth/me');
  check('after logout 401', r.status === 401);
  r = await anon.req('POST', '/v1/auth/forgot-password', { email: 'nobody@example.com' });
  check('forgot-password 202', r.status === 202);
  r = await anon.req('GET', `/dev/users/${buyerId}/password-reset`);
  check('no reset link before one is requested', r.status === 404, r.body);

  // Password reset (C20): the buyer is still signed in, so we can check that
  // a reset signs out existing sessions.
  r = await anon.req('POST', '/v1/auth/forgot-password', { email: 'TUNDE@example.com' });
  check('forgot-password for a real account 202', r.status === 202);
  r = await anon.req('GET', `/dev/users/${buyerId}/password-reset`);
  const resetToken = r.status === 200 ? new URL(r.body.url).searchParams.get('token') : null;
  check('dev route returns the reset link', r.status === 200 && !!resetToken && r.body.url.includes('/reset-password?token='), r.body);
  r = await anon.req('POST', '/v1/auth/reset-password', { token: resetToken, newPassword: 'short' });
  check('reset with short password 422 newPassword', r.status === 422 && r.body.error.fields.newPassword && !r.body.error.fields.token, r.body);
  r = await anon.req('POST', '/v1/auth/reset-password', { token: 'not-a-real-token', newPassword: 'brand-new-pass' });
  check('reset with unknown token 422 token', r.status === 422 && r.body.error.fields.token, r.body);
  r = await anon.req('POST', '/v1/auth/reset-password', { token: resetToken, newPassword: 'brand-new-pass' });
  check('reset 204', r.status === 204, r.body);
  r = await anon.req('POST', '/v1/auth/reset-password', { token: resetToken, newPassword: 'another-pass-1' });
  check('reset link is single use (422 token)', r.status === 422 && r.body.error.fields.token, r.body);
  r = await buyer.req('GET', '/v1/auth/me');
  check('reset signs out existing sessions', r.status === 401, r.body);
  r = await anon.req('POST', '/v1/auth/login', { email: 'tunde@example.com', password: 'longenough' });
  check('old password no longer works', r.status === 401, r.body);
  r = await buyer.req('POST', '/v1/auth/login', { email: 'tunde@example.com', password: 'brand-new-pass' });
  check('new password works', r.status === 200, r.body);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
