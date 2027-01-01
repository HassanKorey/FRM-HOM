# Farm2Home design system

Calm, clean, trustworthy. Off-white space, green with purpose, large tap targets.
Mobile-first from 360 px. Everything lives in `frontend/src`.

## Tokens (`src/styles/globals.css`)

Tokens are CSS variables wired into Tailwind v4 with `@theme inline`, so classes
such as `bg-leaf-600`, `text-muted`, `border-line`, `rounded-brand` and
`shadow-brand` use them.

| Token | Value | Use | Contrast |
|-------|-------|-----|----------|
| `leaf-50` | `#F1F8EC` | soft backgrounds, empty states | — |
| `leaf-100` | `#E3F1D9` | icon circles, chips | — |
| `leaf-200` | `#C8E3B4` | focus rings, borders | — |
| `leaf-500` | `#4CAF50` | decoration only, never text | — |
| `leaf-600` | `#2E7D32` | primary buttons, links, Verified badge | white text 5.1:1 |
| `leaf-700` | `#256B2A` | hover, link text | 6.4:1 on `bg` |
| `leaf-900` | `#17401C` | headings, footer | — |
| `bg` | `#FAF8F2` | page background | — |
| `surface` / `surface-alt` | `#FFFFFF` / `#F3F1E8` | cards / inset areas | — |
| `line` | `#E5E2D6` | borders | — |
| `ink` / `muted` | `#1F2A22` / `#5A665D` | body / secondary text | 13.9:1 / 5.6:1 |
| `warning` (+ `warning-bg`) | `#8A5300` on `#FDF3DC` | "Under review" | ≈ 5.7:1 |
| `danger` (+ `danger-bg`) | `#B3261E` | errors, "Action needed" | 6.5:1 on white |

**No orange.** The plan's `#B26A00` warning failed AA for small text and was darkened (see `DECISIONS.md`).

Radius `--radius: 14px`, shadow `--shadow: 0 10px 30px rgba(23,64,28,.08)`.

Utilities: `container-page` (max 72 rem, side padding), `card`, `link`, `leaf-pattern` (CSS gradient decoration), `skeleton`.

## Typography

Manrope (700, 800) for headings and DM Sans (400–700) for body, via `next/font` with `display: swap` and system fallbacks. Fluid sizes: `text-display`, `text-h1`, `text-h2`, `text-h3` (all `clamp()`).

## Brand

`components/layout/brand.tsx` renders the wordmark "Farm2Home" with a small inline SVG leaf (`LeafGlyph`). The "2" is an inline SVG whose base line ends in an arrow pointing at "Home"; it sits on the text baseline and is cap height. Screen readers always hear "Farm to Home", never "Farm two Home": the link has `aria-label="Farm to Home, home"`, and the non-link variant has visually hidden "Farm to Home" text. It is the only place to change when a logo arrives.

The leaf is the app icon. `public/favicon.svg` and `public/apple-touch-icon.png` (180×180) use the same leaf path as `LeafGlyph`. `public/brand/` has two 512×512 profile pictures for WhatsApp and social media, with the leaf centred and 20% padding so they survive a circular crop: `profile-leaf-on-offwhite.png` (green on `#FAF8F2`) and `profile-leaf-on-green.png` (off-white on `#2E7D32`). `theme-color` is `#2E7D32`.

## Imagery

- Product photos come **only** from farmer uploads (`/files/...`), shown with `next/image`, 4:3, `object-fit: cover`, alt text from the product name.
- No AI-generated images or video of people or animals. No stock photos of people.
- Decoration: `LeafDecoration` (SVG) and `leaf-pattern` (CSS gradients).
- Category tiles: plant icons for vegetables, fruits, grains and tubers; **text only** for poultry, livestock and seafood.

## Components

| Component | File | Notes |
|-----------|------|-------|
| `Button`, `ButtonLink`, `buttonClasses` | `ui/button.tsx` | `primary`, `secondary`, `ghost`, `danger`; `sm`/`md`/`lg`; `loading` with spinner; md/lg ≥ 44 px |
| `Input`, `Textarea`, `Select`, `PasswordInput` (show/hide), `PhoneInput`, `FormField`, `describedBy`, `CharCount` | `ui/field.tsx` | `FormField` wires label, hint and error; `describedBy()` sets `aria-invalid`/`aria-describedby` |
| `controlClasses` | `ui/field-styles.ts` | Shared control styles (usable from server components) |
| `MultiSelectChips` | `ui/chips.tsx` | Native checkboxes in a `fieldset` |
| `Alert` | `ui/alert.tsx` | `info`, `success`, `warning`, `danger`; optional action |
| `Badge`, `StatusBadge`, `VerifiedBadge`, `ProductStatusBadge`, `InquiryStatusBadge` | `ui/badge.tsx` | Grey "Not verified", amber "Under review", green "Verified", red "Action needed" |
| `Modal`, `ConfirmDialog` | `ui/modal.tsx`, `ui/confirm.tsx` | Native `<dialog>`: focus trap, Escape, focus return |
| `ToastProvider`, `useToast` | `ui/toast.tsx` | `aria-live` region |
| `EmptyState`, `Skeleton`, `Stepper`, `Pagination` (links), `PagerButtons`, `Tabs`, `PageHeader`, `LeafGlyph` | `ui/misc.tsx` | |
| `Spinner`, `PageLoader` | `ui/spinner.tsx` | |
| `Header` (+ `HeaderAccount` island with mobile menu), `Footer`, `Brand`, `DashboardShell`, `RequireAuth`, `LeafDecoration` | `layout/` | Footer contact only when env vars are set |
| `RoleCard`, auth forms | `auth/` | |
| `StatusBanner`, `ProfileForm`s, `DocumentUpload`, `VerificationFlow` (wizard), `ProfilePage` | `verification/` | |
| `ProductCard`, `ProductGrid`, `Filters`, `ProductGallery`, `ProductCta`, `CategoryTiles`, `ImageUploader`, `ProductEditor` | `product/` | |
| `InquiryModal`, `InquiryCard`, `InquiryList` | `inquiry/` | |

## Accessibility rules

- Every input has a `<label>`; errors use `role="alert"` and `aria-describedby`.
- Visible focus: 3 px `leaf-600` outline (`:focus-visible`), focus rings on controls.
- Tap targets ≥ 44 px; inputs use 16 px text (no iOS zoom).
- `prefers-reduced-motion` disables animations and smooth scrolling.
- "Skip to content" link in the header.

## Copy rules

Lead with "Verified farmers. Verified buyers." Do not claim delivery speed, payments, tracking or ratings. Prices as `₦25,000` (`formatNaira`).
