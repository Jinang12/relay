import fs from 'node:fs';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database';

interface VercelConfig {
  headers?: Array<{
    headers?: Array<{ key: string; value: string }>;
  }>;
}

export function readVercelCsp(): string {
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

export async function attachCspAndCollectors(page: Page, cspValue: string) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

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

  return { consoleErrors, pageErrors };
}

export async function setupChatPasswordInDialog(page: Page, chatPassword: string) {
  await expect(page.getByRole('heading', { name: 'Create a chat password' })).toBeVisible();
  await page.getByLabel('Chat password', { exact: true }).fill(chatPassword);
  await page.getByLabel('Confirm chat password').fill(chatPassword);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Create a chat password' })).toBeHidden();
}

export async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
}

export async function cleanupE2EUsers(admin: SupabaseClient<Database>, createdIds: string[]) {
  for (const id of createdIds) {
    const files = await admin.storage.from('avatars').list(id);
    const paths = (files.data ?? []).map((f) => `${id}/${f.name}`);
    if (paths.length > 0) {
      await admin.storage.from('avatars').remove(paths);
    }
    await admin.auth.admin.deleteUser(id);
  }
}
