// Creates SIX dev-only test accounts. It NEVER creates products or inquiries.
// Password for all: ChangeMe123!
// Safe to run while the mock server is running: it re-reads the file on change.
import crypto from 'node:crypto';
import { load, save } from './db.js';
import { hashPassword } from './password.js';

const PASSWORD = 'ChangeMe123!';
const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

const farmerProfile = (label) => ({
  farmName: `Test Farm (${label})`,
  state: 'Kwara',
  town: 'Ilorin',
  address: 'Dev test address, not a real farm',
  produceCategories: ['vegetables'],
  experienceYears: null,
  about: 'Dev-only test account.',
});

const users = [
  {
    email: 'farmer.verified@test.farmtohome.local',
    role: 'farmer',
    accountType: 'business',
    nin: '00000000001',
    fullName: 'Test Farmer Verified',
    phone: '+2348000000001',
    verificationStatus: 'verified',
    profile: farmerProfile('verified'),
    docs: ['government_id', 'farm_photo'],
  },
  {
    email: 'farmer.pending@test.farmtohome.local',
    role: 'farmer',
    accountType: 'business',
    nin: '00000000002',
    fullName: 'Test Farmer Pending',
    phone: '+2348000000002',
    verificationStatus: 'pending',
    profile: farmerProfile('pending'),
    docs: ['government_id', 'farm_photo'],
  },
  {
    email: 'buyer.verified@test.farmtohome.local',
    role: 'buyer',
    accountType: 'business',
    fullName: 'Test Buyer Verified',
    phone: '+2348000000003',
    verificationStatus: 'verified',
    profile: {
      businessName: 'Test Buyer Business (verified)',
      businessType: 'restaurant',
      contactPersonName: 'Test Buyer Verified',
      contactPersonRole: null,
      address: 'Dev test address, not a real business',
      state: 'Lagos',
      town: 'Ikeja',
      cacNumber: null,
      weeklyNeedsNote: null,
    },
    docs: ['business_proof'],
  },
  {
    email: 'buyer.unverified@test.farmtohome.local',
    role: 'buyer',
    accountType: 'business',
    fullName: 'Test Buyer Unverified',
    phone: '+2348000000004',
    verificationStatus: 'unverified',
    profile: null,
    docs: [],
  },
  {
    email: 'seller.individual@test.farmtohome.local',
    role: 'farmer',
    accountType: 'individual',
    nin: '00000000005',
    fullName: 'Test Individual Seller',
    phone: '+2348000000005',
    verificationStatus: 'verified',
    profile: { ...farmerProfile('individual'), farmName: null, about: 'Dev-only individual seller.' },
    docs: ['government_id', 'farm_photo'],
  },
  {
    email: 'buyer.individual@test.farmtohome.local',
    role: 'buyer',
    accountType: 'individual',
    nin: '00000000006',
    fullName: 'Test Individual Buyer',
    phone: '+2348000000006',
    verificationStatus: 'verified',
    profile: {
      businessName: null,
      businessType: null,
      contactPersonName: 'Test Individual Buyer',
      contactPersonRole: null,
      address: 'Dev test address, not a real home',
      state: 'Lagos',
      town: 'Yaba',
      cacNumber: null,
      weeklyNeedsNote: null,
    },
    docs: [],
  },
];

const db = load();
let created = 0;
for (const spec of users) {
  if (db.users.some((u) => u.email === spec.email)) {
    console.log(`  exists   ${spec.email}`);
    continue;
  }
  const id = crypto.randomUUID();
  db.users.push({
    id,
    role: spec.role,
    accountType: spec.accountType,
    fullName: spec.fullName,
    email: spec.email,
    phone: spec.phone,
    passwordHash: hashPassword(PASSWORD),
    acceptedTermsAt: now,
    verificationStatus: spec.verificationStatus,
    verificationNote: null,
    submittedAt: spec.verificationStatus === 'unverified' ? null : now,
    profile: spec.profile,
    nin: spec.nin ?? null,
    avatarUrl: null,
    createdAt: now,
  });
  // Document records only (no files): enough for the status screens.
  for (const type of spec.docs) {
    db.documents.push({
      id: crypto.randomUUID(),
      userId: id,
      type,
      fileName: `${type}-dev-seed.pdf`,
      storedName: null,
      status: 'uploaded',
      uploadedAt: now,
    });
  }
  created += 1;
  console.log(`  created  ${spec.email}  (${spec.role}, ${spec.verificationStatus})`);
}
save();
console.log(`[mock-api] ${created} test user(s) created. Password: ${PASSWORD}`);
console.log('[mock-api] No products were created. The catalog stays empty until a farmer lists something.');
