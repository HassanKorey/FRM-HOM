import { describe, expect, it } from 'vitest';
import { loginSchema, passwordsMatch, registerSchema, resetPasswordSchema } from './auth';
import { buyerProfileSchema, farmerProfileSchema, toFarmerProfile } from './profile';
import { emptyProductForm, productFormSchema, toProductInput, type ProductFormValues } from './product';
import { inquiryFormSchema, toInquiryInput } from './inquiry';

const errorsOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

describe('registerSchema', () => {
  const valid = {
    fullName: 'Amina Yusuf',
    email: 'amina@example.com',
    phone: '0803 123 4567',
    password: 'longenough',
    acceptedTerms: true,
  };
  it('accepts valid input', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });
  it('enforces contract rules', () => {
    const r = registerSchema.safeParse({ ...valid, password: 'short', phone: '12345', acceptedTerms: false, email: 'x' });
    const e = errorsOf(r);
    expect(e.password).toMatch(/at least 8/);
    expect(e.phone).toBeDefined();
    expect(e.acceptedTerms).toBeDefined();
    expect(e.email).toBeDefined();
  });
});

describe('loginSchema', () => {
  it('requires email and password', () => {
    const e = errorsOf(loginSchema.safeParse({ email: '', password: '' }));
    expect(Object.keys(e).sort()).toEqual(['email', 'password']);
  });
});

describe('resetPasswordSchema', () => {
  it('accepts a valid new password and a confirmation', () => {
    expect(resetPasswordSchema.safeParse({ newPassword: 'longenough', confirmPassword: 'longenough' }).success).toBe(true);
  });
  it('enforces 8–128 characters and requires the confirmation', () => {
    expect(errorsOf(resetPasswordSchema.safeParse({ newPassword: 'short', confirmPassword: 'short' }))).toHaveProperty('newPassword');
    expect(errorsOf(resetPasswordSchema.safeParse({ newPassword: 'x'.repeat(129), confirmPassword: 'x' }))).toHaveProperty('newPassword');
    expect(errorsOf(resetPasswordSchema.safeParse({ newPassword: 'longenough', confirmPassword: '' }))).toHaveProperty('confirmPassword');
  });
  it('passwordsMatch compares the two fields exactly', () => {
    expect(passwordsMatch({ newPassword: 'longenough', confirmPassword: 'longenough' })).toBe(true);
    expect(passwordsMatch({ newPassword: 'longenough', confirmPassword: 'longenough ' })).toBe(false);
  });
});

describe('farmerProfileSchema', () => {
  const valid = {
    farmName: 'Yusuf Farms',
    state: 'Kwara',
    town: 'Ilorin',
    address: 'Km 5, Ilorin-Jebba Road',
    produceCategories: ['vegetables', 'tubers'],
    experienceYears: '6',
    about: '',
  };
  it('accepts valid input and maps optional fields to null', () => {
    const r = farmerProfileSchema.safeParse(valid);
    expect(r.success).toBe(true);
    const p = toFarmerProfile(r.data!);
    expect(p.experienceYears).toBe(6);
    expect(p.about).toBeNull();
  });
  it('rejects unknown states, empty categories and long about text', () => {
    const e = errorsOf(
      farmerProfileSchema.safeParse({ ...valid, state: 'Atlantis', produceCategories: [], about: 'x'.repeat(501) }),
    );
    expect(e.state).toBeDefined();
    expect(e.produceCategories).toBeDefined();
    expect(e.about).toMatch(/500/);
  });
});

describe('buyerProfileSchema', () => {
  it('requires a valid business type', () => {
    const e = errorsOf(
      buyerProfileSchema.safeParse({
        businessName: 'Green Plate',
        businessType: 'spaceship',
        contactPersonName: 'Tunde',
        contactPersonRole: '',
        address: '12 Allen Avenue',
        state: 'Lagos',
        town: 'Ikeja',
        cacNumber: '',
        weeklyNeedsNote: '',
      }),
    );
    expect(Object.keys(e)).toEqual(['businessType']);
  });
});

describe('productFormSchema', () => {
  const valid: ProductFormValues = {
    ...emptyProductForm,
    name: 'Fresh Tomatoes',
    category: 'vegetables',
    description: 'Firm, red tomatoes harvested this week.',
    price: '25000',
    unit: 'basket',
    quantityAvailable: '40',
    minimumOrder: '2',
    location: { state: 'Kwara', town: 'Ilorin' },
  };

  it('accepts valid input and converts to ProductInput', () => {
    const r = productFormSchema.safeParse(valid);
    expect(r.success).toBe(true);
    const input = toProductInput(r.data!);
    expect(input).toMatchObject({ price: 25000, quantityAvailable: 40, minimumOrder: 2, availableFrom: null, attributes: {} });
  });

  it('rejects a unit that is not allowed for the category', () => {
    const e = errorsOf(productFormSchema.safeParse({ ...valid, unit: 'head' }));
    expect(e.unit).toMatch(/allowed/);
  });

  it('rejects minimum order above quantity', () => {
    const e = errorsOf(productFormSchema.safeParse({ ...valid, minimumOrder: '50' }));
    expect(e.minimumOrder).toBeDefined();
  });

  it('enforces name and description lengths and whole-number price', () => {
    const e = errorsOf(productFormSchema.safeParse({ ...valid, name: 'ab', description: 'short', price: '12.5' }));
    expect(e.name).toBeDefined();
    expect(e.description).toBeDefined();
    expect(e.price).toBeDefined();
  });

  it('keeps only attributes that apply to the category', () => {
    const livestock = toProductInput({
      ...valid,
      category: 'livestock',
      unit: 'head',
      attributes: { breed: 'White Fulani', ageMonths: '18', averageWeightKg: '250', form: 'frozen' },
    });
    expect(livestock.attributes).toEqual({ breed: 'White Fulani', ageMonths: 18, averageWeightKg: 250 });
    const veg = toProductInput({ ...valid, attributes: { breed: 'x', ageMonths: '1', averageWeightKg: '1', form: 'fresh' } });
    expect(veg.attributes).toEqual({});
  });
});

describe('inquiryFormSchema', () => {
  const schema = inquiryFormSchema(5, '2027-01-10');
  it('enforces the minimum order and a future date', () => {
    const e = errorsOf(schema.safeParse({ quantity: '2', deliveryLocation: 'Ikeja, Lagos', neededBy: '2027-01-09', note: '' }));
    expect(e.quantity).toMatch(/at least 5/);
    expect(e.neededBy).toMatch(/past/);
  });
  it('accepts valid input', () => {
    const r = schema.safeParse({ quantity: '10', deliveryLocation: 'Ikeja, Lagos', neededBy: '2027-01-10', note: '' });
    expect(r.success).toBe(true);
    expect(toInquiryInput(r.data!)).toEqual({ quantity: 10, deliveryLocation: 'Ikeja, Lagos', neededBy: '2027-01-10', note: null });
  });
});
