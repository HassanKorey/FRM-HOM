// Request validation mirroring docs/API_CONTRACT.md. Each validator returns
// { value, fields } where `fields` maps request field names to messages.
import {
  ACCOUNT_TYPES,
  BUSINESS_TYPES,
  DATE_RE,
  EMAIL_RE,
  NIGERIAN_STATES,
  NIN_RE,
  PHONE_E164_RE,
  PRODUCT_CATEGORIES,
  SEAFOOD_FORMS,
  UNITS_BY_CATEGORY,
  ninRequired,
} from './constants.js';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const isInt = (v) => typeof v === 'number' && Number.isInteger(v);
const isEmpty = (v) => v === undefined || v === null || v === '';

export function isValidDate(s) {
  if (typeof s !== 'string' || !DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function text(fields, key, raw, { min = 1, max, label, optional = false }) {
  const v = str(raw);
  if (!v) {
    if (!optional) fields[key] = `${label} is required.`;
    return optional ? null : v;
  }
  if (v.length < min) fields[key] = `${label} must be at least ${min} characters.`;
  else if (max && v.length > max) fields[key] = `${label} must be at most ${max} characters.`;
  return v;
}

export function validateRegister(body) {
  const b = isObj(body) ? body : {};
  const fields = {};
  if (b.role !== 'farmer' && b.role !== 'buyer') fields.role = 'Choose Farmer or Buyer.';
  if (!ACCOUNT_TYPES.includes(b.accountType))
    fields.accountType = 'Choose whether you are signing up as an individual or a business.';
  const fullName = text(fields, 'fullName', b.fullName, { min: 2, max: 80, label: 'Full name' });
  const email = str(b.email).toLowerCase();
  if (!EMAIL_RE.test(email)) fields.email = 'Enter a valid email address.';
  const phone = str(b.phone);
  if (!PHONE_E164_RE.test(phone)) fields.phone = 'Enter a valid Nigerian phone number.';
  if (typeof b.password !== 'string' || b.password.length < 8)
    fields.password = 'Password must be at least 8 characters.';
  else if (b.password.length > 128) fields.password = 'Password must be at most 128 characters.';
  if (b.acceptedTerms !== true) fields.acceptedTerms = 'You must accept the terms to continue.';
  return {
    value: { role: b.role, accountType: b.accountType, fullName, email, phone, password: b.password },
    fields,
  };
}

/**
 * NIN is write-only: it is returned as `nin` (to store) and never echoed back.
 * Omitting it keeps the stored one; it is required only when none is stored yet.
 */
function validateNin(fields, raw, { required, hasNin }) {
  const v = typeof raw === 'string' ? raw.replace(/\s+/g, '') : '';
  if (!v) {
    if (required && !hasNin) fields.nin = 'Enter your NIN.';
    return null;
  }
  if (!NIN_RE.test(v)) fields.nin = 'NIN must be 11 digits.';
  return v;
}

/** ctx: { accountType: 'individual' | 'business', hasNin: boolean } */
export function validateFarmerProfile(body, ctx) {
  const b = isObj(body) ? body : {};
  const fields = {};
  const isBusiness = ctx.accountType === 'business';
  // Individuals may leave this blank; they are shown by their own name.
  const farmName = text(fields, 'farmName', b.farmName, {
    min: 2,
    max: 100,
    label: 'Farm name',
    optional: !isBusiness,
  });
  if (!NIGERIAN_STATES.includes(b.state)) fields.state = 'Choose a state.';
  const town = text(fields, 'town', b.town, { min: 2, max: 60, label: 'Town' });
  const address = text(fields, 'address', b.address, { min: 5, max: 200, label: 'Address' });
  let produceCategories = [];
  if (
    !Array.isArray(b.produceCategories) ||
    b.produceCategories.length === 0 ||
    !b.produceCategories.every((c) => PRODUCT_CATEGORIES.includes(c))
  ) {
    fields.produceCategories = 'Choose at least one produce category.';
  } else {
    produceCategories = [...new Set(b.produceCategories)];
  }
  let experienceYears = null;
  if (!isEmpty(b.experienceYears)) {
    if (!isInt(b.experienceYears) || b.experienceYears < 0 || b.experienceYears > 80)
      fields.experienceYears = 'Enter a whole number of years between 0 and 80.';
    else experienceYears = b.experienceYears;
  }
  const about = text(fields, 'about', b.about, { max: 500, label: 'About', optional: true });
  const nin = validateNin(fields, b.nin, { required: ninRequired('farmer', ctx.accountType), hasNin: ctx.hasNin });
  return {
    value: { farmName, state: b.state, town, address, produceCategories, experienceYears, about },
    nin,
    fields,
  };
}

/** ctx: { accountType, hasNin, fullName }. Individuals give no business details. */
export function validateBuyerProfile(body, ctx) {
  const b = isObj(body) ? body : {};
  const fields = {};
  const nin = validateNin(fields, b.nin, { required: ninRequired('buyer', ctx.accountType), hasNin: ctx.hasNin });
  if (ctx.accountType === 'individual') {
    const address = text(fields, 'address', b.address, { min: 5, max: 200, label: 'Address' });
    if (!NIGERIAN_STATES.includes(b.state)) fields.state = 'Choose a state.';
    const town = text(fields, 'town', b.town, { min: 2, max: 60, label: 'Town' });
    const weeklyNeedsNote = text(fields, 'weeklyNeedsNote', b.weeklyNeedsNote, {
      max: 500,
      label: 'Weekly needs',
      optional: true,
    });
    return {
      value: {
        businessName: null,
        businessType: null,
        contactPersonName: ctx.fullName,
        contactPersonRole: null,
        address,
        state: b.state,
        town,
        cacNumber: null,
        weeklyNeedsNote,
      },
      nin,
      fields,
    };
  }
  const businessName = text(fields, 'businessName', b.businessName, {
    min: 2,
    max: 100,
    label: 'Business name',
  });
  if (!BUSINESS_TYPES.includes(b.businessType)) fields.businessType = 'Choose a business type.';
  const contactPersonName = text(fields, 'contactPersonName', b.contactPersonName, {
    min: 2,
    max: 80,
    label: 'Contact person name',
  });
  const contactPersonRole = text(fields, 'contactPersonRole', b.contactPersonRole, {
    max: 60,
    label: 'Contact role',
    optional: true,
  });
  const address = text(fields, 'address', b.address, { min: 5, max: 200, label: 'Address' });
  if (!NIGERIAN_STATES.includes(b.state)) fields.state = 'Choose a state.';
  const town = text(fields, 'town', b.town, { min: 2, max: 60, label: 'Town' });
  const cacNumber = text(fields, 'cacNumber', b.cacNumber, {
    max: 20,
    label: 'CAC number',
    optional: true,
  });
  const weeklyNeedsNote = text(fields, 'weeklyNeedsNote', b.weeklyNeedsNote, {
    max: 500,
    label: 'Weekly needs',
    optional: true,
  });
  return {
    value: {
      businessName,
      businessType: b.businessType,
      contactPersonName,
      contactPersonRole,
      address,
      state: b.state,
      town,
      cacNumber,
      weeklyNeedsNote,
    },
    nin,
    fields,
  };
}

export function validateProductInput(body) {
  const b = isObj(body) ? body : {};
  const fields = {};
  const name = text(fields, 'name', b.name, { min: 3, max: 80, label: 'Name' });
  if (!PRODUCT_CATEGORIES.includes(b.category)) fields.category = 'Choose a category.';
  const description = text(fields, 'description', b.description, {
    min: 10,
    max: 1000,
    label: 'Description',
  });
  if (!isInt(b.price) || b.price < 1) fields.price = 'Price must be a whole number of at least ₦1.';
  const allowedUnits = UNITS_BY_CATEGORY[b.category] ?? [];
  if (!allowedUnits.includes(b.unit)) fields.unit = 'Choose a unit allowed for this category.';
  if (!isInt(b.quantityAvailable) || b.quantityAvailable < 1)
    fields.quantityAvailable = 'Quantity must be a whole number of at least 1.';
  let minimumOrder = null;
  if (!isEmpty(b.minimumOrder)) {
    if (!isInt(b.minimumOrder) || b.minimumOrder < 1)
      fields.minimumOrder = 'Minimum order must be a whole number of at least 1.';
    else if (isInt(b.quantityAvailable) && b.minimumOrder > b.quantityAvailable)
      fields.minimumOrder = 'Minimum order cannot be more than the quantity available.';
    else minimumOrder = b.minimumOrder;
  }
  const loc = isObj(b.location) ? b.location : {};
  if (!NIGERIAN_STATES.includes(loc.state)) fields['location.state'] = 'Choose a state.';
  const town = str(loc.town);
  if (town.length < 2 || town.length > 60) fields['location.town'] = 'Enter a town (2–60 characters).';
  let availableFrom = null;
  if (!isEmpty(b.availableFrom)) {
    if (!isValidDate(b.availableFrom)) fields.availableFrom = 'Enter a valid date.';
    else availableFrom = b.availableFrom;
  }

  const a = isObj(b.attributes) ? b.attributes : {};
  const attributes = {};
  if (!isEmpty(a.breed)) {
    const breed = str(a.breed);
    if (breed.length > 60) fields['attributes.breed'] = 'Breed must be at most 60 characters.';
    else attributes.breed = breed;
  }
  if (!isEmpty(a.ageMonths)) {
    if (!isInt(a.ageMonths) || a.ageMonths < 0 || a.ageMonths > 600)
      fields['attributes.ageMonths'] = 'Age must be a whole number of months.';
    else attributes.ageMonths = a.ageMonths;
  }
  if (!isEmpty(a.averageWeightKg)) {
    if (typeof a.averageWeightKg !== 'number' || !(a.averageWeightKg > 0) || a.averageWeightKg > 5000)
      fields['attributes.averageWeightKg'] = 'Enter a weight in kg greater than 0.';
    else attributes.averageWeightKg = a.averageWeightKg;
  }
  if (!isEmpty(a.form)) {
    if (!SEAFOOD_FORMS.includes(a.form)) fields['attributes.form'] = 'Choose a valid form.';
    else attributes.form = a.form;
  }

  return {
    value: {
      name,
      category: b.category,
      description,
      price: b.price,
      unit: b.unit,
      quantityAvailable: b.quantityAvailable,
      minimumOrder,
      location: { state: loc.state, town },
      availableFrom,
      attributes,
    },
    fields,
  };
}

export function validateInquiryInput(body, product) {
  const b = isObj(body) ? body : {};
  const fields = {};
  const min = product.minimumOrder ?? 1;
  if (!isInt(b.quantity) || b.quantity < min)
    fields.quantity = `Quantity must be a whole number of at least ${min}.`;
  const deliveryLocation = text(fields, 'deliveryLocation', b.deliveryLocation, {
    min: 3,
    max: 200,
    label: 'Delivery location',
  });
  if (!isValidDate(b.neededBy)) fields.neededBy = 'Enter the date you need it by.';
  else if (b.neededBy < new Date().toISOString().slice(0, 10))
    fields.neededBy = 'The date cannot be in the past.';
  const note = text(fields, 'note', b.note, { max: 500, label: 'Note', optional: true });
  return { value: { quantity: b.quantity, deliveryLocation, neededBy: b.neededBy, note }, fields };
}

/** Sniff the real file type from its first bytes; never trust the client's MIME type. */
export function sniffMime(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP')
    return 'image/webp';
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  return null;
}

export const EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};
