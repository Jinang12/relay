import { expect, type Page } from '@playwright/test';
import type { createAdminClient } from '../tests/db/testHarness';
import { attachCspAndCollectors } from './testHelpers';

export async function provisionAndSignInGroupUser(params: {
  admin: ReturnType<typeof createAdminClient>;
  page: Page;
  cspValue: string;
  email: string;
  password: string;
  username: string;
  displayName: string;
  createdIds: string[];
}) {
  const created = await params.admin.auth.admin.createUser({
    email: params.email,
    password: params.password,
    email_confirm: true,
  });
  if (created.error) throw new Error(created.error.message);
  const userId = created.data.user.id;
  params.createdIds.push(userId);

  const prof = await params.admin.from('profiles').insert({
    id: userId,
    username: params.username,
    display_name: params.displayName,
  });
  if (prof.error) throw new Error(prof.error.message);

  const collectors = await attachCspAndCollectors(params.page, params.cspValue);
  await params.page.goto('/auth');
  await params.page.getByLabel('Email').fill(params.email);
  await params.page.getByLabel('Password').fill(params.password);
  await params.page.getByRole('button', { name: 'Sign in' }).click();
  await expect(params.page).toHaveURL(/\/$/);

  return { userId, collectors };
}
