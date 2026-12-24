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

test('supports 3-user group creation, pending password state, @mentions, read status, role changes, and removal isolation', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const env = loadEnvLocal();
  const admin = createAdminClient(env);
  const cspValue = readVercelCsp();
  const nonce = `${String(Date.now())}_${Math.random().toString(36).slice(2, 6)}`;
  const authPass = `RelayPass!${nonce}_7`;
  const handleA = `maya_${nonce}`.slice(0, 24);
  const handleB = `liam_${nonce}`.slice(0, 24);
  const handleC = `noah_${nonce}`.slice(0, 24);
  const createdIds: string[] = [];
  const pngBytes = createSolidPngBuffer(64, 64);

  try {
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const ctxB = await browser.newContext({ viewport: { width: 768, height: 900 } });
    const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();
    const pageC = await ctxC.newPage();

    const userA = await provisionAndSignInGroupUser({
      admin,
      page: pageA,
      cspValue,
      email: `grp_a_${nonce}@relay-test.local`,
      password: authPass,
      username: handleA,
      displayName: 'Maya Patel',
      createdIds,
    });
    const userB = await provisionAndSignInGroupUser({
      admin,
      page: pageB,
      cspValue,
      email: `grp_b_${nonce}@relay-test.local`,
      password: authPass,
      username: handleB,
      displayName: 'Liam Brooks',
      createdIds,
    });
    const userC = await provisionAndSignInGroupUser({
      admin,
      page: pageC,
      cspValue,
      email: `grp_c_${nonce}@relay-test.local`,
      password: authPass,
      username: handleC,
      displayName: 'Noah Kim',
      createdIds,
    });

    await pageB.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageB, `PassB!${nonce}`);
    await pageB.getByRole('button', { name: 'Close dialog' }).click();

    await pageA.getByRole('button', { name: 'Start a chat' }).click();
    await setupChatPasswordInDialog(pageA, `PassA!${nonce}`);

    await pageA.getByRole('tab', { name: 'New group' }).click();
    await pageA.locator('input[aria-label="Choose group photo"]').setInputFiles({
      name: 'group.png',
      mimeType: 'image/png',
      buffer: pngBytes,
    });
    await expect(pageA.getByRole('button', { name: 'Apply crop' })).toBeVisible();
    await pageA.getByRole('button', { name: 'Apply crop' }).click();

    await pageA.getByLabel('Group name').fill('Weekend Crew');
    await pageA.getByLabel('Add people').fill(handleB);
    await pageA.getByRole('button', { name: /Liam Brooks/ }).click();
    await pageA.getByLabel('Add people').fill(handleC);
    await pageA.getByRole('button', { name: /Noah Kim/ }).click();

    await expect(pageA.getByText(/Noah Kim hasn't set a chat password yet/)).toBeVisible();
    await pageA.getByRole('button', { name: 'Create group (2)' }).click();
    await expect(pageA.getByRole('heading', { name: 'Weekend Crew' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(pageA.getByText(/Maya Patel created "Weekend Crew"/).last()).toBeVisible();

    await expect(pageB.getByRole('button', { name: /Weekend Crew/ })).toBeVisible({
      timeout: 15_000,
    });
    await pageB.getByRole('button', { name: /Weekend Crew/ }).click();
    await expect(pageB.getByText(/Maya Patel created "Weekend Crew"/).last()).toBeVisible();

    await pageA.getByRole('textbox', { name: 'Message' }).fill('Hi team!');
    await pageA.getByRole('button', { name: 'Send message' }).click();
    await expect(pageB.getByRole('paragraph').filter({ hasText: 'Hi team!' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(pageA.getByText(/Read by Liam Brooks/)).toBeVisible({ timeout: 10_000 });

    const composerB = pageB.getByRole('textbox', { name: 'Message' });
    await composerB.fill(`Hey @${handleA.slice(0, 4)}`);
    await expect(pageB.getByRole('listbox', { name: 'Mention member' })).toBeVisible();
    await pageB.getByRole('option', { name: new RegExp(`@${handleA}`) }).click();
    await composerB.press('Enter');
    await expect(pageA.getByRole('paragraph').filter({ hasText: `Hey @${handleA}` })).toBeVisible({
      timeout: 10_000,
    });

    await expect(pageC.getByRole('button', { name: /Weekend Crew/ })).toBeVisible({
      timeout: 15_000,
    });
    await pageC.getByRole('button', { name: /Weekend Crew/ }).click();
    await pageC.getByRole('button', { name: 'Enter chat password' }).click();
    await setupChatPasswordInDialog(pageC, `PassC!${nonce}`);
    await pageA.getByRole('textbox', { name: 'Message' }).fill('Welcome Noah!');
    await pageA.getByRole('button', { name: 'Send message' }).click();
    await expect(pageA.getByRole('paragraph').filter({ hasText: 'Welcome Noah!' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(pageC.getByRole('paragraph').filter({ hasText: 'Welcome Noah!' })).toBeVisible({
      timeout: 15_000,
    });

    await pageA.getByRole('button', { name: 'Group details' }).click();
    await pageA.getByRole('button', { name: 'Manage Liam Brooks' }).click();
    await pageA.getByRole('menuitem', { name: 'Make admin' }).click();
    await expect(pageA.getByText('Admin', { exact: true })).toBeVisible({ timeout: 10_000 });
    await pageA.getByRole('button', { name: 'Manage Noah Kim' }).click();
    await pageA.getByRole('menuitem', { name: 'Remove from group' }).click();
    await expect(pageA.getByText(/Maya Patel removed Noah Kim/).last()).toBeVisible({
      timeout: 10_000,
    });

    await pageA.getByRole('textbox', { name: 'Message' }).fill('Post-removal secret');
    await pageA.getByRole('button', { name: 'Send message' }).click();
    await expect(
      pageB.getByRole('paragraph').filter({ hasText: 'Post-removal secret' }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(pageC.getByText('Post-removal secret')).toBeHidden();

    const noahMsgs = await admin.from('messages').select('id').eq('sender_id', userA.userId);
    expect(noahMsgs.data?.length).toBeGreaterThanOrEqual(2);

    await assertNoHorizontalOverflow(pageA);
    await assertNoHorizontalOverflow(pageB);
    await assertNoHorizontalOverflow(pageC);
    expect(userA.collectors.consoleErrors).toEqual([]);
    expect(userA.collectors.pageErrors).toEqual([]);
    expect(userB.collectors.consoleErrors).toEqual([]);
    expect(userB.collectors.pageErrors).toEqual([]);
    expect(userC.collectors.consoleErrors).toEqual([]);
    expect(userC.collectors.pageErrors).toEqual([]);

    await ctxA.close();
    await ctxB.close();
    await ctxC.close();
  } finally {
    await cleanupE2EUsers(admin, createdIds);
  }
});
