import { expect, test } from '@playwright/test';
import { createAdminClient, loadEnvLocal } from '../tests/db/testHarness';
import { provisionAndSignInGroupUser } from './groupChatHelpers';
import { createSolidPngBuffer } from './pngFixture';
import {
  assertNoHorizontalOverflow,
  cleanupE2EUsers,
  readVercelCsp,
  setupChatPasswordInDialog,
} from './testHelpers';

test('supports command palette, on-device search, pin/mute/archive, star, report, shared media, sound, title unread, and PWA', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  const cspValue = readVercelCsp();
  const nonce = `${String(Date.now())}_${Math.random().toString(36).slice(2, 6)}`;
  const authPass = `RelayPass!${nonce}_8`;
  const handleA = `ava_${nonce}`.slice(0, 24);
  const handleB = `leo_${nonce}`.slice(0, 24);
  const createdIds: string[] = [];
  const pngBytes = createSolidPngBuffer(64, 64);

  try {
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    const userA = await provisionAndSignInGroupUser({
      admin,
      page: pageA,
      cspValue,
      email: `pwr_a_${nonce}@relay-test.local`,
      password: authPass,
      username: handleA,
      displayName: 'Ava Chen',
      createdIds,
    });
    const userB = await provisionAndSignInGroupUser({
      admin,
      page: pageB,
      cspValue,
      email: `pwr_b_${nonce}@relay-test.local`,
      password: authPass,
      username: handleB,
      displayName: 'Leo Vance',
      createdIds,
    });

    const manifestRes = await pageA.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifestJson = (await manifestRes.json()) as { short_name?: string; icons?: unknown[] };
    expect(manifestJson.short_name).toBe('Relay');
    expect((manifestJson.icons ?? []).length).toBeGreaterThanOrEqual(2);
    const swRes = await pageA.request.get('/sw.js');
    expect(swRes.status()).toBe(200);

    await pageB.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageB, `PassB!${nonce}`);
    await pageB.getByRole('button', { name: 'Close dialog' }).click();

    await pageA.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageA, `PassA!${nonce}`);
    await pageA.getByLabel('Search username').fill(handleB);
    await pageA.getByRole('button', { name: /Leo Vance/ }).click();

    await pageA.locator('input[type="file"]').setInputFiles({
      name: 'sunset.png',
      mimeType: 'image/png',
      buffer: pngBytes,
    });
    await expect(pageA.getByText('sunset.png')).toBeVisible();
    await pageA.getByRole('button', { name: 'Send message' }).click();

    const secretPhrase = 'tangerine horizon 742';
    await pageA.getByRole('textbox', { name: 'Message' }).fill(secretPhrase);
    await pageA.getByRole('button', { name: 'Send message' }).click();

    await expect(pageB.getByRole('button', { name: /Ava Chen/ })).toBeVisible({ timeout: 10_000 });
    await expect(pageB).toHaveTitle('(1) Relay');
    await assertNoHorizontalOverflow(pageB);

    await pageB.getByRole('button', { name: /Ava Chen/ }).click();
    await expect(pageB.getByText(secretPhrase)).toBeVisible({ timeout: 10_000 });
    await expect(pageB).toHaveTitle('Relay');

    const msgA = pageA.getByRole('paragraph').filter({ hasText: secretPhrase });
    await msgA.click({ button: 'right' });
    await pageA.getByRole('menuitem', { name: 'Star' }).click();
    await expect(pageA.getByLabel('Starred')).toBeVisible({ timeout: 10_000 });

    await pageA.getByRole('button', { name: 'Starred messages' }).click();
    const starredDlg = pageA.getByRole('dialog', { name: 'Starred messages' });
    await expect(starredDlg.getByText(secretPhrase)).toBeVisible();
    await pageA.getByRole('button', { name: 'Close dialog' }).click();

    await pageA.getByRole('button', { name: 'Chat details' }).click();
    await expect(pageA.getByText('Shared media (1)')).toBeVisible({ timeout: 10_000 });
    await pageA.getByRole('button', { name: 'Report contact' }).click();
    const reportDlg = pageA.getByRole('dialog', { name: 'Report Leo Vance' });
    await expect(reportDlg).toBeVisible();
    await reportDlg.getByRole('button', { name: 'Submit report' }).click();
    await expect(reportDlg).toBeHidden();

    const rowActionsBtn = pageA.getByRole('button', { name: 'Chat options' });
    await rowActionsBtn.click({ force: true });
    await pageA.getByRole('menuitem', { name: 'Pin chat' }).click();
    await expect(pageA.getByLabel('Pinned')).toBeVisible();

    await rowActionsBtn.click({ force: true });
    await pageA.getByRole('menuitem', { name: 'Mute notifications' }).click();
    await expect(pageA.getByLabel('Muted')).toBeVisible();

    await rowActionsBtn.click({ force: true });
    await pageA.getByRole('menuitem', { name: 'Archive chat' }).click();
    await expect(pageA.getByRole('button', { name: /Archived chats/ })).toBeVisible();
    await pageA.getByRole('button', { name: /Archived chats/ }).click();
    await expect(pageA.getByText('Leo Vance').first()).toBeVisible();
    await pageA.getByRole('button', { name: 'Back to active chats' }).click();

    await pageA.keyboard.press('Control+k');
    const paletteDlg = pageA.getByRole('dialog', { name: 'Quick search & commands' });
    await expect(paletteDlg).toBeVisible();
    await paletteDlg.getByLabel('Search or jump to').fill('tangerine');
    await expect(paletteDlg.getByText('Messages (this device)')).toBeVisible({ timeout: 10_000 });
    await expect(paletteDlg.getByText(secretPhrase)).toBeVisible();

    await paletteDlg.getByLabel('Search or jump to').fill('sound');
    await paletteDlg.getByRole('button', { name: /sound/i }).click();
    await assertNoHorizontalOverflow(pageA);

    expect(userA.collectors.consoleErrors).toEqual([]);
    expect(userA.collectors.pageErrors).toEqual([]);
    expect(userB.collectors.consoleErrors).toEqual([]);
    expect(userB.collectors.pageErrors).toEqual([]);

    await ctxA.close();
    await ctxB.close();
  } finally {
    await cleanupE2EUsers(admin, createdIds);
  }
});
