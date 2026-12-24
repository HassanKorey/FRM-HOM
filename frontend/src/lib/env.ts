/**
 * Public (browser-visible) settings. Never put secrets in NEXT_PUBLIC_* variables.
 * NEXT_PUBLIC_* values are inlined at build time, so they must be read with
 * literal `process.env.NEXT_PUBLIC_...` expressions.
 */
export const publicEnv = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  devToolsEnabled: process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === 'true',
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null,
  contactPhone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || null,
};
