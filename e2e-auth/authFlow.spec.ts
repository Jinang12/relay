import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createAdminClient, loadEnvLocal } from '../tests/db/testHarness';
import { createSolidPngBuffer } from './pngFixture';

interface VercelConfig {
  headers?: Array<{
    headers?: Array<{ key: string; value: string }>;
  }>;
}

function readVercelCsp(): string {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
  const parsed = JSON.parse(raw) as VercelConfig;
  const cspHeader = parsed.headers?.[0]?.headers?.find(
    (h) => h.key.toLowerCase() === 'content-security-policy',
  );
  if (!cspHeader) {
    throw new Error('Missing CSP header in vercel.json');
  }
  return cspHeader.value.replace(/;\s*upgrade-insecure-requests/i, '');
}

async function attachCspAndCollectors(page: Page, cspValue: string) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const cspViolations: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  await page.addInitScript(() => {
    window.addEventListener('securitypolicyviolation', (ev) => {
      console.error(`CSP_VIOLATION:${ev.violatedDirective}:${ev.blockedURI}`);
    });
  });

  await page.route('http://localhost:4174/**', async (route) => {
    const req = route.request();
    if (req.resourceType() === 'document') {
      const response = await route.fetch();
      const headers = { ...response.headers(), 'content-security-policy': cspValue };
      await route.fulfill({ response, headers });
      return;
    }
    await route.continue();
  });

  return { consoleErrors, pageErrors, cspViolations };
}

test('runs full two-account auth, onboarding, avatar crop/display under CSP, and settings at 390px and 1440px', async ({
  browser,
}) => {
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  const cspValue = readVercelCsp();
  const nonce = `${String(Date.now())}_${Math.random().toString(36).slice(2, 6)}`;
  const email1 = `e2e_a_${nonce}@relay-test.local`;
  const email2 = `e2e_b_${nonce}@relay-test.local`;
  const password = `RelayPass!${nonce}_9`;
  const handle1 = `elena_${nonce}`.slice(0, 24);
  const handle2 = `marcus_${nonce}`.slice(0, 24);
  const createdIds: string[] = [];
  const avatarBuffers = createSolidPngBuffer(64, 64);

  try {
    const u1 = await admin.auth.admin.createUser({ email: email1, password, email_confirm: true });
    if (u1.error) throw new Error(u1.error.message);
    createdIds.push(u1.data.user.id);

    const u2 = await admin.auth.admin.createUser({ email: email2, password, email_confirm: true });
    if (u2.error) throw new Error(u2.error.message);
    createdIds.push(u2.data.user.id);

    const ctx1 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page1 = await ctx1.newPage();
    const errs1 = await attachCspAndCollectors(page1, cspValue);

    await page1.goto('/');
    await expect(page1).toHaveURL(/\/auth/);
    await expect(page1.getByRole('heading', { name: 'Sign in to Relay' })).toBeVisible();
    await expect(page1.getByText('AES-GCM · 256')).toBeVisible();

    await page1.getByLabel('Email').fill(email1);
    await page1.getByLabel('Password').fill(password);
    await page1.getByRole('button', { name: 'Sign in' }).click();

    await expect(page1).toHaveURL(/\/onboarding/);
    await page1.locator('input[type="file"]').setInputFiles({
      name: 'avatar.png',
      mimeType: 'image/png',
      buffer: avatarBuffers,
    });
    await expect(page1.getByRole('dialog', { name: 'Crop avatar' })).toBeVisible();
    await page1.getByRole('button', { name: 'Apply crop' }).click();
    await expect(page1.getByRole('dialog')).toBeHidden();

    await page1.getByLabel('Username').fill(handle1);
    await expect(page1.getByText('Available', { exact: true })).toBeVisible();
    await page1.getByLabel('Display name').fill('Elena Vance');
    await page1.getByRole('button', { name: 'Finish setup' }).click();

    await expect(page1).toHaveURL(/\/$/);
    await expect(page1.getByRole('heading', { name: 'Signed in as Elena Vance' })).toBeVisible();
    await expect(page1.locator('header img[alt="Elena Vance"]')).toBeVisible();

    await page1.reload();
    await expect(page1).toHaveURL(/\/$/);
    await expect(page1.locator('header img[alt="Elena Vance"]')).toBeVisible();

    await page1.goto('/settings/profile');
    await expect(page1.locator('section img[alt="Elena Vance"]')).toBeVisible();
    await page1.getByLabel('Bio').fill('Security engineer');
    await page1.getByRole('button', { name: 'Save profile' }).click();
    await expect(page1.getByText('Profile updated', { exact: true })).toBeVisible();

    await page1.goto('/settings/account');
    await expect(page1.getByText(email1)).toBeVisible();
    await page1.setViewportSize({ width: 768, height: 1024 });
    const tabletOverflow = await page1.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(tabletOverflow).toBe(false);
    await page1.getByRole('main').getByRole('button', { name: 'Dark' }).click();
    await expect(page1.locator('html')).toHaveClass(/dark/);
    await page1.getByRole('button', { name: 'Sign out' }).click();
    await expect(page1).toHaveURL(/\/auth/);

    expect(errs1.consoleErrors).toEqual([]);
    expect(errs1.pageErrors).toEqual([]);
    await ctx1.close();

    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page2 = await ctx2.newPage();
    const errs2 = await attachCspAndCollectors(page2, cspValue);

    await page2.goto('/auth');
    const mobileAuthOverflow = await page2.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(mobileAuthOverflow).toBe(false);

    await page2.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(page2.getByRole('heading', { name: 'Reset password' })).toBeVisible();
    await page2.getByRole('button', { name: 'Back to sign in' }).click();

    await page2.getByLabel('Email').fill(email2);
    await page2.getByLabel('Password').fill(password);
    await page2.getByRole('button', { name: 'Sign in' }).click();
    await expect(page2).toHaveURL(/\/onboarding/);

    await page2.getByLabel('Username').fill(handle1);
    await expect(page2.getByText('Taken', { exact: true })).toBeVisible();
    await page2.getByLabel('Username').fill(handle2);
    await expect(page2.getByText('Available', { exact: true })).toBeVisible();
    await page2.getByLabel('Display name').fill('Marcus Chen');
    await page2.locator('input[type="file"]').setInputFiles({
      name: 'avatar2.png',
      mimeType: 'image/png',
      buffer: avatarBuffers,
    });
    await page2.getByRole('button', { name: 'Apply crop' }).click();
    await page2.getByRole('button', { name: 'Finish setup' }).click();

    await expect(page2).toHaveURL(/\/$/);
    await expect(page2.locator('header img[alt="Marcus Chen"]')).toBeVisible();
    const mobileHomeOverflow = await page2.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(mobileHomeOverflow).toBe(false);

    await page2.goto('/settings/profile');
    await expect(page2.locator('section img[alt="Marcus Chen"]')).toBeVisible();

    expect(errs2.consoleErrors).toEqual([]);
    expect(errs2.pageErrors).toEqual([]);
    await ctx2.close();
  } finally {
    for (const id of createdIds) {
      const files = await admin.storage.from('avatars').list(id);
      const paths = (files.data ?? []).map((f) => `${id}/${f.name}`);
      if (paths.length > 0) {
        await admin.storage.from('avatars').remove(paths);
      }
      await admin.auth.admin.deleteUser(id);
    }
  }
});
