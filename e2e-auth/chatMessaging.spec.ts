import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createAdminClient, loadEnvLocal } from '../tests/db/testHarness';
import {
  assertNoHorizontalOverflow,
  attachCspAndCollectors,
  cleanupE2EUsers,
  readVercelCsp,
  setupChatPasswordInDialog,
} from './testHelpers';

test('supports real two-user encrypted direct messaging, themes, replies, reactions, receipts, offline retry, and new-device unlock', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  const cspValue = readVercelCsp();
  const nonce = `${String(Date.now())}_${Math.random().toString(36).slice(2, 6)}`;
  const emailA = `chat_a_${nonce}@relay-test.local`;
  const emailB = `chat_b_${nonce}@relay-test.local`;
  const authPassword = `RelayPass!${nonce}_9`;
  const chatPasswordA = `ChatPasswordA!${nonce}`;
  const chatPasswordB = `ChatPasswordB!${nonce}`;
  const handleA = `alice_${nonce}`.slice(0, 24);
  const handleB = `bob_${nonce}`.slice(0, 24);
  const createdIds: string[] = [];

  try {
    const uA = await admin.auth.admin.createUser({
      email: emailA,
      password: authPassword,
      email_confirm: true,
    });
    if (uA.error) throw new Error(uA.error.message);
    createdIds.push(uA.data.user.id);

    const uB = await admin.auth.admin.createUser({
      email: emailB,
      password: authPassword,
      email_confirm: true,
    });
    if (uB.error) throw new Error(uB.error.message);
    createdIds.push(uB.data.user.id);

    await admin.from('profiles').insert([
      { id: uA.data.user.id, username: handleA, display_name: 'Alice Rivera' },
      { id: uB.data.user.id, username: handleB, display_name: 'Bob Park' },
    ]);

    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageA = await ctxA.newPage();
    const errsA = await attachCspAndCollectors(pageA, cspValue);

    await pageA.goto('/auth');
    await pageA.getByLabel('Email').fill(emailA);
    await pageA.getByLabel('Password').fill(authPassword);
    await pageA.getByRole('button', { name: 'Sign in' }).click();
    await expect(pageA).toHaveURL(/\/$/);

    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await ctxB.newPage();
    const errsB = await attachCspAndCollectors(pageB, cspValue);

    await pageB.goto('/auth');
    await pageB.getByLabel('Email').fill(emailB);
    await pageB.getByLabel('Password').fill(authPassword);
    await pageB.getByRole('button', { name: 'Sign in' }).click();
    await expect(pageB).toHaveURL(/\/$/);

    await pageB.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageB, chatPasswordB);
    await pageB.getByRole('button', { name: 'Close dialog' }).click();

    await pageA.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageA, chatPasswordA);

    await pageA.getByLabel('Search username').fill(handleB);
    await pageA.getByRole('button', { name: /Bob Park/ }).click();
    await expect(pageA.getByRole('heading', { name: 'Bob Park', exact: true })).toBeVisible();

    await pageA.getByRole('textbox', { name: 'Message' }).fill('Hey Bob, free for coffee at 4?');
    await pageA.getByRole('button', { name: 'Send message' }).click();
    await expect(pageA.getByText('Hey Bob, free for coffee at 4?')).toBeVisible();

    await expect(pageB.getByText('Alice Rivera')).toBeVisible({ timeout: 10_000 });
    await pageB.screenshot({
      path: path.resolve(process.cwd(), 'docs/screenshots/chat-list-light.png'),
    });
    await assertNoHorizontalOverflow(pageB);

    await pageB.getByRole('button', { name: /Alice Rivera/ }).click();
    await expect(pageB.getByText('Hey Bob, free for coffee at 4?')).toBeVisible();
    await assertNoHorizontalOverflow(pageB);
    await expect(pageA.getByLabel('Read').first()).toBeVisible({ timeout: 10_000 });

    await pageB.getByRole('textbox', { name: 'Message' }).fill('Typing');
    await expect(pageA.getByLabel('Bob Park is typing')).toBeVisible({ timeout: 8_000 });

    await pageB.getByRole('button', { name: 'Reply to message' }).first().click();
    await pageB.getByRole('textbox', { name: 'Message' }).fill('Yes! See you at Blue Bottle ☕');
    await pageB.getByRole('button', { name: 'Send message' }).click();
    await expect(
      pageA.getByRole('paragraph').filter({ hasText: 'Yes! See you at Blue Bottle ☕' }),
    ).toBeVisible({
      timeout: 10_000,
    });

    await pageA.getByRole('button', { name: 'React to message' }).last().click();
    await pageA.getByRole('button', { name: 'React ❤️', exact: true }).click();
    await expect(pageB.getByRole('button', { name: /Reaction ❤️ count 1/ })).toBeVisible({
      timeout: 10_000,
    });

    await pageA.getByRole('button', { name: 'Contact details' }).click();
    await expect(pageA.getByText('Security code')).toBeVisible();
    await expect(pageA.getByText('Matched', { exact: true })).toBeVisible();
    await pageA.getByRole('radio', { name: 'Emerald' }).click();
    await assertNoHorizontalOverflow(pageA);
    await pageA.screenshot({
      path: path.resolve(process.cwd(), 'docs/screenshots/open-chat-light.png'),
    });

    await pageA.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(pageA.locator('html')).toHaveClass(/dark/);
    await pageA.screenshot({
      path: path.resolve(process.cwd(), 'docs/screenshots/open-chat-dark.png'),
    });

    const storedRows = await admin
      .from('messages')
      .select('ciphertext, iv')
      .in('sender_id', [uA.data.user.id, uB.data.user.id]);
    expect(storedRows.error).toBeNull();
    const rows = storedRows.data ?? [];
    expect(rows.length).toBeGreaterThanOrEqual(2);
    for (const row of rows) {
      expect(row.ciphertext).not.toContain('coffee');
      expect(row.ciphertext).not.toContain('Blue Bottle');
    }

    await ctxA.setOffline(true);
    await pageA.getByRole('textbox', { name: 'Message' }).fill('Offline check message');
    await pageA.getByRole('button', { name: 'Send message' }).click();
    await expect(pageA.getByRole('button', { name: /Not sent · Retry/ })).toBeVisible({
      timeout: 10_000,
    });
    await ctxA.setOffline(false);
    await pageA.getByRole('button', { name: 'Not sent · Retry' }).click();
    await expect(pageB.getByText('Offline check message')).toBeVisible({ timeout: 10_000 });

    const ctxC = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const pageC = await ctxC.newPage();
    const errsC = await attachCspAndCollectors(pageC, cspValue);

    await pageC.goto('/auth');
    await pageC.getByLabel('Email').fill(emailA);
    await pageC.getByLabel('Password').fill(authPassword);
    await pageC.getByRole('button', { name: 'Sign in' }).click();
    await expect(pageC).toHaveURL(/\/$/);
    await pageC.getByRole('button', { name: /Bob Park/ }).click();
    await pageC.getByRole('button', { name: 'Enter chat password' }).click();
    await expect(pageC.getByRole('button', { name: 'Unlock chats' })).toBeVisible();
    await pageC
      .getByRole('textbox', { name: 'Chat password', exact: true })
      .fill('wrong-password-123');
    await pageC.getByRole('button', { name: 'Unlock chats' }).click();
    await expect(pageC.getByRole('alert')).toContainText('Incorrect chat password');
    await pageC.getByRole('textbox', { name: 'Chat password', exact: true }).fill(chatPasswordA);
    await pageC.getByRole('button', { name: 'Unlock chats' }).click();
    await expect(
      pageC.getByRole('paragraph').filter({ hasText: 'Hey Bob, free for coffee at 4?' }),
    ).toBeVisible({
      timeout: 10_000,
    });
    await assertNoHorizontalOverflow(pageC);

    const unexpectedErrorsA = errsA.consoleErrors.filter(
      (msg) => !msg.includes('ERR_INTERNET_DISCONNECTED') && !msg.includes('Failed to fetch'),
    );
    expect(unexpectedErrorsA).toEqual([]);
    expect(errsA.pageErrors).toEqual([]);
    expect(errsB.consoleErrors).toEqual([]);
    expect(errsB.pageErrors).toEqual([]);
    expect(errsC.consoleErrors).toEqual([]);
    expect(errsC.pageErrors).toEqual([]);

    await ctxA.close();
    await ctxB.close();
    await ctxC.close();
  } finally {
    await cleanupE2EUsers(admin, createdIds);
  }
});
