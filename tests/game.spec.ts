import { test, expect } from '@playwright/test';
test('Borrowed Seconds loads cleanly', async ({ page }) => {
  const errs: string[] = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __BORROWED_SECONDS__?: { state: string } }).__BORROWED_SECONDS__?.state === 'MENU', { timeout: 12_000 });
  const box = await page.locator('canvas').boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height * 0.58);
  await page.waitForFunction(() => (window as unknown as { __BORROWED_SECONDS__?: { state: string } }).__BORROWED_SECONDS__?.state === 'PLAYING');
  expect(errs).toEqual([]);
});
