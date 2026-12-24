/**
 * Types mirroring docs/API_CONTRACT.md (v0.1) exactly.
 * If you change anything here, change the contract first and tell the backend developer.
 */

// ---- 2. Enumerations ---------------------------------------------------------
export type Role = 'farmer' | 'buyer' | 'admin';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type ProductCategory =
  | 'vegetables'
  | 'fruits'
  | 'grains'
  | 'tubers'
  | 'poultry'
  | 'livestock'
  | 'seafood';
export type ProductStatus = 'draft' | 'active' | 'paused' | 'sold_out' | 'archived';
export type Unit = 'kg' | 'bag' | 'crate' | 'basket' | 'tray' | 'piece' | 'head' | 'bunch' | 'litre';
export type BusinessType =
  | 'restaurant'
  | 'bakery'
  | 'hotel'
  | 'supermarket'
  | 'caterer'
  | 'processor'
  | 'other';
export type InquiryStatus = 'new' | 'accepted' | 'declined' | 'closed';
export type DocumentType = 'government_id' | 'farm_photo' | 'association_proof' | 'business_proof';
export type SeafoodForm = 'fresh' | 'frozen' | 'dried' | 'smoked';

/** ISO 8601 UTC timestamp, e.g. "2027-01-12T09:30:00Z". */
export type IsoDateTime = string;
/** Date-only, "YYYY-MM-DD". */
export type IsoDate = string;

// ---- 1. Conventions -----------------------------------------------------------
export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_VERIFIED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR';

export interface ApiErrorBody {
  error: {
    code: ErrorCode | (string & {});
    message: string;
    fields?: Record<string, string>;
  };
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

// ---- 3. Data shapes -------------------------------------------------------------
export interface FarmerProfile {
  farmName: string;
  state: string;
  town: string;
  address: string;
  produceCategories: ProductCategory[];
  experienceYears?: number | null;
  /** Max 500 chars. */
  about?: string | null;
}

export interface BuyerProfile {
  businessName: string;
  businessType: BusinessType;
  contactPersonName: string;
  contactPersonRole?: string | null;
  address: string;
  state: string;
  town: string;
  cacNumber?: string | null;
  weeklyNeedsNote?: string | null;
}

export type Profile = FarmerProfile | BuyerProfile;

export interface User {
  id: string;
  role: Role;
  fullName: string;
  email: string;
  /** E.164, e.g. "+2348031234567". */
  phone: string;
  verificationStatus: VerificationStatus;
  profileComplete: boolean;
  profile: Profile | null;
  createdAt: IsoDateTime;
}

export interface ProductLocation {
  state: string;
  town: string;
}

export interface ProductAttributes {
  /** Livestock, poultry. */
  breed?: string | null;
  /** Livestock. */
  ageMonths?: number | null;
  /** Livestock, seafood. */
  averageWeightKg?: number | null;
  /** Seafood. */
  form?: SeafoodForm | null;
}

export interface ProductImage {
  id: string;
  url: string;
  sortOrder: number;
}

export interface ProductFarmer {
  id: string;
  farmName: string;
  state: string;
  town: string;
  verified: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  /** Whole Naira. */
  price: number;
  unit: Unit;
  quantityAvailable: number;
  minimumOrder?: number | null;
  location: ProductLocation;
  availableFrom?: IsoDate | null;
  attributes?: ProductAttributes | null;
  /** images[0] (lowest sortOrder) is the cover. */
  images: ProductImage[];
  status: ProductStatus;
  farmer: ProductFarmer;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface ProductInput {
  name: string;
  category: ProductCategory;
  description: string;
  price: number;
  unit: Unit;
  quantityAvailable: number;
  minimumOrder?: number | null;
  location: ProductLocation;
  availableFrom?: IsoDate | null;
  attributes?: ProductAttributes;
}

export interface CounterpartContact {
  name: string;
  phone: string;
}

export interface Inquiry {
  id: string;
  product: { id: string; name: string; unit: Unit; price: number; imageUrl: string | null };
  buyer: {
    id: string;
    businessName: string;
    businessType: BusinessType;
    state: string;
    verified: boolean;
  };
  farmer: { id: string; farmName: string };
  quantity: number;
  deliveryLocation: string;
  neededBy: IsoDate;
  note?: string | null;
  status: InquiryStatus;
  /** Only present when status is "accepted". The other party's contact. */
  counterpartContact: CounterpartContact | null;
  createdAt: IsoDateTime;
}

export interface InquiryInput {
  quantity: number;
  deliveryLocation: string;
  neededBy: IsoDate;
  note?: string | null;
}

export interface VerificationDocument {
  id: string;
  type: DocumentType;
  fileName: string;
  status: 'uploaded' | (string & {});
  uploadedAt: IsoDateTime;
}

export interface RequiredDocument {
  type: DocumentType;
  label: string;
  required: boolean;
  document: VerificationDocument | null;
}

export interface VerificationState {
  status: VerificationStatus;
  /** Reviewer's reason; only set when status is "rejected". */
  note: string | null;
  submittedAt: IsoDateTime | null;
  requiredDocuments: RequiredDocument[];
}

// ---- 4. Requests / responses ------------------------------------------------------
export interface RegisterInput {
  role: 'farmer' | 'buyer';
  fullName: string;
  email: string;
  phone: string;
  password: string;
  acceptedTerms: true;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProductListQuery {
  q?: string;
  category?: ProductCategory;
  state?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export interface MyProductsQuery {
  status?: ProductStatus;
  page?: number;
  pageSize?: number;
}

export interface MyInquiriesQuery {
  status?: InquiryStatus;
  page?: number;
  pageSize?: number;
}

export type UserResponse = { user: User };
export type ProductResponse = { product: Product };
export type ImagesResponse = { images: ProductImage[] };
export type InquiryResponse = { inquiry: Inquiry };
export type DocumentResponse = { document: VerificationDocument };
export type ProfileResponse = { profile: Profile | null };
export type SubmitVerificationResponse = { status: 'pending' };
