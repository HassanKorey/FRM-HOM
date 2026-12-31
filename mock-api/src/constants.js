// Enumerations and rules from docs/API_CONTRACT.md, section 2.
// Keep in sync with frontend/src/lib/constants.ts.

export const ROLES = ['farmer', 'buyer', 'admin'];
export const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'];
export const PRODUCT_CATEGORIES = [
  'vegetables',
  'fruits',
  'grains',
  'tubers',
  'poultry',
  'livestock',
  'seafood',
];
export const PRODUCT_STATUSES = ['draft', 'active', 'paused', 'sold_out', 'archived'];
export const SETTABLE_PRODUCT_STATUSES = ['draft', 'active', 'paused', 'sold_out'];
export const UNITS = ['kg', 'bag', 'crate', 'basket', 'tray', 'piece', 'head', 'bunch', 'litre'];
export const BUSINESS_TYPES = [
  'restaurant',
  'bakery',
  'hotel',
  'supermarket',
  'caterer',
  'processor',
  'other',
];
export const INQUIRY_STATUSES = ['new', 'accepted', 'declined', 'closed'];
export const DOCUMENT_TYPES = ['government_id', 'farm_photo', 'association_proof', 'business_proof'];
export const SEAFOOD_FORMS = ['fresh', 'frozen', 'dried', 'smoked'];

export const UNITS_BY_CATEGORY = {
  vegetables: ['kg', 'bag', 'basket', 'crate', 'bunch'],
  fruits: ['kg', 'basket', 'crate', 'piece'],
  grains: ['kg', 'bag'],
  tubers: ['kg', 'bag', 'piece'],
  poultry: ['piece', 'tray', 'crate', 'kg'],
  livestock: ['head', 'kg'],
  seafood: ['kg', 'crate', 'piece'],
};

export const ACCOUNT_TYPES = ['individual', 'business'];

// Required verification documents by role and account type (contract section 2).
export const DOCUMENTS_BY_ROLE = {
  farmer: {
    business: [
      { type: 'government_id', label: 'Government-issued ID', required: true },
      { type: 'farm_photo', label: 'Photo of your farm or produce', required: true },
      { type: 'association_proof', label: 'Cooperative or association proof', required: false },
    ],
    individual: [
      { type: 'government_id', label: 'Government-issued ID', required: true },
      { type: 'farm_photo', label: 'Photo of your produce or where you grow it', required: true },
    ],
  },
  buyer: {
    business: [
      {
        type: 'business_proof',
        label: 'Business proof (CAC certificate, storefront photo or similar)',
        required: true,
      },
      { type: 'government_id', label: 'Government-issued ID', required: false },
    ],
    individual: [{ type: 'government_id', label: 'Government-issued ID', required: false }],
  },
};

/** Users created before account types existed are treated as businesses. */
export const accountTypeOf = (u) => (u.accountType === 'individual' ? 'individual' : 'business');
export const documentsFor = (u) => DOCUMENTS_BY_ROLE[u.role]?.[accountTypeOf(u)] ?? [];

/** Who must give a NIN: every seller, and buyers signing up as individuals. */
export const ninRequired = (role, accountType) => role === 'farmer' || accountType === 'individual';

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo',
  'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa',
  'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba',
  'Yobe', 'Zamfara',
];

export const LIMITS = {
  imageMaxBytes: 5 * 1024 * 1024,
  documentMaxBytes: 8 * 1024 * 1024,
  maxImagesPerProduct: 6,
  maxPageSize: 50,
  defaultPageSize: 12,
};

export const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
export const DOCUMENT_MIME = [...IMAGE_MIME, 'application/pdf'];

// Nigerian mobile numbers in E.164: +234 followed by 10 digits starting 7, 8 or 9.
export const PHONE_E164_RE = /^\+234[789][01]\d{8}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// National Identification Number: 11 digits.
export const NIN_RE = /^\d{11}$/;
