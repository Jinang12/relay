import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
] as const;

function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('requestfailed', (req) => {
    failedRequests.push(`${req.url()} (${req.failure()?.errorText ?? 'failed'})`);
  });

  return { consoleErrors, pageErrors, failedRequests };
}

for (const viewport of VIEWPORTS) {
  test(`renders /kit cleanly at ${viewport.name} (${String(viewport.width)}px)`, async ({
    page,
  }) => {
    const { consoleErrors, pageErrors, failedRequests } = attachErrorCollectors(page);

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/kit?theme=light');
    await expect(page.getByRole('heading', { name: 'Relay Design Kit' })).toBeVisible();

    const lightOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(lightOverflow).toBe(false);

    await page.getByRole('button', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    const darkOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(darkOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });
}

test('captures /kit screenshots at 1440px and 390px in light and dark with overlays', async ({
  page,
}) => {
  const { consoleErrors, pageErrors, failedRequests } = attachErrorCollectors(page);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/kit?theme=light');
  await expect(page.getByRole('heading', { name: 'Relay Design Kit' })).toBeVisible();
  await page.getByRole('button', { name: 'Replay decrypt' }).click();
  await page.waitForTimeout(380);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: 'docs/screenshots/kit-1440-light.png', fullPage: true });

  await page.getByRole('button', { name: 'Conversation actions' }).click();
  await expect(page.getByRole('menuitem', { name: /Verify safety number/ })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Trigger Toast' }).click();
  await expect(page.getByText('Offline queue active', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open Dialog' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(240);
  await page.screenshot({ path: 'docs/screenshots/kit-1440-light-overlays.png', fullPage: true });
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'Dismiss notification' }).click();

  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'docs/screenshots/kit-1440-dark.png', fullPage: true });

  await page.getByRole('button', { name: 'Right Sheet' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(240);
  await page.screenshot({ path: 'docs/screenshots/kit-1440-dark-sheet.png', fullPage: true });
  await page.getByRole('button', { name: 'Close panel' }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kit?theme=light');
  await expect(page.getByRole('heading', { name: 'Relay Design Kit' })).toBeVisible();
  await page.waitForTimeout(380);
  await page.screenshot({ path: 'docs/screenshots/kit-390-light.png', fullPage: true });

  await page.getByRole('button', { name: 'Bottom Sheet' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(240);
  await page.screenshot({ path: 'docs/screenshots/kit-390-light-sheet.png', fullPage: true });
  await page.getByRole('button', { name: 'Close panel' }).click();

  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'docs/screenshots/kit-390-dark.png', fullPage: true });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedRequests).toEqual([]);
});
