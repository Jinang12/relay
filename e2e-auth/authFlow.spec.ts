import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createAdminClient, loadEnvLocal } from '../tests/db/testHarness';
import { createSolidPngBuffer } from './pngFixture';
import {
  assertNoHorizontalOverflow,
  attachCspAndCollectors,
  cleanupE2EUsers,
  readVercelCsp,
} from './testHelpers';

test('lands directly in chats after auth/onboarding and validates settings at 390px, 768px, and 1440px', async ({
  browser,
}) => {
  test.setTimeout(60_000);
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
    await expect(page1.getByText('Messages are private')).toBeVisible();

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
    await expect(page1.getByRole('heading', { name: 'Welcome to Relay' })).toBeVisible();
    await expect(page1.getByRole('heading', { name: 'No chats yet' })).toBeVisible();
    await page1.screenshot({
      path: path.resolve(process.cwd(), 'docs/screenshots/empty-state-light.png'),
    });

    await page1.reload();
    await expect(page1).toHaveURL(/\/$/);

    await page1.goto('/settings/profile');
    await expect(page1.locator('section img[alt="Elena Vance"]')).toBeVisible();
    await page1.getByLabel('Bio').fill('Product designer');
    await page1.getByRole('button', { name: 'Save profile' }).click();
    await expect(page1.getByText('Profile updated', { exact: true })).toBeVisible();

    await page1.goto('/settings/privacy');
    await expect(page1.getByText('Messages are private')).toBeVisible();

    await page1.goto('/settings/account');
    await expect(page1.getByText(email1)).toBeVisible();
    await page1.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page1);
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
    await assertNoHorizontalOverflow(page2);
    await page2.getByLabel('Email').fill(email2);
    await page2.getByLabel('Password').fill(password);
    await page2.getByRole('button', { name: 'Sign in' }).click();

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
    await assertNoHorizontalOverflow(page2);

    expect(errs2.consoleErrors).toEqual([]);
    expect(errs2.pageErrors).toEqual([]);
    await ctx2.close();
  } finally {
    await cleanupE2EUsers(admin, createdIds);
  }
});
