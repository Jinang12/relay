import { expect, test } from '@playwright/test';
import { createAdminClient, loadEnvLocal } from '../tests/db/testHarness';
import { createSolidPngBuffer } from './pngFixture';
import {
  assertNoHorizontalOverflow,
  attachCspAndCollectors,
  cleanupE2EUsers,
  readVercelCsp,
  setupChatPasswordInDialog,
} from './testHelpers';

test('supports encrypted image attachments, lightbox, context menu edit, copy, forward, and delete for everyone', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  const cspValue = readVercelCsp();
  const nonce = `${String(Date.now())}_${Math.random().toString(36).slice(2, 6)}`;
  const emailA = `media_a_${nonce}@relay-test.local`;
  const emailB = `media_b_${nonce}@relay-test.local`;
  const authPass = `RelayPass!${nonce}_9`;
  const chatPassA = `ChatPassA!${nonce}`;
  const chatPassB = `ChatPassB!${nonce}`;
  const handleA = `maya_${nonce}`.slice(0, 24);
  const handleB = `liam_${nonce}`.slice(0, 24);
  const createdIds: string[] = [];
  const pngBytes = createSolidPngBuffer(64, 64);

  try {
    const uA = await admin.auth.admin.createUser({
      email: emailA,
      password: authPass,
      email_confirm: true,
    });
    if (uA.error) throw new Error(uA.error.message);
    createdIds.push(uA.data.user.id);

    const uB = await admin.auth.admin.createUser({
      email: emailB,
      password: authPass,
      email_confirm: true,
    });
    if (uB.error) throw new Error(uB.error.message);
    createdIds.push(uB.data.user.id);

    await admin.from('profiles').insert([
      { id: uA.data.user.id, username: handleA, display_name: 'Maya Patel' },
      { id: uB.data.user.id, username: handleB, display_name: 'Liam Brooks' },
    ]);

    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageA = await ctxA.newPage();
    const errsA = await attachCspAndCollectors(pageA, cspValue);

    await pageA.goto('/auth');
    await pageA.getByLabel('Email').fill(emailA);
    await pageA.getByLabel('Password').fill(authPass);
    await pageA.getByRole('button', { name: 'Sign in' }).click();
    await expect(pageA).toHaveURL(/\/$/);

    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await ctxB.newPage();
    const errsB = await attachCspAndCollectors(pageB, cspValue);

    await pageB.goto('/auth');
    await pageB.getByLabel('Email').fill(emailB);
    await pageB.getByLabel('Password').fill(authPass);
    await pageB.getByRole('button', { name: 'Sign in' }).click();
    await expect(pageB).toHaveURL(/\/$/);

    await pageB.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageB, chatPassB);
    await pageB.getByRole('button', { name: 'Close dialog' }).click();

    await pageA.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageA, chatPassA);
    await pageA.getByLabel('Search username').fill(handleB);
    await pageA.getByRole('button', { name: /Liam Brooks/ }).click();

    await pageA.locator('input[type="file"]').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: pngBytes,
    });
    await expect(pageA.getByText('photo.png')).toBeVisible();
    await pageA.getByRole('button', { name: 'Send message' }).click();

    await expect(pageB.getByText('Maya Patel')).toBeVisible({ timeout: 10_000 });
    await pageB.getByRole('button', { name: /Maya Patel/ }).click();
    await expect(pageB.locator('img[alt="photo.png"]')).toBeVisible({ timeout: 15_000 });
    await pageB.locator('img[alt="photo.png"]').click();
    await expect(pageB.getByRole('dialog', { name: 'photo.png' })).toBeVisible();
    await pageB.getByRole('button', { name: 'Close dialog' }).click();
    await assertNoHorizontalOverflow(pageB);

    await pageA.getByRole('textbox', { name: 'Message' }).fill('Draft before edit');
    await pageA.getByRole('button', { name: 'Send message' }).click();
    await expect(pageB.getByRole('paragraph').filter({ hasText: 'Draft before edit' })).toBeVisible(
      { timeout: 10_000 },
    );
    const bubbleA = pageA.getByRole('paragraph').filter({ hasText: 'Draft before edit' });
    await expect(bubbleA).toBeVisible();
    await bubbleA.click({ button: 'right' });
    await pageA.getByRole('menuitem', { name: 'Edit' }).click();
    await pageA.getByRole('textbox', { name: 'Message' }).fill('Edited message text');
    await pageA.getByRole('button', { name: 'Save edit' }).click();

    await expect(
      pageB.getByRole('paragraph').filter({ hasText: 'Edited message text' }),
    ).toBeVisible({
      timeout: 10_000,
    });
    await expect(pageA.getByText(/Edited ·/)).toBeVisible();

    await pageA
      .getByRole('paragraph')
      .filter({ hasText: 'Edited message text' })
      .click({ button: 'right' });
    await pageA.getByRole('menuitem', { name: 'Forward' }).click();
    await pageA
      .getByRole('dialog', { name: 'Forward message' })
      .getByRole('button', { name: /Liam Brooks/ })
      .click();
    await expect(
      pageB.getByRole('paragraph').filter({ hasText: 'Edited message text' }),
    ).toHaveCount(2, {
      timeout: 10_000,
    });

    await pageA.locator('img[alt="photo.png"]').click({ button: 'right' });
    await pageA.getByRole('menuitem', { name: 'Delete for everyone' }).click();
    await expect(pageB.getByRole('paragraph').filter({ hasText: 'Message deleted' })).toBeVisible({
      timeout: 10_000,
    });

    const deletedRows = await admin
      .from('messages')
      .select('id, ciphertext, deleted_at')
      .eq('sender_id', uA.data.user.id)
      .not('deleted_at', 'is', null);
    expect(deletedRows.data?.length).toBeGreaterThanOrEqual(1);
    const deletedMsg = deletedRows.data?.[0];
    expect(deletedMsg?.ciphertext).toBe('[deleted]');
    if (deletedMsg) {
      const attCheck = await admin.from('attachments').select('id').eq('message_id', deletedMsg.id);
      expect(attCheck.data).toEqual([]);
    }

    await assertNoHorizontalOverflow(pageA);
    expect(errsA.consoleErrors).toEqual([]);
    expect(errsA.pageErrors).toEqual([]);
    expect(errsB.consoleErrors).toEqual([]);
    expect(errsB.pageErrors).toEqual([]);

    await ctxA.close();
    await ctxB.close();
  } finally {
    await cleanupE2EUsers(admin, createdIds);
  }
});
