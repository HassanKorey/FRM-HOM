import type {
  BusinessType,
  DocumentType,
  InquiryStatus,
  ProductCategory,
  ProductStatus,
  SeafoodForm,
  Unit,
  VerificationStatus,
} from '@/types/api';

/** Enumerations and rules from docs/API_CONTRACT.md section 2. */

export const CATEGORIES: readonly ProductCategory[] = [
  'vegetables',
  'fruits',
  'grains',
  'tubers',
  'poultry',
  'livestock',
  'seafood',
] as const;

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  vegetables: 'Vegetables',
  fruits: 'Fruits',
  grains: 'Grains',
  tubers: 'Tubers',
  poultry: 'Poultry',
  livestock: 'Livestock',
  seafood: 'Seafood',
};

export const UNITS: readonly Unit[] = [
  'kg',
  'bag',
  'crate',
  'basket',
  'tray',
  'piece',
  'head',
  'bunch',
  'litre',
] as const;

export const UNIT_LABELS: Record<Unit, string> = {
  kg: 'kg',
  bag: 'bag',
  crate: 'crate',
  basket: 'basket',
  tray: 'tray',
  piece: 'piece',
  head: 'head',
  bunch: 'bunch',
  litre: 'litre',
};

export const UNITS_BY_CATEGORY: Record<ProductCategory, readonly Unit[]> = {
  vegetables: ['kg', 'bag', 'basket', 'crate', 'bunch'],
  fruits: ['kg', 'basket', 'crate', 'piece'],
  grains: ['kg', 'bag'],
  tubers: ['kg', 'bag', 'piece'],
  poultry: ['piece', 'tray', 'crate', 'kg'],
  livestock: ['head', 'kg'],
  seafood: ['kg', 'crate', 'piece'],
};

/** Which category-specific attribute fields to show. */
export const ATTRIBUTES_BY_CATEGORY: Record<
  ProductCategory,
  readonly ('breed' | 'ageMonths' | 'averageWeightKg' | 'form')[]
> = {
  vegetables: [],
  fruits: [],
  grains: [],
  tubers: [],
  poultry: ['breed'],
  livestock: ['breed', 'ageMonths', 'averageWeightKg'],
  seafood: ['form', 'averageWeightKg'],
};

export const SEAFOOD_FORMS: readonly SeafoodForm[] = ['fresh', 'frozen', 'dried', 'smoked'];
export const SEAFOOD_FORM_LABELS: Record<SeafoodForm, string> = {
  fresh: 'Fresh',
  frozen: 'Frozen',
  dried: 'Dried',
  smoked: 'Smoked',
};

export const BUSINESS_TYPES: readonly BusinessType[] = [
  'restaurant',
  'bakery',
  'hotel',
  'supermarket',
  'caterer',
  'processor',
  'other',
];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  restaurant: 'Restaurant',
  bakery: 'Bakery',
  hotel: 'Hotel',
  supermarket: 'Supermarket',
  caterer: 'Caterer',
  processor: 'Food processor',
  other: 'Other',
};

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  draft: 'Draft',
  active: 'Published',
  paused: 'Paused',
  sold_out: 'Sold out',
  archived: 'Archived',
};

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New',
  accepted: 'Accepted',
  declined: 'Declined',
  closed: 'Closed',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'Not verified',
  pending: 'Under review',
  verified: 'Verified',
  rejected: 'Action needed',
};

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  government_id: 'Government-issued ID',
  farm_photo: 'Photo of your farm or produce',
  association_proof: 'Cooperative or association proof',
  business_proof: 'Business proof',
};

/** 36 states plus FCT. */
export const NIGERIAN_STATES = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
] as const;

export const LIMITS = {
  imageMaxBytes: 5 * 1024 * 1024,
  documentMaxBytes: 8 * 1024 * 1024,
  maxImagesPerProduct: 6,
  maxPageSize: 50,
  catalogPageSize: 12,
  imageMaxEdge: 1600,
  imageQuality: 0.8,
} as const;

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_MIME_TYPES = [...IMAGE_MIME_TYPES, 'application/pdf'] as const;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
] as const;
