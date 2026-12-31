import { expect, test, type APIRequestContext } from '@playwright/test';
import { API_URL, PDF, makePng } from './fixtures';

// Unique per run, so the test also works against a database that is not empty.
const run = Date.now();
const suffix = String(run).slice(-7);

async function devUserId(request: APIRequestContext, email: string): Promise<string> {
  const res = await request.get(`${API_URL}/dev/users`);
  expect(res.ok()).toBeTruthy();
  const { items } = (await res.json()) as { items: { id: string; email: string }[] };
  const user = items.find((u) => u.email === email);
  expect(user, `user ${email} exists in the mock API`).toBeTruthy();
  return user!.id;
}

test('farmer registers, gets verified and publishes a listing that appears in the catalog', async ({
  page,
  request,
}) => {
  const email = `e2e.farmer.${run}@example.com`;
  const productName = `E2E Tomatoes ${suffix}`;

  // 1. A fresh catalog has no products (no seeded or placeholder listings).
  await page.goto('/products');
  await expect(page.getByText('No produce listed yet')).toBeVisible();

  // 2. Register as a farmer.
  await page.goto('/register/farmer');
  // The radio is visually hidden inside a card; people click the card.
  await page.locator('label', { hasText: 'A farm business' }).click();
  await expect(page.getByRole('radio', { name: /A farm business/ })).toBeChecked();
  await page.getByLabel('Full name').fill('Amina Yusuf');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Phone number').fill(`0803${suffix}`);
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('longenough');
  await page.getByRole('checkbox', { name: /I agree to the FarmToHome terms/ }).check();
  await page.getByRole('button', { name: 'Create account and continue' }).click();
  // A new farmer goes straight to the verification wizard (not the dashboard).
  await expect(page).toHaveURL(/\/verification/, { timeout: 60_000 });

  // 3. Verification, step 1: farm profile.
  await page.getByLabel('Farm name').fill('Yusuf Family Farm');
  await page.getByLabel('State').selectOption({ label: 'Kwara' });
  await page.getByLabel('Town').fill('Ilorin');
  await page.getByLabel('Farm address').fill('Km 5, Ilorin-Jebba Road');
  await page.getByLabel(/^NIN/).fill(`123${suffix}`.padEnd(11, '0'));
  await page.getByRole('checkbox', { name: 'Vegetables' }).check({ force: true });
  await page.getByRole('button', { name: 'Save and continue' }).click();

  // Step 2: documents (stay private; only the review team sees them).
  await page.getByLabel('Upload Government-issued ID').setInputFiles({
    name: 'national-id.pdf',
    mimeType: 'application/pdf',
    buffer: PDF,
  });
  await expect(page.getByLabel('Replace Government-issued ID')).toBeAttached();
  await page.getByLabel('Upload Photo of your farm or produce').setInputFiles({
    name: 'farm.png',
    mimeType: 'image/png',
    buffer: makePng(),
  });
  await expect(page.getByLabel('Replace Photo of your farm or produce')).toBeAttached();
  await page.getByRole('button', { name: 'Continue to review' }).click();

  // Step 3: review and submit.
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByText('Submitted. Your account is now under review.')).toBeVisible({ timeout: 60_000 });

  // 4. The review team approves (dev route of the mock API).
  const id = await devUserId(request, email);
  const approve = await request.post(`${API_URL}/dev/users/${id}/verification`, { data: { status: 'verified' } });
  expect(approve.ok()).toBeTruthy();

  // 5. Create and publish a listing with a real photo.
  await page.goto('/farmer/listings/new');
  await page.getByLabel('Product name').fill(productName);
  await page.getByLabel('Category').selectOption({ label: 'Vegetables' });
  await page.getByLabel('Unit').selectOption({ label: 'per basket' });
  await page.getByLabel('Description').fill('Firm, red tomatoes harvested this week in Ilorin.');
  await page.getByLabel(/^Price/).fill('25000');
  await page.getByLabel('Quantity available').fill('40');
  await page.getByLabel('State').selectOption({ label: 'Kwara' });
  await page.getByLabel('Town').fill('Ilorin');
  await page.locator('input[type="file"][multiple]').setInputFiles({
    name: 'tomatoes.png',
    mimeType: 'image/png',
    buffer: makePng(640, 480),
  });
  await expect(page.getByRole('button', { name: 'Remove photo 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Publish listing' }).click();
  await expect(page).toHaveURL(/\/farmer\/listings$/, { timeout: 60_000 });

  // 6. The listing is public. Catalog data is cached for up to 30 s, so reload until it shows.
  await expect(async () => {
    await page.goto('/products');
    await expect(page.getByRole('link', { name: productName })).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 90_000, intervals: [2_000, 5_000] });

  await page.getByRole('link', { name: productName }).click();
  await expect(page.getByRole('heading', { level: 1, name: productName })).toBeVisible();
  await expect(page.getByText('₦25,000').first()).toBeVisible();
  await expect(page.getByText(/verified/i).first()).toBeVisible();
});

test('a user resets a forgotten password from the emailed link', async ({ page, request }) => {
  const email = `e2e.buyer.${run}@example.com`;

  // An account to recover (created straight in the mock API).
  const reg = await request.post(`${API_URL}/v1/auth/register`, {
    data: {
      role: 'buyer',
      accountType: 'individual',
      fullName: 'Tunde Bello',
      email,
      phone: `+234813${suffix}`,
      password: 'old-password-1',
      acceptedTerms: true,
    },
  });
  expect(reg.status()).toBe(201);

  // A missing token explains itself instead of showing a form.
  await page.goto('/reset-password');
  await expect(page.getByText('This reset link is incomplete')).toBeVisible();

  // Ask for a reset link.
  await page.goto('/forgot-password');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send reset instructions' }).click();
  await expect(page.getByText('Check your email')).toBeVisible();

  // The mock sends no email; the dev route returns the link it would have sent.
  const linkRes = await request.get(`${API_URL}/dev/users/${await devUserId(request, email)}/password-reset`);
  expect(linkRes.ok()).toBeTruthy();
  const { url } = (await linkRes.json()) as { url: string };
  const target = new URL(url);

  // Mismatched confirmation is caught before anything is sent.
  await page.goto(target.pathname + target.search);
  await page.getByRole('textbox', { name: 'New password', exact: true }).fill('new-password-1');
  await page.getByRole('textbox', { name: 'Confirm new password', exact: true }).fill('something-else');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page.getByText('The passwords do not match.')).toBeVisible();

  await page.getByRole('textbox', { name: 'Confirm new password', exact: true }).fill('new-password-1');
  // Wait for the error to clear first: the button moves up when it goes.
  await expect(page.getByText('The passwords do not match.')).toBeHidden();
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/auth/reset-password') && r.status() === 204),
    page.getByRole('button', { name: 'Set new password' }).click(),
  ]);
  await expect(page.getByText('Your password has been changed')).toBeVisible();

  // The link works only once.
  await page.goto(target.pathname + target.search);
  await page.getByRole('textbox', { name: 'New password', exact: true }).fill('another-pass-2');
  await page.getByRole('textbox', { name: 'Confirm new password', exact: true }).fill('another-pass-2');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page.getByText('This reset link has expired')).toBeVisible();

  // Sign in with the new password.
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('new-password-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/buyer\/dashboard/, { timeout: 60_000 });
});
