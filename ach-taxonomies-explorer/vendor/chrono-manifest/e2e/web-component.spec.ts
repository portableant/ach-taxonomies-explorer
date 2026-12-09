import { expect, test } from '@playwright/test';

test.describe('<chrono-manifest> Shadow DOM Web Component E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, async (route) => {
      const url = route.request().url();
      if (url.includes('openfreemap.org/styles/')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            version: 8,
            name: 'Stub Style',
            sources: {},
            layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f8fafc' } }],
          }),
        });
        return;
      }
      await route.fulfill({ status: 204, body: '' });
    });
  });

  test('encapsulates styles against hostile host CSS, applies accent/font/customCss, and dispatches composed events', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/e2e/shadow-fixture.html');

    // Confirm hostile host CSS really applies outside the ShadowRoot
    const hostBtnBg = await page
      .locator('#host-button')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(hostBtnBg).toBe('rgb(255, 255, 0)');

    // Confirm <chrono-manifest> mounted its open ShadowRoot and injected Tailwind @property rules
    const wc = page.locator('#wc-viewer');
    const root = wc.locator('.chrono-manifest-root');
    await expect(root).toBeVisible();
    await expect(root).toHaveAttribute('data-chrono-theme', 'light');
    await expect(root).toHaveAttribute('data-chrono-accent', 'custom');
    await expect(wc.getByText('2 records')).toBeVisible();

    // Hostile yellow/red button CSS must NOT leak across the Shadow DOM boundary
    const themeBtn = wc.locator('[data-tour="theme-button"]');
    const shadowBtnStyles = await themeBtn.evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, borderTopWidth: s.borderTopWidth };
    });
    expect(shadowBtnStyles.bg).not.toBe('rgb(255, 255, 0)');
    expect(shadowBtnStyles.borderTopWidth).toBe('1px');

    // Verify custom accent (#8b1e3f), font-sans, el.styles custom CSS, and disable-ingest
    const computedTokens = await root.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        accent600: s.getPropertyValue('--color-indigo-600').trim(),
        fontFamily: s.fontFamily,
        letterSpacing: s.letterSpacing,
        display: s.display,
      };
    });
    expect(computedTokens.accent600).toBe('#8b1e3f');
    expect(computedTokens.fontFamily).toContain('Georgia');
    expect(computedTokens.letterSpacing).not.toBe('normal');
    expect(computedTokens.display).toBe('flex');
    await expect(wc.locator('[data-tour="ingest-button"]')).toHaveCount(0);

    // Document-level Tailwind v4 @property declarations were hoisted once into document.head
    const twPropStyles = await page.locator('head style[data-chrono-tw-properties]').count();
    expect(twPropStyles).toBe(1);

    // Clicking theme toggle inside Shadow DOM updates theme and dispatches composed chrono-theme-change
    await themeBtn.click();
    await expect(root).toHaveAttribute('data-chrono-theme', 'dark');

    // Advancing timeline dispatches composed chrono-select event
    await wc.getByRole('button', { name: 'Next record' }).click();

    const events = await page.evaluate(
      () => (window as unknown as { __wcEvents: Array<{ type: string; detail: string }> }).__wcEvents,
    );
    expect(events).toContainEqual({ type: 'theme', detail: 'dark' });
    expect(events).toContainEqual({ type: 'select', detail: 'wc-item-2' });

    // Opening Provenance drawer inside Shadow DOM traps focus and closes cleanly on Escape
    await wc.locator('[data-tour="provenance-button"]').click();
    const drawer = wc.locator('#chrono-provenance-drawer');
    await expect(drawer).toBeVisible();
    if ((await wc.getByRole('tooltip').count()) > 0) {
      await page.keyboard.press('Escape');
      await expect(wc.getByRole('tooltip')).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });
});
